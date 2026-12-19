import { useNavigation } from '../stores/navigation.ts'
import { useAvailability, setAvailability } from '../stores/availability.ts'
import { session } from './session.ts'
import { $ } from './controls.ts'
import { configureCollection, setOptions, setsFor } from './wardrobe.ts'
import { families } from '../../engines/colour.ts'
import { filterOptions } from './catalog.ts'
import { suggestions } from './suggestions.ts'
import { setHubbyMode } from './preferences.ts'
import { render, reset } from './collection.ts'
import { inCollection } from './summary.ts'
import { syncProgress, statusText } from '.././stores/connection.ts'
import type { Inventory } from '../../shared/inventory.ts'
import { publishSnapshot } from '.././offline/snapshot.ts'
import { publishInventory, getLibrary, saveLibrary } from '.././api/library.ts'
import type { Product } from './types.ts'
import { ensureIDs } from './identity.ts'
import { readBrowserProducts } from '.././api/recovery.ts'

const loadedBuild =
  document.querySelector?.<HTMLMetaElement>('meta[name="aurea-build"]')?.content || '__AUREA_BUILD__'

const viewKey = 'aurea-reload-view'

function reloadIfChanged(response: Response) {
  const version = response.headers.get('X-Aurea-Build')
  if (
    session.selecting ||
    !version ||
    version === loadedBuild ||
    session.busy ||
    document.hidden ||
    document.querySelector('dialog[open]')
  )
    return false
  try {
    const filters = Object.fromEntries(
      [
        'query',
        'brandFilter',
        'seriesFilter',
        'setFilter',
        'placeFilter',
        'aestheticFilter',
        'wearFilter',
        'category',
        'finish',
        'scentFilter',
        'seasonFilter',
        'custom',
      ].map((id) => [id, $(id).value]),
    )
    const availability = useAvailability.getState().value
    filters.availabilityFilter = availability === 'all' ? '' : availability
    sessionStorage.setItem(
      viewKey,
      JSON.stringify({
        mode: session.mode,
        playing: session.playing,
        fashion: session.fashion,
        hairView: session.hairView,
        beautyView: session.beautyView,
        family: session.family,
        target: session.target,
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
  configureCollection()
  for (const id of ['aestheticFilter', 'wearFilter']) $(id).value = view.filters[id] || ''
  session.family = Object.hasOwn(families, view.family) ? view.family : ''
  session.target = /^#[a-f0-9]{6}$/i.test(view.target) ? view.target : ''
  for (const id of ['query', 'category', 'finish', 'scentFilter', 'seasonFilter', 'custom'])
    $(id).value = view.filters[id]
  filterOptions('brandFilter', 'All brands', suggestions('brand'))
  $('brandFilter').value = view.filters.brandFilter
  filterOptions('seriesFilter', 'All series', suggestions('series', $('brandFilter').value))
  $('seriesFilter').value = view.filters.seriesFilter
  if (session.fashion) {
    setOptions($('setFilter'), setsFor(session.items), true)
    $('setFilter').value = view.filters.setFilter || ''
  }
  filterOptions('placeFilter', 'All locations', suggestions('place'))
  $('placeFilter').value = view.filters.placeFilter || ''
  setAvailability(session.fashion ? 'all' : view.filters.availabilityFilter)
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
  if (session.offline === value) return
  session.offline = value
  $('hubbyMode').disabled = $('download').disabled = value
  setHubbyMode(session.preferredMode, false)
  $('addHair').hidden = session.hubbyMode
  if (value && !session.playing) render()
  else if (!value && !session.playing && !session.mode)
    $('selectItems').hidden = session.hubbyMode || !session.items.some(inCollection)
  $('offlineNotice').hidden = !value
  if (copyMessage) progress(copyMessage, connectionDependent)
}

let copyMessage = '',
  connectionDependent = false

function progress(message: string, connected = false) {
  copyMessage = message
  connectionDependent = connected
  syncProgress(message, session.offline && connected)
}

async function cacheLibrary(data: Inventory) {
  if (!offlineEnabled || syncing || cachedRev === data.rev || Date.now() < retryAt || session.offline) return
  syncing = true
  try {
    await navigator.serviceWorker.ready
    await publishSnapshot(
      data,
      () => session.revision === data.rev,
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
      $('enableOffline').hidden = offlineEnabled
      $('enableOffline').onclick = () => {
        localStorage.setItem('aurea-cache', 'yes')
        offlineEnabled = true
        $('enableOffline').hidden = true
        $('back').close()
        navigator.storage?.persist?.().catch(() => {})
        cacheLibrary({ rev: session.revision, items: session.items, hairPrefs: session.hairPrefs })
      }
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
  publishInventory(data)
  browsingOnly(cached)
  if (!offlineEnabled) syncProgress('', true)
  const initial = session.revision < 0
  session.revision = data.rev
  session.items = data.items
  session.hairPrefs = data.hairPrefs || {}
  if (initial) restoreView()
  $('add').disabled = $('data').disabled = false
  statusText(cached ? 'Offline · View only' : 'Connected · Stored on computer')
  if (!cached) cacheLibrary(data)
  render()
}

function reconnect() {
  if (document.hidden) return
  session.reading?.abort()
  session.reading = null
  retryAt = 0
  refresh()
}

async function refresh() {
  if (
    session.busy ||
    session.reading ||
    $('hairDialog').open ||
    $('batchDialog').open ||
    $('editor').open ||
    $('setView').open ||
    $('back').open ||
    document.hidden
  )
    return
  const request = new AbortController()
  session.reading = request
  const timeout = setTimeout(() => request.abort(), 10000)
  if (session.offline) $('reconnect').textContent = 'Connecting…'
  const old = session.revision
  try {
    const { response: r, data } = await getLibrary(old, request.signal)
    if (session.reading !== request) return

    if (r.ok && reloadIfChanged(r)) return
    if (r.status === 204) {
      browsingOnly(false)
      cacheLibrary({ rev: session.revision, items: session.items, hairPrefs: session.hairPrefs })
      return statusText('Connected · Stored on computer')
    }
    if (!r.ok) throw Error()
    if (
      session.reading === request &&
      !session.busy &&
      session.revision === old &&
      !$('hairDialog').open &&
      !$('batchDialog').open &&
      !$('editor').open &&
      !$('setView').open &&
      !$('back').open
    )
      applyLibrary(data!)
  } catch {
    if (
      session.reading === request &&
      !session.busy &&
      session.revision === old &&
      !$('hairDialog').open &&
      !$('batchDialog').open &&
      !$('editor').open
    ) {
      browsingOnly(true)
      if (session.revision < 0) progress('No offline copy yet · Connect to your computer on home Wi-Fi.')
      statusText('Offline · Check home Wi-Fi and your computer')
    }
  } finally {
    clearTimeout(timeout)
    if (session.reading === request) {
      session.reading = null
      $('reconnect').textContent = 'Retry connection'
    }
  }
}

export async function writeShared(
  next: Product[],
  afterSave?: (() => void) | null,
  keepFilters = false,
  prefs = session.hairPrefs,
) {
  if (session.hubbyMode) return
  if (session.busy || session.revision < 0) return
  session.busy = true
  statusText('Saving to computer…')
  const controls = document.querySelectorAll<HTMLButtonElement>(
    '#editor button,#saveHair,#batchDialog button,#back button,#recoverProducts,#add,#data',
  )
  controls.forEach((b) => (b.disabled = true))
  try {
    const { response: r, data } = await saveLibrary({
      rev: session.revision,
      items: ensureIDs(next),
      hairPrefs: prefs,
    })

    if (r.status === 409) {
      statusText('Collection changed on another device')
      alert(
        'Another device changed the collection. Your changes were not saved. Note your edits, close this window and reopen the updated product.',
      )
      return
    }
    if (!r.ok) throw Error()
    $('editor').close()
    $('back').close()
    applyLibrary(data!)
    if (!keepFilters) reset()
    afterSave?.()
  } catch {
    statusText('Save unconfirmed')
    alert('Could not confirm the save. Check your computer and Wi-Fi before trying again.')
  } finally {
    session.busy = false
    controls.forEach((b) => (b.disabled = false))
  }
}

export function startApp(signal: AbortSignal) {
  if (location.protocol === 'file:') return void recoverFile()
  $('add').disabled = $('data').disabled = true
  for (const id of ['editor', 'back', 'overview', 'batchDialog', 'hairDialog'])
    $(id).onclose = () => refresh()
  const timer = setInterval(refresh, 4000)
  signal.addEventListener('abort', () => clearInterval(timer))
  $('reconnect').onclick = reconnect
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
  render()
  // Only offer recovery on origins with earlier browser records.
  readBrowserProducts()
    .then((saved) => {
      if (signal.aborted || !saved.length) return
      const button = $('recoverProducts')
      button.hidden = false
      button.onclick = async () => {
        if (session.revision < 0 || session.busy || session.hubbyMode) return
        if (
          confirm(
            'Append ' +
              saved.length +
              ' earlier products from this browser? Existing products stay in place. Copy only once to avoid duplicates.',
          )
        ) {
          const before = session.revision
          await writeShared([...(saved as Product[]), ...session.items])
          if (session.revision > before) button.hidden = true
        }
      }
    })
    .catch(() => {})
}

// Read-only recovery. Never create, upgrade, overwrite or delete a browser database.
async function recoverFile() {
  // A file URL has no server. Keep old records available for browsing and export.
  browsingOnly(true)
  $('reconnect').hidden = true
  $('offlineNotice').innerHTML = '<a href="http://127.0.0.1:4782/">Open Auréa on this computer</a>'
  statusText('Looking for earlier products...')
  try {
    session.items = (await readBrowserProducts()) as Product[]
    try {
      session.hairPrefs = JSON.parse(localStorage.getItem('aurea-hair') || '{}')
    } catch {
      if (!session.items.length) throw Error('Cannot access previous preferences')
    }
    if (!session.items.length && !Object.keys(session.hairPrefs).length) {
      location.replace('http://127.0.0.1:4782/')
      return
    }
    publishInventory({ rev: session.revision, items: session.items, hairPrefs: session.hairPrefs })
    statusText('Earlier browser collection - view only')
    $('back').querySelector('p')!.textContent =
      'Export this earlier collection before moving it to the computer. Keep the original export.'
    $('download').disabled = false
    $('download').onclick = () => {
      const a = document.createElement('a')
      a.download = 'Aurea-recovery.json'
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ aurea: 1, items: session.items, hairPrefs: session.hairPrefs })], {
          type: 'application/json',
        }),
      )
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    }
    render()
  } catch {
    statusText(
      'Could not read the earlier collection. Open this file in the original browser with site storage enabled.',
    )
  }
}
