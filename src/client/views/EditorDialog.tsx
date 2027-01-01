import { ProductLookup } from './ProductLookup'
import { AvailabilityFields, BeautyFields, ProductDetails } from './EditorFields'
import { DescriptionImport } from './DescriptionImport'
import { PhotoBatch } from './PhotoBatch'
import { advanceBatch, startBatch, usePausedImports } from '../features/photoBatch'
import { RecentValues, ProductMatches } from './EntrySuggestions'
import { continueEntry, edit } from '../features/editor'
import { useShades } from '../stores/shades'
import { PhotoEditor } from './PhotoEditor'
import { StyleFields, useFieldGuide } from './StyleFields'
import { changeKind } from '../features/editorOptions'
import { useEditorDraft } from '../stores/editor'
import { type SaveAction, saveProduct, removeProduct, closeEditor } from '../features/saveProduct'
import { useRef, useLayoutEffect } from 'react'
import { SeasonChoices, SetFields } from './SetViewDialog'
import { useNavigation } from '../stores/navigation'
import { categoryOptions } from '../../domain/controls.ts'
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
  const form = useRef<HTMLFormElement>(null)
  function submit(action: SaveAction) {
    if (!busy && !uploading && !readOnly && form.current?.reportValidity()) saveProduct(action)
  }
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
  const { kind, format, batch } = draft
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
        ref={form}
        id="product"
        inert={!!busy}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) submit('save')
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
          submit('save')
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
              <button type="button" disabled={!!busy || uploading} onClick={() => submit('draft')}>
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
          {fashion && draft.capture && !readOnly && (
            <ProductLookup
              key={draft.capture.digest}
              digest={draft.capture.digest}
              report={draft.capture.report}
            />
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
          <ProductDetails fashion={fashion} readOnly={readOnly} help={help} menu={menu} />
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
            <SetFields onNext={() => submit('piece')} />
          </section>
          <StyleFields fashion={fashion} help={help} />
          {fieldGuide}
          <BeautyFields fashion={fashion} readOnly={readOnly} />
          {!draft.existing && <PhotoEditor fashion={fashion} readOnly={readOnly} />}
          <AvailabilityFields fashion={fashion} readOnly={readOnly} />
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
            disabled={!!busy || uploading || (!!batch && !batch.grouped)}
            aria-busy={saving}
          >
            {saving
              ? pendingLabel
              : batch
                ? batch.grouped === batch.files.length
                  ? 'Save & finish'
                  : 'Save & next'
                : draft.inboxId
                  ? 'Finish item'
                  : saveLabel}
          </button>
          {!draft.existing && !batch && (
            <>
              <button
                type="button"
                onClick={() => submit('another')}
                id="another"
                disabled={!!busy || uploading}
              >
                Save &amp; add another
              </button>
              <button
                type="button"
                onClick={() => submit('variant')}
                id="variant"
                disabled={!!busy || uploading}
              >
                Save &amp; add variant
              </button>
            </>
          )}
        </footer>
      </form>
    </Dialog>
  )
}
