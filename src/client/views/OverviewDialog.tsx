import { CloseButton } from '../components/CloseButton'
export function OverviewDialog() {
  return (
    <dialog id={'overview'} aria-labelledby={'overviewTitle'}>
      <div className={'row editorHeader'}>
        <h2 id={'overviewTitle'} />
        <CloseButton />
      </div>
      <div id={'overviewBody'} />
    </dialog>
  )
}
