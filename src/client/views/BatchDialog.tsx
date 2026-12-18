export function BatchDialog() {
  return (
    <dialog id={'batchDialog'} aria-labelledby={'batchTitle'}>
      <form id={'batchForm'}>
        <div className={'row editorHeader'}>
          <h2 id={'batchTitle'}>{'Bulk edit'}</h2>
          <button type={'button'} className={'right'} id={'batchClose'}>
            {'Close'}
          </button>
        </div>
        <p id={'batchHint'} />
        <div id={'batchFields'} />
        <div className={'row batchFooter'}>
          <small id={'batchChanges'} role={'status'} />
          <button className={'right primary'} id={'batchApply'} disabled>
            {'Apply changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
