import { Dialog } from '../components/Dialog'
export function ShadePhotoDialog() {
  return (
    <Dialog id={'shadePhoto'} aria-label={'Product photo'}>
      <canvas id={'shadeCanvas'} />
      <button type={'button'} className={'photoX'} aria-label={'Close photo'} autoFocus>
        {'×'}
      </button>
    </Dialog>
  )
}
