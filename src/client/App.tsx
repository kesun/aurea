import { OutfitPlayground } from './views/OutfitPlayground'
import { useEffect } from 'react'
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
