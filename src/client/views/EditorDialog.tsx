import { StyleFields } from './StyleFields'
import { changeKind, changeFormat, propertyFor, syncFormat } from '../features/editorOptions'
import { browDefinition, browStyling, clearFormat } from '../../domain/products'
import { fashionTypes } from '../../domain/style'
import { alphabetical } from '../features/controls'
import { useEditorDraft } from '../stores/editor'
import { saveProduct, removeProduct } from '../features/saveProduct'
import { readStock, validStock, stockLabel } from '../features/stock'
import { FinishGuide } from '../components/FinishGuide'
import { FinishIcon } from '../components/ProductCards'
import type { ChangeEvent } from 'react'
import { SeasonChoices, SetFields } from './SetViewDialog'
import { useNavigation } from '../stores/navigation'
import { categoryOptions, finishEffects, specs } from '../features/controls'
import { fashionKinds } from '../features/wardrobe'
import { useConnection } from '../stores/connection'
import { Dialog } from '../components/Dialog'
import { HistoryField } from '../components/HistoryField'
import { DialogHeader } from '../components/DialogHeader'
export function EditorDialog() {
  const draft = useEditorDraft()
  const readOnly = useConnection((s) => s.preferredMode || s.offline)
  const { kind, format, detail } = draft
  const property = propertyFor(kind, format)
  const forms = Object.hasOwn(fashionTypes, kind)
    ? alphabetical(fashionTypes[kind as keyof typeof fashionTypes])
    : (specs[kind as keyof typeof specs] ?? specs.Other).forms
  const options = (values: string[]) => values.map((v) => <option key={v}>{v}</option>)
  const counts = readStock(draft)
  const label = validStock(counts) && stockLabel(counts)
  const values = draft.families
  function field(
    key:
      | 'volume'
      | 'remaining'
      | 'topNotes'
      | 'heartNotes'
      | 'baseNotes'
      | 'backupCount'
      | 'refillCount'
      | 'itemSize'
      | 'material'
      | 'clearTexture',
  ) {
    return {
      value: draft[key],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        useEditorDraft.setState({ [key]: e.target.value }),
    }
  }
  const fashion = useNavigation((s) => s.fashion)
  return (
    <Dialog
      className={useConnection((s) => s.offline || s.preferredMode) ? 'locked' : undefined}
      id={'editor'}
    >
      <form
        id="product"
        onSubmit={(e) => {
          e.preventDefault()
          saveProduct((e.nativeEvent as SubmitEvent).submitter)
        }}
      >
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
              <select id="kind" value={kind} onChange={(e) => changeKind(e.target.value)}>
                {(fashion ? fashionKinds : categoryOptions).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <HistoryField id="place" label="Where it's stored" placeholder="Top drawer" />
          </div>
          <div className={'row'} id={'detailsRow'}>
            <label>
              <span id={'formatName'}>{'Product format'}</span>
              <select id="format" value={format} onChange={(e) => changeFormat(e.target.value)}>
                <option value="">Not specified</option>
                {kind === 'Eyebrow' ? (
                  <>
                    <optgroup label="Definition">{options(browDefinition)}</optgroup>
                    <optgroup label="Styling">{options(browStyling)}</optgroup>
                  </>
                ) : (
                  options(forms)
                )}
              </select>
            </label>
            <label id={'detailField'}>
              <span id={'detailName'}>{property.detail}</span>
              <select
                id="detail"
                value={detail}
                onChange={(e) => useEditorDraft.setState({ detail: e.target.value })}
              >
                <option value="">Not specified</option>
                {options(property.values)}
              </select>
            </label>
            <div id={'scentPicker'} hidden>
              <span id={'scentLabel'}>{'Scent families'}</span>
              <details id={'scentMenu'}>
                <summary aria-labelledby={'scentLabel scentSummary'}>
                  <span id="scentSummary" title={values.join(', ')}>
                    {values.length > 2
                      ? values[0] + ' +' + (values.length - 1)
                      : values.join(', ') || 'Not specified'}
                  </span>
                </summary>
                <div id="scentChoices">
                  {specs.Fragrances.values.map((v) => (
                    <label key={v}>
                      <input
                        type="checkbox"
                        value={v}
                        checked={values.includes(v)}
                        onChange={(e) =>
                          useEditorDraft.setState({
                            families: specs.Fragrances.values.filter((x) =>
                              x === v ? e.target.checked : values.includes(x),
                            ),
                          })
                        }
                      />
                      {v}
                    </label>
                  ))}
                </div>
              </details>
            </div>
          </div>
          <div className={'row'} id={'fashionFields'} hidden>
            <label>
              {'Size'}
              <input id={'itemSize'} {...field('itemSize')} placeholder={'S, EU 38, one size'} />
            </label>
            <label>
              {'Material'}
              <input id={'material'} {...field('material')} placeholder={'Silk, leather…'} />
            </label>
          </div>
          <section id={'wardrobeOptions'} hidden>
            <fieldset id={'wearSeasons'}>
              <legend>{'Seasons'}</legend>
              <SeasonChoices />
            </fieldset>
            <SetFields />
          </section>
          <StyleFields fashion={fashion} />
          <fieldset id={'scentFields'} hidden disabled>
            <div className={'row'}>
              <label>
                {'Bottle size (ml)'}
                <input
                  id={'volume'}
                  {...field('volume')}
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
                  {...field('remaining')}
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
              <input id={'topNotes'} {...field('topNotes')} placeholder={'Bergamot, pear'} />
            </label>
            <label>
              {'Heart notes'}
              <input id={'heartNotes'} {...field('heartNotes')} placeholder={'Jasmine, rose'} />
            </label>
            <label>
              {'Base notes'}
              <input id={'baseNotes'} {...field('baseNotes')} placeholder={'Sandalwood, vanilla'} />
            </label>
          </fieldset>
          <label id={'clearField'}>
            <input
              type={'checkbox'}
              id="colourless"
              checked={draft.colourless}
              disabled={readOnly || clearFormat(kind, format)}
              onChange={(e) => {
                useEditorDraft.setState({ colourless: e.target.checked })
                syncFormat()
              }}
            />
            <i id={'clearSample'} className={'clearChip'}>
              <svg viewBox={'0 0 32 32'} preserveAspectRatio={'none'} aria-hidden={'true'}>
                <use href={'#clearCrystal'} />
              </svg>
              <FinishIcon finish={draft.clearTexture} />
            </i>
            {'Clear / colourless'}
          </label>
          <div id={'clearOptions'} hidden>
            <label>
              {'Finish (optional)'}
              <select id={'clearTexture'} {...field('clearTexture')}>
                <option value="">Not specified</option>
                {Object.keys(finishEffects)
                  .sort()
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
            <FinishGuide id={'clearHelp'} />
          </div>
          <label id={'pauseField'} hidden={fashion}>
            <input
              type={'checkbox'}
              id={'setAside'}
              checked={draft.setAside}
              onChange={(e) => useEditorDraft.setState({ setAside: e.target.checked })}
            />
            {'Set aside · Exclude from Playground and Surprise me'}
          </label>
          <details id={'stock'} hidden={fashion}>
            <summary>
              {'Backups & refills'}
              <span id="stockSummary">{label ? ' · ' + label : ''}</span>
            </summary>
            <small>{'Count only extras. The main product and its shades are already included.'}</small>
            <div className={'row'}>
              <label>
                {'Full backups'}
                <input
                  id={'backupCount'}
                  {...field('backupCount')}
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
                  {...field('refillCount')}
                  type={'number'}
                  min={'0'}
                  step={'1'}
                  inputMode={'numeric'}
                  placeholder={'0'}
                />
              </label>
            </div>
          </details>
          <div id={'usedField'} hidden={fashion || !draft.existing}>
            <label>
              <input
                id={'usedUp'}
                checked={draft.usedUp}
                onChange={(e) => useEditorDraft.setState({ usedUp: e.target.checked })}
                type={'checkbox'}
              />
              {'Used up'}
            </label>
            <small id="usedHelp">
              {draft.archived
                ? 'In the archive. Untick and save to restore this product.'
                : 'Move to the archive on save. Photos and shades are kept, but excluded from your collection and looks.'}
            </small>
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
              <FinishGuide id={'finishHelp'} />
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
          <button type={'button'} id={'remove'} hidden={!draft.existing} onClick={removeProduct}>
            {fashion ? 'Delete item' : 'Delete product'}
          </button>
          <button className={'primary right'} id={'save'}>
            {fashion
              ? 'Save item'
              : draft.archived === draft.usedUp
                ? 'Save product'
                : draft.usedUp
                  ? 'Archive'
                  : 'Restore'}
          </button>
          <button type={'submit'} hidden id={'saveNext'} style={{ display: 'none' }} />
        </footer>
      </form>
    </Dialog>
  )
}
