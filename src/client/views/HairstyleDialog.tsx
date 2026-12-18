export function HairstyleDialog() {
  return (
    <dialog id={'hairDialog'} aria-labelledby={'hairTitle'}>
      <div className={'row editorHeader'}>
        <h2 id={'hairTitle'} />
        <button className={'right'} id={'hairClose'}>
          {'Close'}
        </button>
      </div>
      <div id={'hairBody'}>
        <div id={'hairContents'} />
        <div className={'styleTags'} id={'hairFlags'} />
        <div className={'row'}>
          <button id={'saveHair'} className={'right primary'}>
            {'Save preferences'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
