import { useCardGlow } from '../components/Glow'
import { useNavigation } from '../stores/navigation'
import { useHairstyles } from '../stores/hairstyles'
function HairResults() {
  const { rows, accessories, total } = useHairstyles()
  return (
    <>
      <p id="hairCount" role="status">
        {rows.length} of {total} styles · {accessories} accessories listed
      </p>
      <div id="hairGrid" {...useCardGlow()}>
        {rows.length ? (
          rows.map(({ h, missing, flags }) => {
            const i = h.id - 1
            return (
              <button className="card" key={h.id} data-hair={h.id}>
                <div className="art">
                  <span
                    aria-hidden="true"
                    className="hairPortrait"
                    style={{
                      backgroundImage: 'url(hair-' + (1 + Math.floor(i / 9)) + '.webp)',
                      backgroundPosition: (i % 3) * 50 + '% ' + Math.floor((i % 9) / 3) * 50 + '%',
                    }}
                  />
                </div>
                <div className="info">
                  <svg className="cardDivider" viewBox="-54 -24 108 48" aria-hidden="true">
                    <use href="#diamondDivider" />
                  </svg>
                  <div className="cardLabel">
                    <div className="brand">
                      {h.level} · {h.time} min
                    </div>
                    <h3>{h.name}</h3>
                    <div className="cardType">
                      {missing.length ? missing.join(' + ') + ' needed' : 'Essentials ready'}
                    </div>
                    {flags.length > 0 && <div className="cardType">{flags.join(' · ')}</div>}
                  </div>
                </div>
              </button>
            )
          })
        ) : (
          <p>No styles match. Try resetting the filters.</p>
        )}
      </div>
    </>
  )
}
export function Hairstyles() {
  return (
    <section id={'hairRoom'} hidden={useNavigation((state) => !state.hairView)}>
      <div className={'searchBar'}>
        <button id={'hairToggle'} type={'button'} aria-controls={'hairPanel'} aria-expanded={'true'}>
          <svg
            width={'17'}
            height={'17'}
            viewBox={'0 0 20 20'}
            fill={'none'}
            stroke={'currentColor'}
            strokeWidth={'1.6'}
            aria-hidden={'true'}
          >
            <circle cx={'8'} cy={'8'} r={'6'} />
            <path d={'M12 12L18 18'} />
          </svg>
          <span className={'filterLabel'}>{'Search & filters'}</span>
          <span id={'hairActive'} />
          <svg width={'13'} height={'8'} aria-hidden={'true'}>
            <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
          </svg>
        </button>
        <button id={'hairClear'} type={'button'} hidden>
          {'Clear all'}
        </button>
        <button id={'addHair'} type={'button'} className={'right'}>
          {'+ Hair accessory'}
        </button>
      </div>
      <section className={'panel'} id={'hairPanel'}>
        <div className={'row'}>
          <div className={'searchLine'}>
            <input
              type={'search'}
              id={'hairQuery'}
              placeholder={'Search hairstyles...'}
              aria-label={'Search hairstyles'}
            />
            <button id={'hairReset'}>{'Reset'}</button>
          </div>
          <select id={'hairLevel'} aria-label={'Difficulty'}>
            <option value={''}>{'All levels'}</option>
            <option>{'Very easy'}</option>
            <option>{'Easy'}</option>
            <option>{'Intermediate'}</option>
          </select>
          <select id={'hairTime'} aria-label={'Time'}>
            <option value={''}>{'Any time'}</option>
            <option value={'2'}>{'Up to 2 min'}</option>
            <option value={'5'}>{'Up to 5 min'}</option>
            <option value={'10'}>{'Up to 10 min'}</option>
          </select>
          <select id={'hairShape'} aria-label={'Hair arrangement'}>
            <option value={''}>{'All styles'}</option>
            <option>{'Braid'}</option>
            <option>{'Down'}</option>
            <option>{'Half up'}</option>
            <option>{'Ponytail'}</option>
            <option>{'Up'}</option>
          </select>
          <select id={'hairStyle'} aria-label={'Aesthetic'} />
          <select id={'hairFilter'} aria-label={'My hairstyles'} />
          <select id={'hairKit'} aria-label={'Accessories'}>
            <option value={''}>{'All accessories'}</option>
            <option value={'ready'}>{'Have essentials'}</option>
            <option value={'missing'}>{'Missing essentials'}</option>
          </select>
        </div>
      </section>
      <HairResults />
    </section>
  )
}
