import { refreshAtelier } from './stores/atelier'
import { Atelier } from './views/Atelier'
import { useEffect, useLayoutEffect } from 'react'
import { useInventory } from './api/library'
import { refreshSources } from './features/choices'
import { refreshOutfit } from './stores/outfit'
import { OutfitPlayground } from './views/OutfitPlayground'
import { startApp } from './features/sync'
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
        <Atelier />
        <Playground />
        <OutfitPlayground />
        <Hairstyles />
        <Collection />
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
