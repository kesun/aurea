import { DialogHeader } from '../components/DialogHeader'
export function OverviewDialog() {
  return (
    <dialog id={'overview'} aria-labelledby={'overviewTitle'}>
      <DialogHeader id="overviewTitle">
        <button id="summaryArchive" type="button" aria-haspopup="dialog">
          Used up archive
        </button>
      </DialogHeader>
      <div id={'overviewBody'} />
    </dialog>
  )
}
