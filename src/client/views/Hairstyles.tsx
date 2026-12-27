import { EmptyState } from '../components/EmptyState'
import { CardDivider } from '../components/ProductCards'
import { SearchPanel } from '../components/SearchPanel'
import { closeEditor } from '../features/atelier'
import { updateCanvas } from '../stores/atelier'
import { currentView, useEditing, useNavigation } from '../stores/navigation'
import { useMemo, useState, type ChangeEvent } from 'react'
import { hairIndex, hairResults } from '../features/hairResults'
import { useInventory } from '../api/library'
import { hairFlags, styleTags } from '../../domain/style'
import { addAccessory } from '../features/hairstyles'
import { useConnection } from '../stores/connection'
import type { Hair } from '../features/types'
import { HairstyleDialog, Portrait } from './HairstyleDialog'

const empty = { query: '', focus: '', kit: '', flag: '', level: '', shape: '', time: '' }
function HairResults({
  reset,
  results,
  onPick,
}: {
  reset: () => void
  results: ReturnType<typeof hairResults>
  onPick: (h: Hair) => void
}) {
  const { rows, accessories, total } = results
  return (
    <>
      <p id="hairCount" role="status">
        {rows.length} of {total} styles · {accessories} accessories listed
      </p>
      <div id="hairGrid">
        {rows.length ? (
          rows.map(({ h, missing, flags }) => {
            return (
              <button className="card" key={h.id} data-hair={h.id} onClick={() => onPick(h)}>
                <div className="art">
                  <Portrait h={h} />
                </div>
                <div className="info">
                  <CardDivider />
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
          <EmptyState
            view="hair"
            title="No styles match"
            action={<button onClick={reset}>Clear filters</button>}
          >
            Try a different length, time or accessory.
          </EmptyState>
        )}
      </div>
    </>
  )
}
export function Hairstyles() {
  const viewing = useNavigation(currentView) === 'hair'
  const editing = useEditing((s) => s.section === 'hair')
  const [filters, setFilters] = useState(empty)
  const [active, setActive] = useState<Hair | null>(null)
  const inventory = useInventory()
  const items = viewing || editing ? inventory?.items : undefined
  const index = useMemo(() => (items ? hairIndex(items, filters.focus) : null), [items, filters.focus])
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
  return (
    <>
      <section id={'hairRoom'} hidden={!viewing && !editing}>
        <SearchPanel
          hair
          activeLabel={count ? count + ' active' : ''}
          reset={() => setFilters(empty)}
          tools={
            <button
              id="addHair"
              hidden={readOnly || editing}
              onClick={addAccessory}
              type={'button'}
              className={'right'}
            >
              {'+ Hair accessory'}
            </button>
          }
        >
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
        </SearchPanel>
        {index && (
          <HairResults
            reset={() => setFilters(empty)}
            results={hairResults(index, inventory?.hairPrefs ?? {}, criteria)}
            onPick={
              editing
                ? (h) => {
                    updateCanvas({ hair: h.id })
                    closeEditor()
                  }
                : setActive
            }
          />
        )}
      </section>
      <HairstyleDialog h={active} focus={filters.focus} dismiss={() => setActive(null)} />
    </>
  )
}
