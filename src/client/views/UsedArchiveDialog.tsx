import { filterKey } from '../features/collectionSelectors.ts'
import { Dialog } from '../components/Dialog'
import { useRef, useState, useLayoutEffect } from 'react'
import { DialogHeader } from '../components/DialogHeader'
import { useInventory } from '../api/library'
import { useSummary, closeSummary } from '../stores/summary'
import { gridPhoto } from '../features/catalog'
import { cardLabels } from '../features/cards'
import { edit } from '../features/editor'
import { ProductInfo } from '../components/ProductCards'
import type { Product } from '../features/types'
function ArchiveInfo({ product: p }: { product: Product }) {
  return (
    <div className="archiveInfo">
      <ProductInfo p={p} labels={cardLabels(p)} />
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
            const src = p.photos[0]?.src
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
