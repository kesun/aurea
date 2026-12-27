import { EmptyState } from './components/EmptyState'
import { useNavigation, currentView, browsesInventory } from './stores/navigation'
import { useConnection } from './stores/connection'
import { refreshAtelier } from './stores/atelier'
import { Atelier } from './views/Atelier'
import { useEffect, useLayoutEffect } from 'react'
import { useInventory } from './api/library'
import { refreshSources } from './features/choices'
import { refreshOutfit } from './stores/outfit'
import { OutfitPlayground } from './views/OutfitPlayground'
import { reconnect, startApp } from './features/sync'
import { CursorGlow } from './components/Glow'
import { restorePreferences, setHubbyMode } from './features/preferences'
import { ConnectionStatus, CopyStatus, OfflineNotice } from './components/Connection'
import { Header } from './views/Header'
import { ViewNavigation } from './views/ViewNavigation'
import { Hairstyles } from './views/Hairstyles'
import { Collection } from './views/Collection'
import { Playground } from './views/Playground'
import { EditorDialog } from './views/EditorDialog'

import { SetViewDialog } from './views/SetViewDialog'
import { UsedArchiveDialog } from './views/UsedArchiveDialog'
import { OverviewDialog } from './views/OverviewDialog'
function PlaygroundDrafts() {
  const inventory = useInventory()
  useLayoutEffect(() => {
    if (!inventory) return
    const resolvePicks = refreshSources(inventory.items, inventory.rev)
    if (inventory.rev >= 0) {
      const wardrobe = refreshOutfit(inventory.items)
      refreshAtelier(inventory.items, wardrobe, resolvePicks)
    }
  }, [inventory])

  return null
}
function Content() {
  const loaded = useInventory((data) => !!data)
  const view = useNavigation(currentView)
  const offline = useConnection((s) => s.offline)
  const connecting = useConnection((s) => s.connecting)
  if (!loaded && offline)
    return (
      <EmptyState
        view={view}
        title="Library unavailable"
        action={
          <button disabled={connecting} onClick={reconnect}>
            {connecting ? 'Connecting…' : 'Try again'}
          </button>
        }
      >
        Check that Auréa is running on your computer and both devices are on the same Wi-Fi.
      </EmptyState>
    )
  if (!loaded && !browsesInventory(view))
    return (
      <EmptyState view={view} title="Opening your library">
        Loading your collection…
      </EmptyState>
    )
  return (
    <>
      <Atelier />
      <Playground />
      <OutfitPlayground />
      <Hairstyles />
      <Collection />
    </>
  )
}
export function App() {
  useEffect(() => {
    const controller = new AbortController()
    restorePreferences()
    window.addEventListener(
      'storage',
      (e) => {
        if (e.key === 'aurea-hubby-mode') setHubbyMode(e.newValue === 'true', false)
      },
      { signal: controller.signal },
    )
    startApp(controller.signal)
    return () => controller.abort()
  }, [])
  return (
    <>
      <div id={'ambience'} aria-hidden={'true'}>
        <CursorGlow />
      </div>
      <Header />
      <main>
        <OfflineNotice />
        <CopyStatus />
        <ViewNavigation />

        <PlaygroundDrafts />
        <Content />
        <div className={'row connection'} style={{ marginTop: '16px' }}>
          <ConnectionStatus />
        </div>
      </main>
      <EditorDialog />

      <SetViewDialog />
      <UsedArchiveDialog />
      <OverviewDialog />
    </>
  )
}
