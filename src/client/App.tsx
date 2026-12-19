import { mount } from './features/mount'
import { ConnectionStatus, CopyStatus } from './components/Connection'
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
import { BackDialog } from './views/BackDialog'
export function App() {
  return (
    <>
      <div id={'ambience'} aria-hidden={'true'}>
        <div id={'opalGlow'} />
      </div>
      <Header />
      <main ref={connectLegacyFeatures}>
        <p id={'offlineNotice'} hidden style={{ textAlign: 'center', margin: '12px auto 0' }}>
          {'Offline · View only. Reconnect to your computer to edit. '}
          <button id={'reconnect'} type={'button'}>
            {'Retry connection'}
          </button>
        </p>
        <CopyStatus />
        <ViewNavigation />
        <div id={'wardrobeNav'} className={'worlds'} role={'group'} aria-label={'Fashion views'} hidden>
          <button id={'wardrobeHome'}>{'Wardrobe'}</button>
          <button id={'hairHome'}>{'Hairstyles'}</button>
        </div>
        <Hairstyles />
        <HairstyleDialog />
        <Collection />
        <Playground />
        <div className={'row connection'} style={{ marginTop: '16px' }}>
          <ConnectionStatus />
          <button hidden id={'recoverProducts'}>
            {'Copy earlier browser products'}
          </button>
        </div>
      </main>
      <BatchDialog />
      <EditorDialog />
      <ReviewDialog />
      <ShadePhotoDialog />
      <SetViewDialog />
      <UsedArchiveDialog />
      <OverviewDialog />
      <BackDialog />
    </>
  )
}

// Retire this callback with the last legacy feature.
function connectLegacyFeatures(node: HTMLElement | null) {
  if (node) return mount()
}
