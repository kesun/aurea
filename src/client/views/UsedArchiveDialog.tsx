import { filterKey } from '../features/collectionSelectors.ts'
import { Dialog } from '../components/Dialog'
import { useRef, useState, useLayoutEffect, type CSSProperties } from 'react'
import { DialogHeader } from '../components/DialogHeader'
import { useInventory } from '../api/library'
import { useSummary, closeSummary } from '../stores/summary'
import { gridPhoto } from '../features/catalog'
import { cardLabels } from '../features/cards'
import { edit } from '../features/editor'
import { isClear, surfaceFinish } from '../../domain/products'
import { reflectiveFinishes } from '../../engines/makeup'
import { colourFamily } from '../../engines/colour'
import type { Product } from '../features/types'
function ArchiveInfo({ product: p }: { product: Product }) {
  const { line, heading, title, caption } = cardLabels(p)
  const finish = surfaceFinish(p)
  return (
    <div className="archiveInfo">
      <div className="cardLabel" title={title}>
        <div className="brand">{line}</div>
        <h3>
          <span>{heading}</span>
          {p.colourLabel && <span className="productCode">{p.colourLabel}</span>}
        </h3>
        {caption.map((text, i) => (
          <div key={i} className="cardType">
            {text}
          </div>
        ))}
      </div>
      {p.kind === 'Fragrances' ? (
        <small>
          {[
            p.detail,
            p.volume && p.volume + ' ml',
            p.remaining !== '' && p.remaining != null ? p.remaining + '% left' : '',
          ]
            .filter(Boolean)
            .join(' / ')}
        </small>
      ) : (
        <>
          {(!p.shades.length || p.kind === 'Mascara') && p.detail && <small>{p.detail}</small>}
          <div className="matches">
            {isClear(p) ? (
              <i
                className="lookChip clearChip"
                role="img"
                aria-label="Clear / colourless"
                title="Clear / colourless"
              >
                <svg viewBox="0 0 32 32" preserveAspectRatio="none" aria-hidden="true">
                  <use href="#clearCrystal" />
                </svg>
                {reflectiveFinishes.includes(finish) && (
                  <svg
                    className="finishIcon"
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    stroke="#744333"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  >
                    <use href={'#finish' + finish} />
                  </svg>
                )}
              </i>
            ) : (
              p.shades.map(({ c }, i) => (
                <i
                  key={i}
                  role="img"
                  aria-label={colourFamily(c) + ' ' + c}
                  style={{ '--swatch': c } as CSSProperties}
                />
              ))
            )}
          </div>
        </>
      )}
      <small>
        Archived{' '}
        {new Date(p.archivedAt!).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })}
      </small>
    </div>
  )
}
function ArchiveSearch() {
  const [search, setSearch] = useState('')
  const query = filterKey(search)
  const items = useInventory()?.items ?? []
  const archived = items
    .filter(
      (p) =>
        p.archivedAt &&
        [p.brand, p.series, p.name, p.kind, p.format, p.colourLabel, p.detail]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) => b.archivedAt! - a.archivedAt!)

  return (
    <>
      <input
        id="archiveQuery"
        type="search"
        placeholder="Search archived products"
        aria-label="Search archived products"
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      <div id="archiveList">
        {!archived.length ? (
          <p>
            {query
              ? 'No matching archived products.'
              : 'No used up products. To archive one, open a product, tick Used up and save.'}
          </p>
        ) : (
          archived.map((p, i) => {
            const src = p.cover || p.openPhoto
            return (
              <button
                type="button"
                key={p.uid ?? i}
                data-archived={i}
                aria-haspopup="dialog"
                onClick={() => edit(p)}
              >
                {src && <img loading="lazy" alt="" src={gridPhoto(src)} />}
                <ArchiveInfo product={p} />
              </button>
            )
          })
        )}
      </div>
    </>
  )
}
export function UsedArchiveDialog() {
  const visible = useSummary((s) => s.panel === 'archive')
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (visible) dialog.showModal()
    else dialog.close()
  }, [visible])
  return (
    <Dialog ref={ref} id="usedArchive" aria-labelledby="archiveTitle" onClose={() => closeSummary('archive')}>
      <DialogHeader id="archiveTitle" title="Used up archive" />
      {visible && <ArchiveSearch />}
    </Dialog>
  )
}
