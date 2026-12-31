import { seasons, filterKey } from '../features/collectionSelectors.ts'
import { useMemo, type CSSProperties } from 'react'
import { useFilters, useSorting, type Criteria } from '../stores/filters'
import { browsesInventory, currentView, useNavigation } from '../stores/navigation'
import { useAvailability, setAvailability } from '../stores/availability'
import { useInventory } from '../api/library'
import { suggestions } from '../features/suggestions'
import { fashionKinds, setsFor, isFashion } from '../features/wardrobe'

import { categoryOptions, specs, byName, alphabetical } from '../../domain/controls.ts'
import { sortViews, changeSort } from '../features/ordering'
import { reconcileFilters, reset } from '../features/collection'
import { allFinishes } from '../features/editorOptions'
import { styleTags } from '../../domain/style'
import { families, rgb } from '../../engines/colour'
function countInk(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return light > 0.179 ? '#000' : '#fff'
}

function update(change: Partial<Criteria> & { custom?: string }) {
  useFilters.setState(change)
  reconcileFilters()
}
function SortOrder({ index }: { index: number }) {
  const target = useFilters((s) => s.target)
  const key = useSorting((s) => s.keys[index])
  const label = target ? 'Closest match' : index === 1 ? 'Similarity + lightness' : 'Last added first'
  const choices = Object.entries(sortViews[index])
    .filter(([value]) => !target || value !== 'similar')
    .sort((a, b) => byName(a[1], b[1]))
  return (
    <label className="sortLabel">
      Sort by{' '}
      <select
        id="sortOrder"
        value={target && key === 'similar' ? '' : key}
        onChange={(e) => {
          changeSort(index, e.currentTarget.value)
        }}
      >
        <option value="">{label}</option>
        {choices.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
function Tones({
  library,
  hidden,
  totals,
}: {
  totals: Map<string, number>
  library: boolean
  hidden: boolean
}) {
  const { family, custom } = useFilters()
  return (
    <div id="tones" className="row" hidden={hidden}>
      <div id="families">
        {Object.entries(families).map(([name, c]) => {
          const n = totals.get(name) ?? 0
          return (
            <button
              key={name}
              className="family"
              data-family={name}
              aria-pressed={family === name}
              title={name}
              aria-label={library ? name + ', ' + n + (n === 1 ? ' shade' : ' shades') : name}
              disabled={library && !n && family !== name}
              onClick={() => update({ family: family === name ? '' : name, target: '' })}
            >
              <span className="dot" style={{ '--c': c, '--ink': countInk(c) } as CSSProperties}>
                <span className={n >= 100 ? 'total wide' : 'total'} aria-hidden="true">
                  {library ? n : ''}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <label
        className="customPicker"
        style={{ display: 'flex', alignItems: 'center', flex: 'none', '--picked': custom } as CSSProperties}
      >
        <input
          type="color"
          aria-label="Custom colour"
          title="Custom colour"
          id="custom"
          value={custom}
          onChange={(e) =>
            update({ family: '', target: e.currentTarget.value, custom: e.currentTarget.value })
          }
        />
      </label>
    </div>
  )
}
export function CollectionFilters({ totals }: { totals: Map<string, number> }) {
  const navigation = useNavigation()
  const view = currentView(navigation)
  const fashion = navigation.world === 'fashion'
  const library = view === 'library'
  const f = useFilters()
  const availability = useAvailability((s) => s.value)
  const inventory = useInventory()
  const items = browsesInventory(view) ? inventory?.items : undefined
  const list = useMemo(
    () => (items ?? []).filter((p) => !p.archivedAt && isFashion(p) === fashion),
    [items, fashion],
  )
  const scent = f.category === 'Fragrances'
  const { brands, locations, sets } = useMemo(
    () => ({
      brands: suggestions('brand', '', list),
      locations: suggestions('place', '', list).sort(byName),
      sets: fashion ? [...setsFor(list).values()].sort((a, b) => byName(a.name, b.name)) : [],
    }),
    [list, fashion],
  )
  const series = useMemo(() => suggestions('series', f.brandFilter, list), [f.brandFilter, list])
  function field(id: keyof Criteria) {
    return {
      id,
      value: f[id],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        update({ [id]: e.currentTarget.value }),
    }
  }
  function options(label: string, values: readonly string[], normalize = false) {
    return (
      <>
        <option value="">{label}</option>
        {values.map((value) => (
          <option key={value} value={normalize ? filterKey(value) : value}>
            {value}
          </option>
        ))}
      </>
    )
  }
  return (
    <>
      <div className="row">
        <div className="searchLine">
          <input
            type="search"
            {...field('query')}
            placeholder={fashion ? 'Search wardrobe…' : 'Search products…'}
            aria-label="Search"
          />
          <button id="reset" onClick={reset}>
            Reset
          </button>
          <SortOrder index={fashion ? 2 : Number(library)} />
        </div>
        <select {...field('brandFilter')} aria-label="Brand">
          {options('All brands', brands, true)}
        </select>
        <select {...field('setFilter')} aria-label="Fashion set" hidden={!fashion}>
          <option value="">All items</option>
          <option value="solo">Standalone items</option>
          <option value="sets">Items in sets</option>
          {sets.map((set) => (
            <option key={set.id} value={set.id}>
              {set.name}
            </option>
          ))}
        </select>
        <select {...field('seriesFilter')} aria-label="Series" hidden={fashion}>
          {options('All series', series, true)}
        </select>
        <select {...field('category')} aria-label="Category">
          {options(
            fashion ? 'All categories' : 'All products',
            fashion ? fashionKinds : categoryOptions.filter((kind) => !library || kind !== 'Fragrances'),
          )}
        </select>
        <select {...field('finish')} aria-label="Finish" hidden={fashion || scent}>
          {options('All finishes', allFinishes)}
        </select>
        <select {...field('seasonFilter')} aria-label="Season" hidden={!fashion}>
          {options('All seasons', seasons)}
        </select>
        <select {...field('scentFilter')} aria-label="Scent family" hidden={!scent}>
          {options('All scent families', alphabetical(specs.Fragrances.values))}
        </select>
        <select {...field('placeFilter')} aria-label="Where it's stored">
          {options('All locations', locations, true)}
        </select>
        <select {...field('aestheticFilter')} aria-label="Aesthetic">
          {options('All aesthetics', styleTags)}
        </select>
        <select {...field('wearFilter')} aria-label="Wardrobe availability" hidden={!fashion}>
          {options('All availability', ['Available', 'In laundry', 'Set aside'])}
        </select>
        <select
          id="availabilityFilter"
          hidden={fashion}
          aria-label="Availability"
          value={availability}
          onChange={(event) => {
            setAvailability(event.currentTarget.value)
          }}
        >
          <option value="all">All availability</option>
          <option value="available">Available</option>
          <option value="aside">Set aside</option>
        </select>
      </div>
      <Tones totals={totals} library={library} hidden={fashion || scent} />
    </>
  )
}
