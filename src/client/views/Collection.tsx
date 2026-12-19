import { useNavigation } from '../stores/navigation'
import { useAvailability, setAvailability } from '../stores/availability'
import { render } from '../features/collection'
import { Grid, CollectionStats } from '../components/Results'
export function Collection() {
  const { fashion, hairView, beautyView } = useNavigation()
  const availability = useAvailability((state) => state.value)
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
        <button
          type={'button'}
          id={'collectionStats'}
          aria-haspopup={'dialog'}
          aria-controls={'overview'}
          title={'Collection summary'}
        >
          <CollectionStats />
        </button>
        <div id={'viewTools'}>
          <button
            id={'selectItems'}
            type={'button'}
            title={'Select products to edit'}
            aria-label={'Select products to edit'}
            hidden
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
            aria-label={'Photo grid'}
            aria-controls={'grid'}
            aria-pressed={'false'}
            title={'Show photos only'}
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
        <div className={'row'}>
          <div className={'searchLine'}>
            <input type={'search'} id={'query'} placeholder={'Search products…'} aria-label={'Search'} />
            <button id={'reset'}>{'Reset'}</button>
            <label className={'sortLabel'}>
              {'Sort by '}
              <select id={'sortOrder'} />
            </label>
          </div>
          <select id={'brandFilter'} aria-label={'Brand'} />
          <select id={'setFilter'} aria-label={'Fashion set'} hidden />
          <select id={'seriesFilter'} aria-label={'Series'} />
          <select id={'category'} aria-label={'Category'} />
          <select id={'finish'} aria-label={'Finish'} />
          <select id={'seasonFilter'} aria-label={'Season'} hidden />
          <select id={'scentFilter'} aria-label={'Scent family'} hidden />
          <select id={'placeFilter'} aria-label={"Where it's stored"} />
          <select id={'aestheticFilter'} aria-label={'Aesthetic'} />
          <select id={'wearFilter'} aria-label={'Wardrobe availability'} hidden>
            <option value={''}>{'All availability'}</option>
            <option>{'Available'}</option>
            <option>{'In laundry'}</option>
            <option>{'Set aside'}</option>
          </select>
          <select
            id={'availabilityFilter'}
            hidden={fashion}
            aria-label={'Availability'}
            value={availability}
            onChange={(event) => {
              setAvailability(event.currentTarget.value)
              render()
            }}
          >
            <option value={'all'}>{'All availability'}</option>
            <option value={'available'}>{'Available'}</option>
            <option value={'aside'}>{'Set aside'}</option>
          </select>
        </div>
        <div id={'tones'} className={'row'} />
      </section>
      <div id={'batchBar'} hidden>
        <span id={'batchCount'} role={'status'} />
        <button id={'batchAll'}>{'Select all'}</button>
        <button id={'batchClear'}>{'Clear'}</button>
        <button id={'batchCancel'}>{'Cancel'}</button>
        <button id={'batchDelete'} type={'button'} disabled>
          {'Delete'}
        </button>
        <button className={'primary'} id={'batchEdit'}>
          {'Edit'}
        </button>
      </div>
      <section id="grid">
        <Grid />
      </section>
    </div>
  )
}
