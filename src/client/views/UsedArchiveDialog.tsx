import { DialogHeader } from '../components/DialogHeader'
import { ArchiveList } from '../components/Results'
export function UsedArchiveDialog() {
  return (
    <dialog id={'usedArchive'} aria-labelledby={'archiveTitle'}>
      <DialogHeader id="archiveTitle" title="Used up archive" />
      <input
        id={'archiveQuery'}
        type={'search'}
        placeholder={'Search archived products'}
        aria-label={'Search archived products'}
      />
      <div id={'archiveList'}>
        <ArchiveList />
      </div>
    </dialog>
  )
}
