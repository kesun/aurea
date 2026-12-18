import { CloseButton } from '../components/CloseButton'
export function EditorDialog() {
  return (
    <dialog id={'editor'}>
      <form id={'product'}>
        <div className={'row editorHeader'}>
          <h2 id={'heading'} />
          <CloseButton />
        </div>
        <div id={'editorBody'}>
          <div className={'row'}>
            <div className={'historyField'}>
              <label htmlFor={'brand'}>{'Brand'}</label>
              <div className={'historyBox'}>
                <input
                  id={'brand'}
                  autoComplete={'off'}
                  role={'combobox'}
                  aria-expanded={'false'}
                  aria-autocomplete={'list'}
                  aria-controls={'brandList'}
                />
                <button
                  type={'button'}
                  tabIndex={-1}
                  aria-label={'Show saved Brand'}
                  aria-controls={'brandList'}
                >
                  <svg width={'13'} height={'8'} aria-hidden={'true'}>
                    <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
                  </svg>
                </button>
                <div id={'brandList'} role={'listbox'} aria-label={'Saved Brand'} hidden />
              </div>
            </div>
            <div className={'historyField'} id={'seriesField'}>
              <label htmlFor={'series'}>{'Series'}</label>
              <div className={'historyBox'}>
                <input
                  id={'series'}
                  autoComplete={'off'}
                  role={'combobox'}
                  aria-expanded={'false'}
                  aria-autocomplete={'list'}
                  aria-controls={'seriesList'}
                />
                <button
                  type={'button'}
                  tabIndex={-1}
                  aria-label={'Show saved Series'}
                  aria-controls={'seriesList'}
                >
                  <svg width={'13'} height={'8'} aria-hidden={'true'}>
                    <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
                  </svg>
                </button>
                <div id={'seriesList'} role={'listbox'} aria-label={'Saved Series'} hidden />
              </div>
            </div>
          </div>
          <div className={'row'}>
            <div className={'historyField'}>
              <label id={'itemNameLabel'} htmlFor={'name'}>
                {'Product name (optional)'}
              </label>
              <div className={'historyBox'}>
                <input
                  id={'name'}
                  placeholder={'Defaults to category'}
                  autoComplete={'off'}
                  role={'combobox'}
                  aria-expanded={'false'}
                  aria-autocomplete={'list'}
                  aria-controls={'nameList'}
                />
                <button
                  type={'button'}
                  tabIndex={-1}
                  aria-label={'Show saved Product name'}
                  aria-controls={'nameList'}
                >
                  <svg width={'13'} height={'8'} aria-hidden={'true'}>
                    <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
                  </svg>
                </button>
                <div id={'nameList'} role={'listbox'} aria-label={'Saved Product name'} hidden />
              </div>
            </div>
          </div>
          <div className={'historyField'} id={'colourField'}>
            <label htmlFor={'colourLabel'}>{'Colour name or code (optional)'}</label>
            <div className={'historyBox'}>
              <input
                id={'colourLabel'}
                placeholder={'e.g. 012 Rosewood'}
                autoComplete={'off'}
                role={'combobox'}
                aria-expanded={'false'}
                aria-autocomplete={'list'}
                aria-controls={'colourLabelList'}
              />
              <button
                type={'button'}
                tabIndex={-1}
                aria-label={'Show saved Colour name or code (optional)'}
                aria-controls={'colourLabelList'}
              >
                <svg width={'13'} height={'8'} aria-hidden={'true'}>
                  <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
                </svg>
              </button>
              <div
                id={'colourLabelList'}
                role={'listbox'}
                aria-label={'Saved Colour name or code (optional)'}
                hidden
              />
            </div>
          </div>
          <div className={'row'}>
            <label>
              {'Category'}
              <select id={'kind'} />
            </label>
            <div className={'historyField'}>
              <label htmlFor={'place'}>{"Where it's stored"}</label>
              <div className={'historyBox'}>
                <input
                  id={'place'}
                  placeholder={'Top drawer'}
                  autoComplete={'off'}
                  role={'combobox'}
                  aria-expanded={'false'}
                  aria-autocomplete={'list'}
                  aria-controls={'placeList'}
                />
                <button
                  type={'button'}
                  tabIndex={-1}
                  aria-label={"Show saved Where it's stored"}
                  aria-controls={'placeList'}
                >
                  <svg width={'13'} height={'8'} aria-hidden={'true'}>
                    <path d={'M1 1L6.5 6.5L12 1'} fill={'none'} stroke={'currentColor'} strokeWidth={'1.5'} />
                  </svg>
                </button>
                <div id={'placeList'} role={'listbox'} aria-label={"Saved Where it's stored"} hidden />
              </div>
            </div>
          </div>
          <div className={'row'} id={'detailsRow'}>
            <label>
              <span id={'formatName'}>{'Product format'}</span>
              <select id={'format'} />
            </label>
            <label id={'detailField'}>
              <span id={'detailName'}>{'Colour payoff'}</span>
              <select id={'detail'} />
            </label>
            <div id={'scentPicker'} hidden>
              <span id={'scentLabel'}>{'Scent families'}</span>
              <details id={'scentMenu'}>
                <summary aria-labelledby={'scentLabel scentSummary'}>
                  <span id={'scentSummary'}>{'Not specified'}</span>
                </summary>
                <div id={'scentChoices'} />
              </details>
            </div>
          </div>
          <div className={'row'} id={'fashionFields'} hidden>
            <label>
              {'Size'}
              <input id={'itemSize'} placeholder={'S, EU 38, one size'} />
            </label>
            <label>
              {'Material'}
              <input id={'material'} placeholder={'Silk, leather…'} />
            </label>
          </div>
          <section id={'wardrobeOptions'} hidden>
            <fieldset id={'wearSeasons'}>
              <legend>{'Seasons'}</legend>
              <div id={'seasonChoices'} />
            </fieldset>
            <details id={'setDetails'}>
              <summary>
                {'Part of a set'}
                <span id={'setCaption'} />
              </summary>
              <label>
                {'Set'}
                <select id={'setChoice'} />
              </label>
              <label id={'setNameField'} hidden>
                <span id={'setNameLabel'}>{'Set name'}</span>
                <input id={'setName'} maxLength={80} placeholder={'e.g. Rose Garden'} />
              </label>
              <div id={'relatedPieces'} className={'pieces'} />
              <button type={'button'} id={'addPiece'} hidden>
                {'Save & add another piece'}
              </button>
            </details>
          </section>
          <details id={'styleEditor'} className={'styleBox'}>
            <summary>
              {'Style & details '}
              <small id={'tagCount'} />
            </summary>
            <details id={'tagPicker'}>
              <summary>
                {'Aesthetics '}
                <small>{'Choose any that fit'}</small>
              </summary>
              <div id={'styleTags'} className={'styleTags'} />
            </details>
            <div id={'styleCommon'} className={'styleFields'} />
            <div id={'garmentDetails'} hidden>
              <label>
                {'Colour palette '}
                <small>{'First colour is primary. Tap a swatch to edit.'}</small>
              </label>
              <div className={'row'} id={'colourPicks'} />
              <div id={'wearFields'} className={'styleFields'} />
              <div id={'cutFields'} className={'styleFields'} />
            </div>
          </details>
          <fieldset id={'scentFields'} hidden disabled>
            <div className={'row'}>
              <label>
                {'Bottle size (ml)'}
                <input
                  id={'volume'}
                  type={'number'}
                  inputMode={'decimal'}
                  min={'0.01'}
                  step={'any'}
                  placeholder={'50'}
                />
              </label>
              <label>
                {'Remaining (%)'}
                <input
                  id={'remaining'}
                  type={'number'}
                  inputMode={'numeric'}
                  min={'0'}
                  max={'100'}
                  placeholder={'75'}
                />
              </label>
            </div>
            <label>
              {'Top notes'}
              <input id={'topNotes'} placeholder={'Bergamot, pear'} />
            </label>
            <label>
              {'Heart notes'}
              <input id={'heartNotes'} placeholder={'Jasmine, rose'} />
            </label>
            <label>
              {'Base notes'}
              <input id={'baseNotes'} placeholder={'Sandalwood, vanilla'} />
            </label>
          </fieldset>
          <label id={'clearField'}>
            <input type={'checkbox'} id={'colourless'} />
            <i id={'clearSample'} className={'clearChip'}>
              <svg viewBox={'0 0 32 32'} preserveAspectRatio={'none'} aria-hidden={'true'}>
                <use href={'#clearCrystal'} />
              </svg>
            </i>
            {'Clear / colourless'}
          </label>
          <div id={'clearOptions'} hidden>
            <label>
              {'Finish (optional)'}
              <select id={'clearTexture'} />
            </label>
            <details className={'finishHelp'} id={'clearHelp'} />
          </div>
          <label id={'pauseField'}>
            <input type={'checkbox'} id={'setAside'} />
            {'Set aside · Exclude from Playground and Surprise me'}
          </label>
          <details id={'stock'}>
            <summary>
              {'Backups & refills'}
              <span id={'stockSummary'} />
            </summary>
            <small>{'Count only extras. The main product and its shades are already included.'}</small>
            <div className={'row'}>
              <label>
                {'Full backups'}
                <input
                  id={'backupCount'}
                  type={'number'}
                  min={'0'}
                  step={'1'}
                  inputMode={'numeric'}
                  placeholder={'0'}
                />
              </label>
              <label>
                {'Refills'}
                <input
                  id={'refillCount'}
                  type={'number'}
                  min={'0'}
                  step={'1'}
                  inputMode={'numeric'}
                  placeholder={'0'}
                />
              </label>
            </div>
          </details>
          <div id={'usedField'} hidden>
            <label>
              <input id={'usedUp'} type={'checkbox'} />
              {'Used up'}
            </label>
            <small id={'usedHelp'} />
          </div>
          <div id={'productPhotos'}>
            <small id={'categoryHelp'} />
            <div className={'row'}>
              <label className={'file'} id={'caseAdd'}>
                <span id={'coverText'}>{'+ Exterior photo'}</span>
                <input hidden type={'file'} accept={'image/*'} capture={'environment'} id={'outside'} />
              </label>
              <label className={'file'} id={'insideAdd'}>
                <span id={'interiorText'}>{'+ Interior photo'}</span>
                <input hidden type={'file'} accept={'image/*'} capture={'environment'} id={'inside'} />
              </label>
            </div>
            <div id={'preview'} />
          </div>
          <div id={'makeupTools'}>
            <div id={'tiers'} aria-label={'Product photos'} />
            <section id={'wb'} hidden>
              <div className={'row'}>
                <button type={'button'} id={'lumina'}>
                  {'Find Lumina card'}
                </button>
                <button type={'button'} id={'wbStart'}>
                  {'Manual balance'}
                </button>
                <button type={'button'} id={'wbClear'} hidden>
                  {'Reset balance'}
                </button>
                <button type={'button'} id={'compare'} hidden>
                  {'Show original'}
                </button>
                <button type={'button'} className={'primary'} id={'wbApply'} hidden>
                  {'Apply balance'}
                </button>
                <button type={'button'} id={'wbCancel'} hidden>
                  {'Cancel'}
                </button>
              </div>
              <p id={'wbInfo'} role={'status'} />
            </section>
            <div id={'photoTools'} hidden>
              <div className={'row'}>
                <button type={'button'} className={'primary'} id={'autoPans'}>
                  {'Auto-detect pans'}
                </button>
                <button type={'button'} id={'gridPans'}>
                  {'Grid'}
                </button>
                <button type={'button'} id={'sampleAgain'}>
                  {'Resample'}
                </button>
                <button type={'button'} id={'newPan'}>
                  {'Add from photo'}
                </button>
              </div>
            </div>
            <p id={'tip'} role={'status'} />
            <canvas hidden id={'photo'} />
            <div className={'matches'} id={'panMatches'} />
            <section hidden id={'picker'}>
              <div className={'row'}>
                <b id={'pickName'} />
                <select className={'right'} id={'area'} aria-label={'Sampling radius'} defaultValue="0.038">
                  <option value={'0.015'}>{'Small area'}</option>
                  <option value={'0.038'}>{'Medium area'}</option>
                  <option value={'0.075'}>{'Wide area'}</option>
                </select>
              </div>
              <div className={'row'}>
                <button type={'button'} id={'balanced'}>
                  <i />
                  {'Balanced'}
                </button>
                <button type={'button'} id={'direct'}>
                  <i />
                  {'At tap'}
                </button>
              </div>
              <small id={'quality'} role={'status'} />
            </section>
            <div id={'shadeEdits'}>
              <details className={'finishHelp'} id={'finishHelp'} />
              <details id={'bulkFinish'} hidden>
                <summary>{'Bulk apply finish'}</summary>
                <div className={'row'}>
                  <label>
                    {'Apply to'}
                    <select id={'bulkScope'}>
                      <option value={'all'}>{'All shades'}</option>
                      <option value={'selected'}>{'Selected shades'}</option>
                      <option id={'tierScope'} value={'tier'}>
                        {'Current photo'}
                      </option>
                      <option value={'unknown'}>{'Unknown only'}</option>
                    </select>
                  </label>
                  <label>
                    {'Finish'}
                    <select id={'bulkType'} />
                  </label>
                  <button type={'button'} className={'primary'} id={'bulkApply'}>
                    {'Apply'}
                  </button>
                </div>
                <small role={'status'} id={'bulkNote'} />
              </details>
              <div id={'entries'} />
              <button type={'button'} id={'more'}>
                {'＋ Add shade'}
              </button>
            </div>
          </div>
        </div>
        <footer className={'row'}>
          <button type={'button'} id={'remove'}>
            {'Delete product'}
          </button>
          <button className={'primary right'} id={'save'}>
            {'Save product'}
          </button>
          <button type={'submit'} hidden id={'saveNext'} style={{ display: 'none' }} />
        </footer>
      </form>
    </dialog>
  )
}
