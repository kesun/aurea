import { useSelection } from '../stores/selection.ts'
import { useFilters, restoreCriteria } from '../stores/filters.ts'
import { currentBeautyView, useNavigation } from '../stores/navigation.ts'
import { useAvailability, setAvailability } from '../stores/availability.ts'

import { families } from '../../engines/colour.ts'
import { reconcileFilters, reset } from './collection.ts'
import { isReadOnly, useConnection, syncProgress, statusText } from '../stores/connection.ts'
import type { Inventory } from '../../shared/inventory.ts'
import { publishSnapshot } from '../offline/snapshot.ts'
import { currentInventory, publishInventory, getLibrary, saveLibrary } from '../api/library.ts'
import type { Product } from './types.ts'
import { ensureIDs } from './identity.ts'
import { readBrowserProducts } from '../api/recovery.ts'

let reading: AbortController | null = null
// Native dialogs suspend background replacement of the inventory while a draft is open.
const editing = () => !!document.querySelector(':is(#editor,#back,#setView,#hairDialog,#batchDialog)[open]')
const loadedBuild =
  document.querySelector?.<HTMLMetaElement>('meta[name="aurea-build"]')?.content || '__AUREA_BUILD__'

const viewKey = 'aurea-reload-view'

function reloadIfChanged(response: Response) {
  const version = response.headers.get('X-Aurea-Build')
  if (
    !!useSelection.getState().library ||
    !version ||
    version === loadedBuild ||
    useConnection.getState().busy ||
    document.hidden ||
    document.querySelector('dialog[open]')
  )
    return false
  try {
    const { family, target, ...saved } = useFilters.getState()
    const availability = useAvailability.getState().value
    const filters = {
      ...saved,
      availabilityFilter: availability === 'all' ? '' : availability,
    }
    sessionStorage.setItem(
      viewKey,
      JSON.stringify({
        mode: currentBeautyView(useNavigation.getState()) === 'library',
        playing: currentBeautyView(useNavigation.getState()) === 'playground',
        fashion: useNavigation.getState().fashion,
        hairView: useNavigation.getState().hairView,
        beautyView: useNavigation.getState().beautyView,
        family,
        target,
        filters,
        y: window.scrollY,
      }),
    )
  } catch {}
  location.reload()
  return true
}

function restoreView() {
  let view
  try {
    view = JSON.parse(sessionStorage.getItem(viewKey) ?? 'null')
    sessionStorage.removeItem(viewKey)
  } catch {
    return
  }
  if (!view?.filters) return
  const beautyView =
    view.beautyView === 'library' || view.beautyView === 'playground'
      ? view.beautyView
      : view.playing
        ? 'playground'
        : view.mode
          ? 'library'
          : 'collection'
  useNavigation.setState({ fashion: !!view.fashion, hairView: !!view.fashion && !!view.hairView, beautyView })

  restoreCriteria({
    ...view.filters,
    family: Object.hasOwn(families, view.family) ? view.family : '',
    target: /^#[a-f0-9]{6}$/i.test(view.target) ? view.target : '',
  })
  setAvailability(useNavigation.getState().fashion ? 'all' : view.filters.availabilityFilter)
  requestAnimationFrame(() => window.scrollTo(0, view.y))
}

// Only publish a snapshot after its photos have all been stored.
const canCache =
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.isSecureContext &&
  'caches' in window

let offlineEnabled = false,
  syncing = false,
  cachedRev = -1,
  retryAt = 0

function browsingOnly(value: boolean) {
  if (useConnection.getState().offline === value) return
  useConnection.setState({ offline: value })
  if (value && currentBeautyView(useNavigation.getState()) !== 'playground') reconcileFilters()
  if (copyMessage) progress(copyMessage, connectionDependent)
}

let copyMessage = '',
  connectionDependent = false

function progress(message: string, connected = false) {
  copyMessage = message
  connectionDependent = connected
  syncProgress(message, useConnection.getState().offline && connected)
}

async function cacheLibrary(data: Inventory) {
  if (
    !offlineEnabled ||
    syncing ||
    cachedRev === data.rev ||
    Date.now() < retryAt ||
    useConnection.getState().offline
  )
    return
  syncing = true
  try {
    await navigator.serviceWorker.ready
    await publishSnapshot(
      data,
      () => currentInventory().rev === data.rev,
      progress,
      () => {
        cachedRev = data.rev
      },
    )
  } catch {
    retryAt = Date.now() + 30000
    progress('Sync incomplete · Check storage and Wi-Fi. Retrying automatically.')
  } finally {
    syncing = false
  }
}

async function startBrowsing(signal: AbortSignal) {
  if (canCache)
    try {
      offlineEnabled =
        localStorage.getItem('aurea-cache') === 'yes' ||
        ('standalone' in navigator && navigator.standalone) === true ||
        window.matchMedia('(display-mode: standalone)').matches
      useConnection.setState({ canEnableOffline: !offlineEnabled })
      navigator.serviceWorker
        .register('/offline-worker.js')
        .catch(() => progress('Offline setup failed · Reload on home Wi-Fi'))
      if (offlineEnabled) navigator.storage?.persist?.().catch(() => {})
      if (offlineEnabled) {
        const cache = await caches.open('aurea-photos-1')
        const saved = await cache.match('/offline-library')
        if (saved) {
          const data = await saved.json()
          if (signal.aborted) return
          applyLibrary(data, true)
          progress('Last saved · ' + new Date(data.saved).toLocaleString())
        } else progress('Preparing offline copy · Keep Auréa open')
      }
    } catch {
      progress('Offline copy unavailable · Check device storage')
    }
  if (!signal.aborted) refresh()
}

