import { useSelection, useGallery, toggleGallery, gridClass } from '../stores/selection'
import { useConnection } from '../stores/connection'
import { useInventory } from '../api/library'
import { isFashion } from '../features/wardrobe'
import { activateRow } from '../features/collection'
import { BatchDialog } from './BatchDialog'
import { CollectionFilters } from './CollectionFilters'
import { useCardGlow } from '../components/Glow'
import { CollectionStats } from './OverviewDialog'
import { useNavigation } from '../stores/navigation'
import { Grid } from '../components/Results'
export function Collection() {
  const { fashion, hairView, beautyView } = useNavigation()
  const items = useInventory()?.items
  const { offline, preferredMode, busy } = useConnection()
  const { library, ids } = useSelection()
  const selecting = !!library
  const shades = !fashion && beautyView === 'library'
  const index = fashion ? 2 : Number(shades)
  const compact = useGallery((s) => s.views[index]) || selecting
  const canSelect =
    !offline &&
    !preferredMode &&
    !selecting &&
    !shades &&
    items?.some((p) => !p.archivedAt && isFashion(p) === fashion)
  return (
    <div id={'browse'} hidden={hairView || (!fashion && beautyView === 'playground')}>
      <span id={'count'} role={'status'} />
      <div className={'searchBar'}>
        <button id={'filterToggle'} type={'button'} aria-controls={'filterPanel'} aria-expanded={'true'}>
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
          <span id={'activeFilters'} />
          <svg width={'13'} height={'8'} aria-hidden={'true'}>
            <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
          </svg>
        </button>
        <button id={'clearFilters'} type={'button'} hidden>
          {'Clear all'}
        </button>
        <CollectionStats />
        <div id={'viewTools'}>
          <button
            id={'selectItems'}
            type={'button'}
            title={'Select products to edit'}
            aria-label={'Select products to edit'}
            hidden={!canSelect}
            disabled={busy}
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
            <svg width={'18'} height={'18'} viewBox={'0 0 18 18'} fill={'currentColor'} aria-hidden={'true'}>
              <path
                d={
                  'M0 0h5v5H0zM6.5 0h5v5h-5zM13 0h5v5h-5zM0 6.5h5v5H0zM6.5 6.5h5v5h-5zM13 6.5h5v5h-5zM0 13h5v5H0zM6.5 13h5v5h-5zM13 13h5v5h-5z'
                }
              />
            </svg>
          </button>
        </div>
      </div>
      <section className={'panel'} id={'filterPanel'}>
        <CollectionFilters />
      </section>
      <BatchDialog />
      <section className={gridClass(shades, compact)} id="grid" {...useCardGlow()}>
        <Grid activate={activateRow} compact={compact} selected={selecting ? ids : undefined} />
      </section>
    </div>
  )
}
