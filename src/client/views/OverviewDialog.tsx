import { CloseButton } from '../components/CloseButton'
export function OverviewDialog() {
  return (
    <dialog id={'overview'} aria-labelledby={'overviewTitle'}>
      <div className={'row editorHeader'}>
        <h2 id={'overviewTitle'} />
        <button id="summaryArchive" type="button" aria-haspopup="dialog">Used up archive</button>
        <CloseButton />
      </div>
      <div id={'overviewBody'} />
    </dialog>
  )
}