function applyLibrary(data: Inventory, cached = false) {
  const initial = currentInventory().rev < 0
  if (data.rev < currentInventory().rev) return
  publishInventory(data)
  browsingOnly(cached)
  if (!offlineEnabled) syncProgress('', true)
  if (initial) restoreView()
  statusText(cached ? 'Offline · View only' : 'Connected · Stored on computer')
  if (!cached) cacheLibrary(data)
  reconcileFilters()
}

export function reconnect() {
  if (document.hidden) return
  reading?.abort()
  reading = null
  retryAt = 0
  refresh()
}

async function refresh() {
  if (useConnection.getState().busy || reading || editing() || document.hidden) return
  const request = new AbortController()
  reading = request
  const timeout = setTimeout(() => request.abort(), 10000)
  if (useConnection.getState().offline) useConnection.setState({ connecting: true })
  const old = currentInventory().rev
  try {
    const { response: r, data } = await getLibrary(old, request.signal)
    if (reading !== request) return

    if (r.ok && reloadIfChanged(r)) return
    if (r.status === 204) {
      browsingOnly(false)
      cacheLibrary(currentInventory())
      return statusText('Connected · Stored on computer')
    }
    if (!r.ok) throw Error()
    if (reading === request && !useConnection.getState().busy && currentInventory().rev === old && !editing())
      applyLibrary(data!)
  } catch {
    if (
      reading === request &&
      !useConnection.getState().busy &&
      currentInventory().rev === old &&
      !editing()
    ) {
      browsingOnly(true)
      if (currentInventory().rev < 0)
        progress('No offline copy yet · Connect to your computer on home Wi-Fi.')
      statusText('Offline · Check home Wi-Fi and your computer')
    }
  } finally {
    clearTimeout(timeout)
    if (reading === request) {
      reading = null
      useConnection.setState({ connecting: false })
    }
  }
}

export async function writeShared(
  next: Product[],
  afterSave?: (() => void) | null,
  keepFilters = false,
  prefs = currentInventory().hairPrefs ?? {},
  scope: 'collection' | 'item' = 'collection',
) {
  if (isReadOnly()) return
  if (useConnection.getState().busy || currentInventory().rev < 0) return
  useConnection.setState({ busy: true })
  statusText('Saving to computer…')
  try {
    const { response: r, data } = await saveLibrary(
      {
        rev: currentInventory().rev,
        items: ensureIDs(next),
        hairPrefs: prefs,
      },
      scope,
    )

    if (r.status === 409) {
      statusText('Collection changed on another device')
      alert(
        'Another device changed the collection. Your changes were not saved. Note your edits, close this window and reopen the updated product.',
      )
      return
    }
    if (!r.ok) throw Error()

    applyLibrary(data!)
    if (!keepFilters) reset()
    afterSave?.()
  } catch {
    statusText('Save unconfirmed')
    alert('Could not confirm the save. Check your computer and Wi-Fi before trying again.')
  } finally {
    useConnection.setState({ busy: false })
  }
}

export function startApp(signal: AbortSignal) {
  if (location.protocol === 'file:') return void recoverFile(signal)
  document.addEventListener(
    'close',
    (e) => {
      if (e.target instanceof HTMLDialogElement) void refresh()
    },
    { capture: true, signal },
  )
  signal.addEventListener('abort', () => {
    reading?.abort()
    reading = null
  })
  const timer = setInterval(refresh, 4000)
  signal.addEventListener('abort', () => clearInterval(timer))

  document.addEventListener('visibilitychange', reconnect, { signal })
  window.addEventListener?.(
    'pageshow',
    (e) => {
      if (e.persisted) reconnect()
    },
    { signal },
  )
  startBrowsing(signal)
  window.addEventListener?.('online', reconnect, { signal })
  reconcileFilters()
}

// Read-only recovery. Never create, upgrade, overwrite or delete a browser database.
async function recoverFile(signal: AbortSignal) {
  // A file URL has no server. Keep old records available for browsing and export.
  browsingOnly(true)

  statusText('Looking for earlier products...')
  try {
    const items = (await readBrowserProducts()) as Product[]
    if (signal.aborted) return
    let hairPrefs = {}
    try {
      hairPrefs = JSON.parse(localStorage.getItem('aurea-hair') || '{}')
    } catch {
      if (!items.length) throw Error('Cannot access previous preferences')
    }
    if (!items.length && !Object.keys(hairPrefs).length) {
      location.replace('http://127.0.0.1:4782/')
      return
    }
    publishInventory({ rev: -1, items, hairPrefs })
    statusText('Earlier browser collection - view only')
    reconcileFilters()
  } catch {
    statusText(
      'Could not read the earlier collection. Open this file in the original browser with site storage enabled.',
    )
  }
}

export function enableOffline() {
  localStorage.setItem('aurea-cache', 'yes')
  offlineEnabled = true
  useConnection.setState({ canEnableOffline: false })

  navigator.storage?.persist?.().catch(() => {})
  cacheLibrary(currentInventory())
}
