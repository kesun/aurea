import { useEffect } from 'react'
import { startApp } from './features/sync'
import { CursorGlow } from './components/Glow'
import { mount } from './features/mount'
import { ConnectionStatus, CopyStatus, OfflineNotice, RecoverProducts } from './components/Connection'
import { Header } from './views/Header'
import { ViewNavigation } from './views/ViewNavigation'
import { Hairstyles } from './views/Hairstyles'
import { HairstyleDialog } from './views/HairstyleDialog'
import { Collection } from './views/Collection'
import { Playground } from './views/Playground'
import { BatchDialog } from './views/BatchDialog'
import { EditorDialog } from './views/EditorDialog'
import { ReviewDialog } from './views/ReviewDialog'
import { ShadePhotoDialog } from './views/ShadePhotoDialog'
import { SetViewDialog } from './views/SetViewDialog'
import { UsedArchiveDialog } from './views/UsedArchiveDialog'
import { OverviewDialog } from './views/OverviewDialog'
export function App() {
  useEffect(() => {
    const controller = new AbortController()
    startApp(controller.signal)
    return () => controller.abort()
  }, [])
  return (
    <>
      <div id={'ambience'} aria-hidden={'true'}>
        <CursorGlow />
      </div>
      <Header />
      <main ref={connectLegacyFeatures}>
        <OfflineNotice />
        <CopyStatus />
        <ViewNavigation />

        <Hairstyles />
        <HairstyleDialog />
        <Collection />
        <Playground />
        <div className={'row connection'} style={{ marginTop: '16px' }}>
          <ConnectionStatus />
          <RecoverProducts />
        </div>
      </main>
      <BatchDialog />
      <EditorDialog />
      <ReviewDialog />
      <ShadePhotoDialog />
      <SetViewDialog />
      <UsedArchiveDialog />
      <OverviewDialog />
    </>
  )
}

// Retire this callback with the last legacy feature.
function connectLegacyFeatures(node: HTMLElement | null) {
  if (node) return mount()
}
