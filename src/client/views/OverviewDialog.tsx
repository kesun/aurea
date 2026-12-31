import { filterKey, wornIn } from '../features/collectionSelectors.ts'
import { Dialog } from '../components/Dialog'
import { memo, useRef, useLayoutEffect, type CSSProperties } from 'react'
import { DialogHeader } from '../components/DialogHeader'
import { useNavigation } from '../stores/navigation'
import { useInventory } from '../api/library'
import { openArchive, openOverview, closeSummary, useSummary } from '../stores/summary'

import { byName } from '../../domain/controls.ts'
import { isFashion } from '../features/wardrobe'
import { stockLabel, stockFields } from '../features/stock'
import type { Product } from '../features/types'
import { families, colourFamily } from '../../engines/colour'
function group<T>(rows: T[], field: (row: T) => string | undefined, shadeCount?: (row: T) => number) {
  const groups = new Map<string, { label: string; count: number; shades: number }>()
  for (const row of rows) {
    const label = field(row)?.trim() || 'Unspecified',
      key = filterKey(label)
    if (!groups.has(key)) groups.set(key, { label, count: 0, shades: 0 })
    const entry = groups.get(key)!
    entry.count++
    entry.shades += shadeCount?.(row) ?? 0
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || byName(a.label, b.label))
}

function useCollection() {
  const fashion = useNavigation((s) => s.world === 'fashion')
  const items = useInventory()?.items ?? []
  const list: Product[] = items.filter((p) => !p.archivedAt && isFashion(p) === fashion)
  const brands = group(
    list.filter((p) => filterKey(p.brand)),
    (p) => p.brand,
  )
  const categories = group(
    list,
    (p) => p.kind,
    (p) => p.shades.length,
  )
  return { fashion, list, brands, categories }
}
function plural(n: number, label: string) {
  return n === 1 ? label : label === 'category' ? 'categories' : label + 's'
}
export const CollectionStats = memo(function CollectionStats({ loading }: { loading: boolean }) {
  const { fashion, list, brands, categories } = useCollection()
  const third = fashion ? categories.length : list.reduce((n, p) => n + p.shades.length, 0)
  return (
    <button
      type="button"
      id="collectionStats"
      disabled={loading}
      aria-haspopup="dialog"
      aria-controls="overview"
      title="Collection summary"
      aria-label={
        loading
          ? 'Loading collection summary'
          : 'Open collection summary, ' + list.length + (fashion ? ' fashion items' : ' beauty products')
      }
      onClick={openOverview}
    >
      <span>
        <b>{loading ? '–' : brands.length}</b>
        {plural(brands.length, 'brand')}
      </span>
      <span>
        <b>{loading ? '–' : list.length}</b>
        {plural(list.length, fashion ? 'item' : 'product')}
      </span>
      <span>
        <b>{loading ? '–' : third}</b>
        {plural(third, fashion ? 'category' : 'shade')}
      </span>
    </button>
  )
})
function Chart({
  title,
  groups,
  total,
  kind,
  showShades,
}: {
  title: string
  groups: ReturnType<typeof group>
  total: number
  kind?: 'family' | 'category'
  showShades?: boolean
}) {
  if (!groups.length) return null
  const rows = groups.map(({ label, count, shades }) => (
    <div className="statRow" key={label}>
      <span>{label}</span>
      <span>
        <b>{count}</b>
        {showShades && (
          <>
            {' '}
            <small>
              · {shades} {plural(shades, 'shade')}
            </small>
          </>
        )}
      </span>
      <i
        aria-hidden="true"
        style={
          {
            '--share': (100 * count) / total + '%',
            '--paint':
              kind === 'family'
                ? families[label as keyof typeof families]
                : 'linear-gradient(90deg,#b16e77,#dfaa8e)',
          } as CSSProperties
        }
      />
    </div>
  ))
  const limit = kind ? rows.length : 6
  return (
    <section>
      <h3>{title}</h3>
      {rows.slice(0, limit)}
      {rows.length > limit && (
        <details>
          <summary>Show {rows.length - limit} more</summary>
          {rows.slice(limit)}
        </details>
      )}
    </section>
  )
}
function Overview() {
  const { list, fashion, brands, categories } = useCollection()
  const unit = fashion ? 'items' : 'products'
  if (!list.length) return <p>No {unit} in this collection yet.</p>
  const shades = list.flatMap((p) => p.shades)
  const extras = stockLabel(
    Object.fromEntries(
      stockFields.map((key) => [key, list.reduce((sum, p) => sum + Number(p[key] || 0), 0)]),
    ),
  )
  const metrics: [number, string][] = [
    [list.length, fashion ? 'item' : 'product'],
    fashion ? [categories.length, 'category'] : [shades.length, 'shade'],
    [brands.length, 'brand'],
  ]
  return (
    <>
      <p>Entire collection · filters excluded</p>
      <div className="overviewMetrics">
        {metrics.map(([n, label]) => (
          <div key={label}>
            <b>{n}</b>
            {plural(n, label)}
          </div>
        ))}
      </div>
      {extras && <p className="stockTotal">Extra stock · {extras}</p>}
      <Chart
        title={'Categories · ' + unit}
        groups={categories}
        total={list.length}
        kind="category"
        showShades={!fashion}
      />
      <div className="overviewGrid">
        {fashion ? (
          <>
            <Chart title="Item types" groups={group(list, (p) => p.format)} total={list.length} />
            <Chart title="Seasons" groups={group(list.flatMap(wornIn), (v) => v)} total={list.length} />
            <Chart
              title="Sets · pieces"
              groups={group(
                list.filter((p) => p.setId),
                (p) => p.setName,
              )}
              total={list.length}
            />
          </>
        ) : (
          <>
            <Chart
              title="Colour families · shades"
              groups={group(shades, (s) => colourFamily(s.c))}
              total={shades.length}
              kind="family"
            />
            <Chart title="Finishes · shades" groups={group(shades, (s) => s.f)} total={shades.length} />
          </>
        )}
        <Chart title={'Brands · ' + unit} groups={brands} total={list.length} />
        <Chart title={'Storage · ' + unit} groups={group(list, (p) => p.place)} total={list.length} />
      </div>
    </>
  )
}
export function OverviewDialog() {
  const fashion = useNavigation((s) => s.world === 'fashion')
  const visible = useSummary((s) => s.panel === 'overview')
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (visible) dialog.showModal()
    else dialog.close()
  }, [visible])
  return (
    <Dialog ref={ref} id="overview" aria-labelledby="overviewTitle" onClose={() => closeSummary('overview')}>
      <DialogHeader id="overviewTitle" title={fashion ? 'Wardrobe summary' : 'Beauty summary'}>
        <button
          id="summaryArchive"
          hidden={fashion}
          type="button"
          aria-haspopup="dialog"
          onClick={openArchive}
        >
          Used up archive
        </button>
      </DialogHeader>
      {visible && (
        <div id="overviewBody">
          <Overview />
        </div>
      )}
    </Dialog>
  )
}
