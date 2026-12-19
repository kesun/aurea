import { useNavigation } from '../stores/navigation'
import { PrepGroups, ScentPair } from '../components/Results'
export function Playground() {
  return (
    <section
      id={'studio'}
      hidden={useNavigation((state) => state.fashion || state.beautyView !== 'playground')}
    >
      <div className={'lookBar'}>
        <div className={'lookActions'}>
          <b id={'lookCount'} aria-live={'polite'} />
          <button id={'surprise'} aria-expanded={'false'} aria-controls={'styleChoices'}>
            <span aria-hidden={'true'}>{'✦'}</span>
            {' Surprise me'}
          </button>
          <button
            id={'evenLook'}
            hidden
            title={'Give shades equal widths'}
            aria-label={'Give shades equal widths'}
          >
            {'Even'}
          </button>
          <button id={'undoLook'}>{'Undo'}</button>
          <button id={'clearLook'}>{'Clear look'}</button>
        </div>
        <div id={'styleChoices'} hidden />
        <label id={'paletteRule'}>
          <input type={'checkbox'} id={'onePalette'} />
          <span>
            {'One palette per category'}
            <small>{'Mix singles only with other singles. Clear layers are still allowed.'}</small>
          </span>
        </label>
        <div id={'lookStrip'} />
      </div>
      <aside id={'scentPair'} hidden>
        <ScentPair />
      </aside>
      <details id={'lookGuide'} hidden />
      <div className={'workbench'}>
        <details id={'lookDetails'} open>
          <summary>{'My picks'}</summary>
          <details id={'prepList'} open hidden>
            <summary>
              {'Prep list '}
              <small id={'prepCount'} />
            </summary>
            <div id={'prepGroups'}>
              <PrepGroups />
            </div>
          </details>
          <div id={'lookList'} />
        </details>
        <section className={'shadeSource'}>
          <div id={'lookKinds'} role={'group'} aria-label={'Makeup categories'} />
          <div className={'lookSearch'}>
            <input
              type={'search'}
              id={'lookQuery'}
              placeholder={'Search shades…'}
              aria-label={'Search playground shades'}
            />
            <select id={'lookFamily'} aria-label={'Colour family'} />
          </div>
          <div id={'lookChoices'} />
        </section>
      </div>
    </section>
  )
}
