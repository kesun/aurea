export function ShadePhotoDialog() {
  return (
    <dialog id={'shadePhoto'} aria-label={'Product photo'}>
      <canvas id={'shadeCanvas'} />
      <button type={'button'} className={'photoX'} aria-label={'Close photo'} autoFocus>
        {'×'}
      </button>
    </dialog>
  )
}
