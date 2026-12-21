import { useCardGlow } from '../components/Glow'
import { useNavigation } from '../stores/navigation'
import { useState, type ChangeEvent } from 'react'
import { hairResults } from '../features/hairResults'
import { useInventory } from '../api/library'
import { hairFlags, styleTags } from '../../domain/style'
import { addAccessory } from '../features/hairstyles'
import { useConnection } from '../stores/connection'
import type { Hair } from '../features/types'
import { HairstyleDialog, Portrait } from './HairstyleDialog'

const empty = { query: '', focus: '', kit: '', flag: '', level: '', shape: '', time: '' }
const key = 'aurea-hair-search-open'
function HairResults({
  results,
  onPick,
}: {
  results: ReturnType<typeof hairResults>
  onPick: (h: Hair) => void
}) {
  const { rows, accessories, total } = results
  return (
    <>
      <p id="hairCount" role="status">
        {rows.length} of {total} styles · {accessories} accessories listed
      </p>
      <div id="hairGrid" {...useCardGlow()}>
        {rows.length ? (
          rows.map(({ h, missing, flags }) => {
            return (
              <button className="card" key={h.id} data-hair={h.id} onClick={() => onPick(h)}>
                <div className="art">
                  <Portrait h={h} />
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
  const [filters, setFilters] = useState(empty)
  const [active, setActive] = useState<Hair | null>(null)
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(key) !== 'false'
    } catch {
      return true
    }
  })
  const inventory = useInventory()
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const criteria = { ...filters, query: filters.query.trim().toLowerCase() }
  const count = Object.values(criteria).filter(Boolean).length
  function field(name: keyof typeof empty) {
    return {
      value: filters[name],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setFilters({ ...filters, [name]: e.target.value }),
    }
  }
  function toggle() {
    setOpen(!open)
    try {
      localStorage.setItem(key, String(!open))
    } catch {}
  }

  return (
    <>
      <section id={'hairRoom'} hidden={useNavigation((state) => state.fashionView !== 'hair')}>
        <div className={'searchBar'}>
          <button
            id={'hairToggle'}
            type={'button'}
            aria-controls={'hairPanel'}
            aria-expanded={open}
            onClick={toggle}
          >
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
            <span id={'hairActive'}>{count ? count + ' active' : ''}</span>
            <svg width={'13'} height={'8'} aria-hidden={'true'}>
              <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
            </svg>
          </button>
          <button id={'hairClear'} type="button" hidden={open || !count} onClick={() => setFilters(empty)}>
            {'Clear all'}
          </button>
          <button id={'addHair'} hidden={readOnly} onClick={addAccessory} type={'button'} className={'right'}>
            {'+ Hair accessory'}
          </button>
        </div>
        <section className={'panel'} id={'hairPanel'} hidden={!open}>
          <div className={'row'}>
            <div className={'searchLine'}>
              <input
                type={'search'}
                id={'hairQuery'}
                {...field('query')}
                placeholder={'Search hairstyles...'}
                aria-label={'Search hairstyles'}
              />
              <button id={'hairReset'} onClick={() => setFilters(empty)}>
                {'Reset'}
              </button>
            </div>
            <select id={'hairLevel'} {...field('level')} aria-label={'Difficulty'}>
              <option value={''}>{'All levels'}</option>
              <option>{'Very easy'}</option>
              <option>{'Easy'}</option>
              <option>{'Intermediate'}</option>
            </select>
            <select id={'hairTime'} {...field('time')} aria-label={'Time'}>
              <option value={''}>{'Any time'}</option>
              <option value={'2'}>{'Up to 2 min'}</option>
              <option value={'5'}>{'Up to 5 min'}</option>
              <option value={'10'}>{'Up to 10 min'}</option>
            </select>
            <select id={'hairShape'} {...field('shape')} aria-label={'Hair arrangement'}>
              <option value={''}>{'All styles'}</option>
              <option>{'Braid'}</option>
              <option>{'Down'}</option>
              <option>{'Half up'}</option>
              <option>{'Ponytail'}</option>
              <option>{'Up'}</option>
            </select>
            <select id={'hairStyle'} {...field('focus')} aria-label={'Aesthetic'}>
              <option value="">All aesthetics</option>
              {styleTags.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select id={'hairFilter'} {...field('flag')} aria-label={'My hairstyles'}>
              <option value="">All preferences</option>
              {hairFlags.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select id={'hairKit'} {...field('kit')} aria-label={'Accessories'}>
              <option value={''}>{'All accessories'}</option>
              <option value={'ready'}>{'Have essentials'}</option>
              <option value={'missing'}>{'Missing essentials'}</option>
            </select>
          </div>
        </section>
        <HairResults
          results={hairResults(inventory?.items ?? [], inventory?.hairPrefs ?? {}, criteria)}
          onPick={setActive}
        />
      </section>
      <HairstyleDialog h={active} focus={filters.focus} dismiss={() => setActive(null)} />
    </>
  )
}
