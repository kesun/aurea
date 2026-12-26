import { useSelection } from '../stores/selection.ts'
import { useFilters, restoreCriteria } from '../stores/filters.ts'
import { useNavigation, restoreNavigation } from '../stores/navigation.ts'
import { useAvailability, setAvailability } from '../stores/availability.ts'

import { families } from '../../engines/colour.ts'
import { reconcileFilters, reset } from './collection.ts'
import {
  type WriteAction,
  isReadOnly,
  useConnection,
  syncProgress,
  statusText,
} from '../stores/connection.ts'
import { lookbookSchema, type LookbookEntries, type Inventory, type Today } from '../../shared/inventory.ts'
import { publishSnapshot, readSnapshot } from '../offline/snapshot.ts'
import {
  currentInventory,
  publishInventory,
  getLibrary,
  saveLibrary,
  saveLookbook,
  saveTodayLook,
} from '../api/library.ts'
import type { Product } from './types.ts'
let reading: AbortController | null = null
// Native dialogs suspend background replacement of the inventory while a draft is open.
const editing = () => !!document.querySelector(':is(#editor,#back,#setView,#hairDialog,#batchDialog)[open]')
const loadedBuild =
  document.querySelector?.<HTMLMetaElement>('meta[name="aurea-build"]')?.content || '__AUREA_BUILD__'

const viewKey = 'aurea-reload-view-2'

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
        navigation: useNavigation.getState(),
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
  restoreNavigation(view.navigation ?? {})
  restoreCriteria({
    ...view.filters,
    family: Object.hasOwn(families, view.family) ? view.family : '',
    target: /^#[a-f0-9]{6}$/i.test(view.target) ? view.target : '',
  })
  setAvailability(useNavigation.getState().world === 'fashion' ? 'all' : view.filters.availabilityFilter)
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
  cachedCopy = '',
  retryAt = 0

function browsingOnly(value: boolean) {
  if (useConnection.getState().offline === value) return
  useConnection.setState({ offline: value })
  if (value) reconcileFilters()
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
    cachedCopy === data.generation + data.rev ||
    Date.now() < retryAt ||
    useConnection.getState().offline
  )
    return
  syncing = true
  try {
    await navigator.serviceWorker.ready
    await publishSnapshot(
      data,
      () => currentInventory() === data,
      progress,
      () => {
        cachedCopy = data.generation + data.rev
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
      navigator.serviceWorker
        .register('/offline-worker.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          if (!signal.aborted) useConnection.setState({ canEnableOffline: !offlineEnabled })
        })
        .catch(() => progress('Offline setup failed · Reload on home Wi-Fi'))
      if (offlineEnabled) navigator.storage?.persist?.().catch(() => {})
      if (offlineEnabled) {
        const copy = await readSnapshot()
        if (signal.aborted) return
        if (copy) {
          applyLibrary(copy.inventory, true)
          progress('Last saved · ' + new Date(copy.saved).toLocaleString())
        } else progress('Preparing offline copy · Keep Auréa open')
      }
    } catch {
      progress('Offline copy unavailable · Check device storage')
    }
  if (!signal.aborted) refresh()
}

function applyLibrary(data: Inventory, cached = false) {
  const initial = currentInventory().rev < 0
  if (data.generation === currentInventory().generation && data.rev < currentInventory().rev) return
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
  const old = currentInventory()
  try {
    const { response: r, data } = await getLibrary(old.rev, request.signal)
    if (reading !== request) return

    if (r.ok && reloadIfChanged(r)) return
    if (r.status === 204) {
      if (old.rev < 0) {
        browsingOnly(true)
        progress('Inventory unavailable · Restart Auréa on your computer and reload.')
        return statusText('Inventory not loaded')
      }
      browsingOnly(false)
      migrateLookbook()
      cacheLibrary(currentInventory())
      return statusText('Connected · Stored on computer')
    }
    if (!r.ok) throw Error()
    if (reading === request && !useConnection.getState().busy && currentInventory() === old && !editing()) {
      applyLibrary(data!)
      migrateLookbook()
    }
  } catch {
    if (reading === request && !useConnection.getState().busy && currentInventory() === old && !editing()) {
      browsingOnly(true)
      if (currentInventory().rev < 0)
        progress('No offline copy yet · Connect to your computer on home Wi-Fi.')
      statusText('Offline · Check home Wi-Fi and your computer')
    }
  } finally {
    clearTimeout(timeout)
    if (reading === request) {
      reading = null
      if (useConnection.getState().connecting) useConnection.setState({ connecting: false })
    }
  }
}

