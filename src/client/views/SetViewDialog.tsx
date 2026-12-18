import { CloseButton } from '../components/CloseButton'
export function SetViewDialog() {
  return (
    <dialog id={'setView'} aria-labelledby={'setTitle'}>
      <div className={'row editorHeader'}>
        <h2 id={'setTitle'} />
        <CloseButton />
      </div>
      <div className={'pieces'} id={'setPieces'} />
      <button type={'button'} id={'joinSet'}>
        {'＋ Add another piece'}
      </button>
    </dialog>
  )
}
