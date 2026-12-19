import { DialogHeader } from '../components/DialogHeader'
export function SetViewDialog() {
  return (
    <dialog id={'setView'} aria-labelledby={'setTitle'}>
      <DialogHeader id="setTitle" />
      <div className={'pieces'} id={'setPieces'} />
      <button type={'button'} id={'joinSet'}>
        {'＋ Add another piece'}
      </button>
    </dialog>
  )
}
