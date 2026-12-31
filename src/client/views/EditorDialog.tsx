import { DescriptionImport } from './DescriptionImport'
import { PhotoBatch } from './PhotoBatch'
import { advanceBatch, startBatch, usePausedImports } from '../features/photoBatch'
import { RecentValues, ProductMatches } from './EntrySuggestions'
import { continueEntry, edit } from '../features/editor'
import { useShades } from '../stores/shades'
import { PhotoEditor } from './PhotoEditor'
import { StyleFields, useFieldGuide } from './StyleFields'
import { changeKind, changeFormat, propertyFor } from '../features/editorOptions'
import { browDefinition, browStyling, clearFormat, falseLashes, settingKind } from '../../domain/products'
import { accessoryGroups } from '../../domain/hairAccessories'
import { fashionTypes } from '../../domain/style'
import { alphabetical } from '../../domain/controls.ts'
import { useEditorDraft } from '../stores/editor'
import { saveProduct, removeProduct, closeEditor } from '../features/saveProduct'
import { readStock, validStock, stockLabel } from '../features/stock'
import { FinishGuide } from '../components/FinishGuide'
import { FinishIcon } from '../components/ProductCards'
import { useRef, useLayoutEffect, type ChangeEvent } from 'react'
import { SeasonChoices, SetFields } from './SetViewDialog'
import { useNavigation } from '../stores/navigation'
import { categoryOptions, finishEffects, specs } from '../../domain/controls.ts'
import { fashionKinds } from '../features/wardrobe'
import { useConnection } from '../stores/connection'
import { Dialog } from '../components/Dialog'
import { HistoryField } from '../components/HistoryField'
import { DialogHeader } from '../components/DialogHeader'
export function EditorDialog() {
  const shadeVersion = useShades((s) => s.version)
  const open = useEditorDraft((s) => s.open)
  return open ? <EditorForm key={shadeVersion} /> : null
}
function EditorForm() {
  const dialog = useRef<HTMLDialogElement>(null)
  const menu = useRef<HTMLDetailsElement>(null)
  const busy = useConnection((s) => s.busy)
  const uploading = useShades((s) => s.uploading)
  useLayoutEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])

  const draft = useEditorDraft()
  const readOnly = useConnection((s) => s.preferredMode || s.offline)
  const { kind, format, detail, batch } = draft
  const scent = kind === 'Fragrances'
  const fashion = useNavigation((s) => s.world === 'fashion')
  const { help, dialog: fieldGuide } = useFieldGuide(fashion)
  const saving = busy === 'save'
  const [saveLabel, pendingLabel] =
    draft.archived === draft.usedUp
      ? [fashion ? 'Save item' : 'Save product', 'Saving…']
      : draft.usedUp
        ? ['Archive', 'Archiving…']
        : ['Restore', 'Restoring…']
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
      | 'clearTexture',
  ) {
    return {
      value: draft[key],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        useEditorDraft.setState({ [key]: e.target.value }),
    }
  }
  return (
    <Dialog
      ref={dialog}
      onClose={closeEditor}
      onCancel={(e) => {
        if (busy) e.preventDefault()
      }}
      className={readOnly ? 'locked' : undefined}
      id={'editor'}
    >
      <form
        id="product"
        inert={!!busy}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            if (!busy && !uploading && !readOnly && !e.repeat)
              e.currentTarget.requestSubmit(e.currentTarget.querySelector<HTMLButtonElement>('#save')!)
          }
        }}
        onPaste={(e) => {
          const files = Array.from(e.clipboardData.files).filter((file) => file.type.startsWith('image/'))
          if (
            files.length &&
            !draft.existing &&
            !batch &&
            !draft.cover &&
            !uploading &&
            !busy &&
            !readOnly &&
            !useShades.getState().tiers.length &&
            !useShades.getState().rows.length &&
            !usePausedImports.getState()[fashion ? 'fashion' : 'beauty']
          ) {
            e.preventDefault()
            startBatch(files)
          }
        }}
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy && !uploading) saveProduct((e.nativeEvent as SubmitEvent).submitter)
        }}
      >
        <DialogHeader
          id="heading"
          title={
            readOnly
              ? 'View only'
              : draft.inboxId
                ? 'Inbox draft'
                : draft.archived
                  ? 'Archived product'
                  : (draft.existing ? 'Edit ' : 'New ') + (fashion ? 'fashion item' : 'product')
          }
        >
          {draft.continued && !batch && !readOnly && (
            <button
              type="button"
              disabled={!!busy || uploading}
              onClick={() => {
                if (confirm('Clear all fields and photos in this new draft?')) edit()
              }}
            >
              Reset all
            </button>
          )}
          {draft.existing && !draft.inboxId && !readOnly && (
            <button
              type="button"
              disabled={!!busy || uploading}
              title="Create a new item without photos or colours"
              onClick={() => continueEntry()}
            >
              Duplicate
            </button>
          )}
        </DialogHeader>
        <div
          id="editorBody"
          onClick={(e) => {
            if (menu.current && !(e.target as Element).closest('#scentPicker')) menu.current.open = false
          }}
        >
          {!draft.existing && !readOnly && <PhotoBatch fashion={fashion} />}
          {!readOnly && draft.current < 0 && (
            <div className="draftAction">
              <button
                type="button"
                disabled={!!busy || uploading}
                onClick={(e) => {
                  const form = e.currentTarget.form!
                  form.requestSubmit(form.querySelector<HTMLButtonElement>('#saveDraft'))
                }}
              >
                {draft.inboxId ? 'Update draft' : batch ? 'Inbox & next' : 'Save to inbox'}
              </button>
              <small>Finish later on any connected device.</small>
            </div>
          )}
          {draft.capture && (
            <details className="entryDetails captureReport">
              <summary>
                iPhone label · {draft.capture.uncertain ? 'Check identification' : 'Review source'}
                {draft.capture.grams ? ' · ' + draft.capture.grams + ' g' : ''}
                {draft.capture.ml ? ' · ' + draft.capture.ml + ' ml' : ''}
              </summary>
              <pre>{draft.capture.report}</pre>
            </details>
          )}
          {!readOnly && <DescriptionImport fashion={fashion} />}
          <div className={'row'}>
            <HistoryField id="brand" label="Brand" />
            <HistoryField id="series" label="Series" wrapperId="seriesField" hidden={fashion} />
          </div>
          {!draft.existing && !readOnly && <RecentValues field="brand" />}
          <div className={'row'}>
            <HistoryField
              id="name"
              label={fashion ? 'Item name (optional)' : 'Product name (optional)'}
              labelId="itemNameLabel"
              placeholder="Defaults to category"
            />
            <HistoryField
              id="colourLabel"
              label={draft.existing ? 'Colour name or code (optional)' : 'Colour or code (optional)'}
              wrapperId="colourField"
              hidden={scent || (kind === 'Eyebrow' && format === 'Clear gel')}
              placeholder={fashion ? 'e.g. Dusty rose' : 'e.g. 012 Rosewood'}
            />
          </div>
          {(!draft.existing || draft.inboxId) && !readOnly && (
            <ProductMatches fashion={fashion} uploading={uploading} />
          )}
          <div className={'row'}>
            <HistoryField id="place" label="Where it's stored" placeholder="Top drawer" />
            <label>
              {'Category'}
              <select disabled={readOnly} id="kind" value={kind} onChange={(e) => changeKind(e.target.value)}>
                {(fashion ? fashionKinds : categoryOptions).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          {!draft.existing && !readOnly && <RecentValues field="place" />}
          <div className={'row'} id={'detailsRow'}>
            <label>
              <span id={'formatName'}>
                {fashion ? 'Item type' : scent ? 'Concentration / type' : 'Product format'}
              </span>
              <select
                disabled={readOnly}
                id="format"
                value={format}
                onChange={(e) => changeFormat(e.target.value)}
              >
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
          <div className={'row'} id="fashionFields" hidden={!fashion}>
            <HistoryField
              id="itemSize"
              label="Size"
              placeholder={kind === 'Hair accessories' ? 'Mini, oversized, jumbo' : 'S, EU 38, one size'}
            />
            <HistoryField id="material" label="Material" placeholder="Add with Enter or comma" />
          </div>
          <section id="wardrobeOptions" hidden={!fashion}>
            <fieldset id={'wearSeasons'}>
              <legend>{'Seasons'}</legend>
              <SeasonChoices />
            </fieldset>
            <SetFields />
          </section>
          <StyleFields fashion={fashion} help={help} />
          {fieldGuide}
          <fieldset id="scentFields" hidden={!scent} disabled={!scent}>
            <div className={'row'}>
              <label>
                {'Bottle size (ml)'}
                <input
                  disabled={readOnly}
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
                  disabled={readOnly}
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
              <input
                disabled={readOnly}
                id={'topNotes'}
                {...field('topNotes')}
                placeholder={'Bergamot, pear'}
              />
            </label>
            <label>
              {'Heart notes'}
              <input
                disabled={readOnly}
                id={'heartNotes'}
                {...field('heartNotes')}
                placeholder={'Jasmine, rose'}
              />
            </label>
            <label>
              {'Base notes'}
              <input
                disabled={readOnly}
                id={'baseNotes'}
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
              <select disabled={readOnly} id={'clearTexture'} {...field('clearTexture')}>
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
          {!draft.existing && <PhotoEditor fashion={fashion} readOnly={readOnly} />}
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
                  disabled={readOnly}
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
          {draft.existing && <PhotoEditor fashion={fashion} readOnly={readOnly} />}
        </div>
        <footer className={'row'}>
          <button
            type={'button'}
            id={'remove'}
            disabled={!!busy || uploading}
            aria-busy={busy === 'remove'}
            hidden={!draft.existing}
            onClick={removeProduct}
          >
            {busy === 'remove'
              ? 'Deleting…'
              : draft.inboxId
                ? 'Delete draft'
                : fashion
                  ? 'Delete item'
                  : 'Delete product'}
          </button>
          {batch && (
            <button
              type="button"
              disabled={!!busy || uploading}
              onClick={() => {
                if (confirm('Skip this item and its grouped photos without saving?')) advanceBatch()
              }}
            >
              Skip
            </button>
          )}
          <button
            title="Ctrl / ⌘ + Enter"
            className={'primary right'}
            id={'save'}
            disabled={!!busy || uploading || (!!batch && batch.index === batch.end)}
            aria-busy={saving}
          >
            {saving
              ? pendingLabel
              : batch
                ? batch.end === batch.files.length
                  ? 'Save & finish'
                  : 'Save & next'
                : draft.inboxId
                  ? 'Finish item'
                  : saveLabel}
          </button>
          {!draft.existing && !batch && (
            <>
              <button id="another" disabled={!!busy || uploading}>
                Save &amp; add another
              </button>
              <button id="variant" disabled={!!busy || uploading}>
                Save &amp; add variant
              </button>
            </>
          )}
          <button type="submit" hidden id="saveDraft" />
          <button type={'submit'} hidden id={'saveNext'} style={{ display: 'none' }} />
        </footer>
      </form>
    </Dialog>
  )
}
