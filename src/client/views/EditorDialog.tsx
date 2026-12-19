import { useConnection } from '../stores/connection'
import { Dialog } from '../components/Dialog'
import { HistoryField } from '../components/HistoryField'
import { DialogHeader } from '../components/DialogHeader'
export function EditorDialog() {
  return (
    <Dialog
      className={useConnection((s) => s.offline || s.preferredMode) ? 'locked' : undefined}
      id={'editor'}
    >
      <form id={'product'}>
        <DialogHeader id="heading" />
        <div id={'editorBody'}>
          <div className={'row'}>
            <HistoryField id="brand" label="Brand" />
            <HistoryField id="series" label="Series" wrapperId="seriesField" />
          </div>
          <div className={'row'}>
            <HistoryField
              id="name"
              label="Product name (optional)"
              labelId="itemNameLabel"
              placeholder="Defaults to category"
            />
          </div>
          <HistoryField
            id="colourLabel"
            label="Colour name or code (optional)"
            wrapperId="colourField"
            placeholder="e.g. 012 Rosewood"
          />
          <div className={'row'}>
            <label>
              {'Category'}
              <select id={'kind'} />
            </label>
            <HistoryField id="place" label="Where it's stored" placeholder="Top drawer" />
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
    </Dialog>
  )
}
