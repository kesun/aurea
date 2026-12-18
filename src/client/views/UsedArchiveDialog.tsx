import { CloseButton } from '../components/CloseButton'
export function UsedArchiveDialog() {
  return (
    <dialog id={'usedArchive'} aria-labelledby={'archiveTitle'}>
      <div className={'row editorHeader'}>
        <h2 id={'archiveTitle'}>{'Used up archive'}</h2>
        <CloseButton />
      </div>
      <input
        id={'archiveQuery'}
        type={'search'}
        placeholder={'Search archived products'}
        aria-label={'Search archived products'}
      />
      <div id={'archiveList'} />
    </dialog>
  )
}
