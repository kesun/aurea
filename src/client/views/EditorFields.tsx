import { type useFieldGuide } from './StyleFields'
import { changeFormat, propertyFor } from '../features/editorOptions'
import { browDefinition, browStyling, clearFormat, falseLashes, settingKind } from '../../domain/products'
import { accessoryGroups } from '../../domain/hairAccessories'
import { fashionTypes } from '../../domain/style'
import { alphabetical } from '../../domain/controls.ts'
import { useEditorDraft } from '../stores/editor'
import { readStock, validStock, stockLabel } from '../features/stock'
import { FinishGuide } from '../components/FinishGuide'
import { FinishIcon } from '../components/ProductCards'
import { finishEffects, specs } from '../../domain/controls.ts'
import type { ChangeEvent, Ref } from 'react'
type Props = { fashion: boolean; readOnly: boolean }
export function ProductDetails({
  fashion,
  readOnly,
  help,
  menu,
}: Props & { help: ReturnType<typeof useFieldGuide>['help']; menu: Ref<HTMLDetailsElement> }) {
  const draft = useEditorDraft()
  const { kind, format, detail, families: values } = draft
  const scent = kind === 'Fragrances'
  const property = propertyFor(kind, format)
  const forms = Object.hasOwn(fashionTypes, kind)
    ? alphabetical(fashionTypes[kind as keyof typeof fashionTypes])
    : (specs[kind as keyof typeof specs] ?? specs.Other).forms
  const options = (values: string[]) => values.map((v) => <option key={v}>{v}</option>)

  return (
    <div className={'row'} id={'detailsRow'}>
      <label>
        <span id={'formatName'}>
          {fashion ? 'Item type' : scent ? 'Concentration / type' : 'Product format'}
        </span>
        <select disabled={readOnly} id="format" value={format} onChange={(e) => changeFormat(e.target.value)}>
          <option value="">Not specified</option>
          {kind === 'Hair accessories' ? (
            <>
              {Object.entries(accessoryGroups).map(([group, types]) => (
                <optgroup key={group} label={group}>
                  {options(types)}
                </optgroup>
              ))}
              <option>Other</option>
            </>
          ) : kind === 'Eyebrow' ? (
            <>
              <optgroup label="Definition">{options(browDefinition)}</optgroup>
              <optgroup label="Styling">{options(browStyling)}</optgroup>
            </>
          ) : (
            options(forms)
          )}
        </select>
      </label>
      <div className="styleControl" id="detailField" hidden={fashion || scent}>
        <div>
          <label htmlFor="detail" id="detailName">
            {property.detail}
          </label>
          {kind === falseLashes && help('Lash style')}
        </div>
        <select
          disabled={readOnly}
          id="detail"
          value={detail}
          onChange={(e) => useEditorDraft.setState({ detail: e.target.value })}
        >
          <option value="">Not specified</option>
          {options(property.values)}
        </select>
      </div>
      {kind === falseLashes && (
        <label>
          Lash placement
          <select
            id="lashPlacement"
            disabled={readOnly}
            value={draft.lashPlacement}
            onChange={(e) =>
              useEditorDraft.setState({ lashPlacement: e.target.value === 'Lower' ? 'Lower' : 'Upper' })
            }
          >
            <option>Upper</option>
            <option>Lower</option>
          </select>
        </label>
      )}
      <div id="scentPicker" hidden={!scent}>
        <span id={'scentLabel'}>{'Scent families'}</span>
        <details
          id="scentMenu"
          ref={menu}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && e.currentTarget.open) {
              e.preventDefault()
              e.currentTarget.open = false
              e.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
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
                  disabled={readOnly}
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
  )
}
function field(
  key:
    | 'volume'
    | 'remaining'
    | 'topNotes'
    | 'heartNotes'
    | 'baseNotes'
    | 'backupCount'
    | 'refillCount'
    | 'clearTexture',
) {
  return {
    id: key,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      useEditorDraft.setState({ [key]: e.target.value }),
  }
}
export function BeautyFields({ fashion, readOnly }: Props) {
  const draft = useEditorDraft()
  const { kind, format } = draft
  const scent = kind === 'Fragrances'
  return (
    <>
      {' '}
      <fieldset id="scentFields" hidden={!scent} disabled={!scent}>
        <div className={'row'}>
          <label>
            {'Bottle size (ml)'}
            <input
              disabled={readOnly}
              value={draft.volume}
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
              disabled={readOnly}
              value={draft.remaining}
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
          <input
            disabled={readOnly}
            value={draft.topNotes}
            {...field('topNotes')}
            placeholder={'Bergamot, pear'}
          />
        </label>
        <label>
          {'Heart notes'}
          <input
            disabled={readOnly}
            value={draft.heartNotes}
            {...field('heartNotes')}
            placeholder={'Jasmine, rose'}
          />
        </label>
        <label>
          {'Base notes'}
          <input
            disabled={readOnly}
            value={draft.baseNotes}
            {...field('baseNotes')}
            placeholder={'Sandalwood, vanilla'}
          />
        </label>
      </fieldset>
      <label id="clearField" hidden={scent || fashion || kind === falseLashes}>
        <input
          type={'checkbox'}
          id="colourless"
          checked={draft.colourless}
          disabled={readOnly || clearFormat(kind, format)}
          onChange={(e) => {
            useEditorDraft.setState({ colourless: e.target.checked })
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
      <div id="clearOptions" hidden={!draft.colourless || kind === settingKind}>
        <label>
          {'Finish (optional)'}
          <select disabled={readOnly} value={draft.clearTexture} {...field('clearTexture')}>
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
    </>
  )
}
export function AvailabilityFields({ fashion, readOnly }: Props) {
  const draft = useEditorDraft()
  const counts = readStock(draft)
  const label = validStock(counts) && stockLabel(counts)
  return (
    <>
      {' '}
      <label id="pauseField">
        <input
          disabled={readOnly}
          type={'checkbox'}
          id={'setAside'}
          checked={fashion ? draft.wearState === 'Set aside' : draft.setAside}
          onChange={(e) =>
            useEditorDraft.setState(
              fashion
                ? { wearState: e.target.checked ? 'Set aside' : 'Available' }
                : { setAside: e.target.checked },
            )
          }
        />
        <span>{fashion ? 'Set aside' : 'Set aside · Exclude from Playground and look suggestions'}</span>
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
              disabled={readOnly}
              value={draft.backupCount}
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
              disabled={readOnly}
              value={draft.refillCount}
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
      <div id={'usedField'} hidden={fashion || !draft.existing || !!draft.inboxId}>
        <label>
          <input
            disabled={readOnly}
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
    </>
  )
}
