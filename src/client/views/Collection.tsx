import { EmptyState } from '../components/EmptyState'
import { addItem, edit } from '../features/editor'
import { SearchPanel } from '../components/SearchPanel'
import { useMemo } from 'react'
import { useFilters, useSorting } from '../stores/filters'
import { useAvailability } from '../stores/availability'
import { useSelection, useGallery, toggleGallery, gridClass } from '../stores/selection'
import { useConnection } from '../stores/connection'
import { useInventory } from '../api/library'
import { isFashion } from '../features/wardrobe'
import { activateRow, collectionModel, reset } from '../features/collection'
import { BatchDialog } from './BatchDialog'
import { CollectionFilters } from './CollectionFilters'
import { CollectionStats } from './OverviewDialog'
import { browsesInventory, currentView, useNavigation } from '../stores/navigation'
import { Grid } from '../components/Results'
export function Collection() {
  const navigation = useNavigation()
  const view = currentView(navigation)
  const active = browsesInventory(view)
  const fashion = navigation.world === 'fashion'
  const inventory = useInventory()
  const items = inventory?.items
  const drafts = inventory?.inbox?.filter((p) => isFashion(p) === fashion) ?? []
  const offline = useConnection((s) => s.offline)
  const preferredMode = useConnection((s) => s.preferredMode)
  const busy = useConnection((s) => s.busy)
  const { library, ids } = useSelection()
  const selecting = !!library
  const shades = view === 'library'
  const index = fashion ? 2 : Number(shades)
  const compact = useGallery((s) => s.views[index]) || selecting
  const filters = useFilters()
  const availability = useAvailability((s) => s.value)
  const sort = useSorting((s) => s.keys[index])
  const readOnly = offline || preferredMode
  const { grid, count, totals, activeLabel } = useMemo(
    () => collectionModel(active ? (items ?? []) : [], filters, availability, fashion, shades, sort),
    [active, items, filters, availability, fashion, shades, sort],
  )
  const loading = active && !inventory && !offline
  const canSelect =
    !offline &&
    !preferredMode &&
    !selecting &&
    !shades &&
    items?.some((p) => !p.archivedAt && isFashion(p) === fashion)
  return (
    <div id={'browse'} hidden={!active}>
      <span id={'count'} role={'status'}>
        {loading ? 'Loading collection…' : count}
      </span>
      <SearchPanel
        activeLabel={activeLabel}
        reset={reset}
        tools={
          <>
            <CollectionStats loading={loading} />
            <div id={'viewTools'}>
              <button
                id={'selectItems'}
                type={'button'}
                title={'Select products to edit'}
                aria-label={'Select products to edit'}
                hidden={!canSelect}
                disabled={!!busy}
                onClick={() => {
                  if (items) useSelection.setState({ library: items, ids: new Set() })
                }}
              >
                <svg
                  width={'20'}
                  height={'20'}
                  viewBox={'0 0 24 24'}
                  fill={'none'}
                  stroke={'currentColor'}
                  strokeWidth={'1.8'}
                  aria-hidden={'true'}
                >
                  <rect x={'3'} y={'3'} width={'18'} height={'18'} rx={'5'} />
                  <path d={'m7 12 3.5 3.5L17 8'} />
                </svg>
              </button>
              <button
                type={'button'}
                id={'galleryToggle'}
                hidden={selecting}
                onClick={() => toggleGallery(index)}
                aria-label={shades ? 'Compact shade grid' : 'Photo grid'}
                aria-controls={'grid'}
                aria-pressed={compact}
                title={
                  shades
                    ? compact
                      ? 'Show shade details'
                      : 'Show swatches only'
                    : compact
                      ? 'Show product details'
                      : 'Show photos only'
                }
              >
                <svg
                  width={'18'}
                  height={'18'}
                  viewBox={'0 0 18 18'}
                  fill={'currentColor'}
                  aria-hidden={'true'}
                >
                  <path
                    d={
                      'M0 0h5v5H0zM6.5 0h5v5h-5zM13 0h5v5h-5zM0 6.5h5v5H0zM6.5 6.5h5v5h-5zM13 6.5h5v5h-5zM0 13h5v5H0zM6.5 13h5v5h-5zM13 13h5v5h-5z'
                    }
                  />
                </svg>
              </button>
            </div>
          </>
        }
      >
        <CollectionFilters totals={totals} />
      </SearchPanel>
      <BatchDialog grid={grid} />
      {!!drafts.length && !selecting && (
        <details id="inbox">
          <summary>Inbox · {drafts.length} unfinished</summary>
          <div>
            {drafts.map((p) => (
              <button key={p.uid} disabled={!!busy} onClick={() => edit(p)}>
                {p.photos.length > 0 && <img src={p.photos[0].src} loading="lazy" alt="" />}
                <span>
                  {[p.brand, p.name || p.kind, p.colourLabel].filter(Boolean).join(' · ')}
                  <small>{[p.format, p.place].filter(Boolean).join(' · ')}</small>
                </span>
              </button>
            ))}
          </div>
        </details>
      )}
      <section className={gridClass(shades, compact)} id="grid" aria-busy={loading}>
        {loading ? (
          <CollectionPreview shades={shades} compact={compact} />
        ) : grid.kind === 'empty' ? (
          <EmptyState
            view={fashion ? 'wardrobe' : shades ? 'library' : 'collection'}
            title={
              grid.filtered
                ? 'No matches'
                : fashion
                  ? 'Your wardrobe is empty'
                  : shades
                    ? 'Your first shade'
                    : 'Your first product'
            }
            action={
              grid.filtered ? (
                <button onClick={reset}>Clear filters</button>
              ) : (
                !readOnly && (
                  <button disabled={!!busy} onClick={addItem}>
                    {fashion ? 'Add a piece' : 'Add a product'}
                  </button>
                )
              )
            }
          >
            {grid.filtered
              ? 'Try a different search or clear your filters.'
              : shades
                ? 'Shades from your makeup products will appear here, grouped by colour.'
                : fashion
                  ? 'Start with a favourite piece to build outfits around.'
                  : 'Keep your beauty essentials together, from everyday makeup to favourite scents.'}
          </EmptyState>
        ) : (
          <Grid
            model={grid}
            activate={activateRow}
            compact={compact}
            selected={selecting ? ids : undefined}
          />
        )}
      </section>
    </div>
  )
}

function CollectionPreview({ shades, compact }: { shades: boolean; compact: boolean }) {
  const cards = Array.from({ length: compact ? 28 : 8 }, (_, i) => (
    <div className="collectionPreview" key={i} aria-hidden="true">
      <div className="art">
        <span className="photoSheen" />
      </div>
      {!compact && <div className="info" />}
    </div>
  ))
  return shades ? (
    <section className="shadeGroup">
      <div className="shadeTiles">{cards}</div>
    </section>
  ) : (
    cards
  )
}