export function writeLookbook(inventory: Inventory, entries: LookbookEntries) {
  if (currentInventory().generation !== inventory.generation || currentInventory().rev !== inventory.rev) {
    alert('The library changed. Please try again.')
    return
  }
  return commit('lookbook', () => saveLookbook(entries, inventory.rev))
}

// Every browser profile owns its old list. Only retire it after confirming the shared copy.
let importAttempt = ''
function migrateLookbook() {
  const key = 'aurea-lookbook'
  const inventory = currentInventory()
  if (!inventory.lookbook || isReadOnly() || useConnection.getState().busy) return
  try {
    const raw = localStorage.getItem(key)
    if (!raw || importAttempt === inventory.generation + ':' + inventory.rev) return
    const local = lookbookSchema.parse(JSON.parse(raw))
    const shared = inventory.lookbook
    const ids = new Set(shared.map((entry) => entry.id))
    const seen = new Set(shared.map(({ name, look }) => JSON.stringify([name, look])))
    const additions = local.filter(({ id, name, look }) => {
      const content = JSON.stringify([name, look])
      if (ids.has(id) || seen.has(content)) return false
      seen.add(content)
      return true
    })
    if (!additions.length) {
      if (localStorage.getItem(key) === raw) localStorage.removeItem(key)
      return
    }
    importAttempt = inventory.generation + ':' + inventory.rev
    void writeLookbook(inventory, [...additions, ...shared])
  } catch {
    statusText('Could not import local Lookbook · Original saved on this device')
  }
}

export function saveToday(today: Today) {
  return commit('today', () => saveTodayLook(today))
}
export function writeShared(
  action: Exclude<WriteAction, 'today' | 'lookbook'>,
  next: Product[],
  afterSave?: (() => void) | null,
  keepFilters = false,
  prefs = currentInventory().hairPrefs ?? {},
  scope: 'collection' | 'item' = 'collection',
  lookbook?: LookbookEntries,
) {
  return commit(
    action,
    () =>
      saveLibrary(
        {
          rev: currentInventory().rev,
          items: next,
          hairPrefs: prefs,
          lookbook,
        },
        scope,
      ),
    () => {
      if (!keepFilters) reset()
      afterSave?.()
    },
  )
}
async function commit(
  action: WriteAction,
  save: () => ReturnType<typeof saveLibrary>,
  afterSave?: () => void,
) {
  if (isReadOnly()) return
  if (useConnection.getState().busy || currentInventory().rev < 0) return
  useConnection.setState({ busy: action })
  statusText('Saving to computer…')
  try {
    const { response: r, data } = await save()
    if (r.status === 426) {
      statusText('App update required')
      alert('This app version cannot save. Note your changes and reload Auréa.')
      return
    }
    if (r.status === 409) {
      statusText('Collection changed on another device')
      if (action === 'lookbook') {
        alert('Lookbook was not saved because the library changed. Wait for sync and try again.')
        return
      }
      alert(
        'Another device changed the collection. Your changes were not saved. Note your edits, close this window and reopen the updated product.',
      )
      return
    }
    if (!r.ok) throw Error()

    applyLibrary(data!)
    afterSave?.()
    return true
  } catch {
    statusText('Save unconfirmed')
    alert('Could not confirm the save. Check your computer and Wi-Fi before trying again.')
  } finally {
    useConnection.setState({ busy: false })
  }
}

export function startApp(signal: AbortSignal) {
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

export async function enableOffline() {
  try {
    localStorage.setItem('aurea-cache', 'yes')
  } catch {
    progress('Offline setup failed · Allow storage and try again')
    return
  }
  offlineEnabled = true
  useConnection.setState({ canEnableOffline: false })

  navigator.storage?.persist?.().catch(() => {})
  await cacheLibrary(currentInventory())
}
