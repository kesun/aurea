import { useEditorDraft } from '../stores/editor'
import { coverOf } from '../../shared/inventory.ts'
import { useRef, useLayoutEffect } from 'react'
import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
import { WardrobeArt } from '../components/ProductCards'
import { useInventory } from '../api/library'
import { useShades } from '../stores/shades'
import { useConnection } from '../stores/connection'
import { useWardrobeDraft, useSetView } from '../stores/wardrobe'
import { seasons, quarters } from '../features/collectionSelectors'
import { setsFor, startPiece, wardrobeShape } from '../features/wardrobe'
import { byName } from '../../domain/controls.ts'
import { gridPhoto } from '../features/catalog'
import { edit } from '../features/editor'
import { productTitle } from '../../domain/products'
import type { Product } from '../features/types'

function useSets() {
  return setsFor((useInventory()?.items ?? []).filter((p) => !p.archivedAt))
}

function Pieces({ pieces, onPick }: { pieces: Product[]; onPick?: (p: Product) => void }) {
  return pieces.map((p, i) => {
    const body = (
      <>
        <span className="piecePhoto">
          {coverOf(p) ? (
            <img loading="lazy" alt="" src={gridPhoto(coverOf(p))} />
          ) : (
            <WardrobeArt path={wardrobeShape(p.kind)} />
          )}
        </span>
        {[productTitle(p), p.colourLabel].filter(Boolean).join(' · ')}
      </>
    )
    return onPick ? (
      <button type="button" key={p.uid ?? i} data-piece={i} onClick={() => onPick(p)}>
        {body}
      </button>
    ) : (
      <figure key={p.uid ?? i}>{body}</figure>
    )
  })
}

export function SeasonChoices() {
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const selected = useWardrobeDraft((s) => s.seasons)
  return (
    <div id="seasonChoices">
      {seasons.map((v, i) => (
        <label key={v}>
          <input
            disabled={readOnly}
            type="checkbox"
            id={'wear' + i}
            checked={i === 0 ? selected.length === quarters.length : selected.includes(v)}
            onChange={(e) =>
              useWardrobeDraft.setState({
                seasons:
                  i === 0
                    ? e.target.checked
                      ? quarters
                      : []
                    : quarters.filter((q) => (q === v ? e.target.checked : selected.includes(q))),
              })
            }
          />
          {v}
        </label>
      ))}
    </div>
  )
}

export function SetFields() {
  const batch = useEditorDraft((s) => s.batch)
  const busy = useConnection((s) => s.busy)
  const uploading = useShades((s) => s.uploading)
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const sets = useSets()
  const { id, name, product, invalid } = useWardrobeDraft()
  const ref = useRef<HTMLInputElement>(null)
  const details = useRef<HTMLDetailsElement>(null)
  useLayoutEffect(() => {
    if (invalid && details.current) {
      details.current.open = true
      ref.current?.focus()
    }
  }, [invalid])
  const group = sets.get(id)
  return (
    <details id="setDetails" ref={details} open={!!id}>
      <summary>
        Part of a set<span id="setCaption">{id ? ' · ' + (group?.name || 'New set') : ''}</span>
      </summary>
      <label>
        Set
        <select
          disabled={readOnly}
          id="setChoice"
          value={id}
          onChange={(e) =>
            useWardrobeDraft.setState({ id: e.target.value, name: sets.get(e.target.value)?.name ?? '' })
          }
        >
          <option value="">Standalone item</option>
          <option value="new">＋ Create a set</option>
          {[...sets.values()]
            .sort((a, b) => byName(a.name, b.name))
            .map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
        </select>
      </label>
      <label id="setNameField" hidden={!id}>
        <span id="setNameLabel">{group ? 'Set name (renames all pieces)' : 'Set name'}</span>
        <input
          disabled={readOnly}
          id="setName"
          ref={ref}
          maxLength={80}
          placeholder="e.g. Rose Garden"
          value={name}
          onChange={(e) => useWardrobeDraft.setState({ name: e.target.value })}
        />
      </label>
      <div id="relatedPieces" className="pieces">
        <Pieces pieces={(group?.pieces ?? []).filter((p) => p !== product)} />
      </div>
      <button
        type="button"
        id="addPiece"
        disabled={readOnly || !!busy || uploading}
        aria-busy={busy === 'saveNext'}
        hidden={!id || !!batch}
        onClick={(e) => {
          const form = e.currentTarget.form!
          form.requestSubmit(form.querySelector<HTMLButtonElement>('#saveNext'))
        }}
      >
        {busy === 'saveNext' ? 'Saving…' : 'Save & add another piece'}
      </button>
    </details>
  )
}

export function SetViewDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useSetView((s) => s.id)
  const group = useSets().get(id)
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  useLayoutEffect(() => {
    if (id && ref.current) {
      ref.current.showModal()
      ref.current.scrollTop = 0
    }
  }, [id])
  return (
    <Dialog id="setView" ref={ref} aria-labelledby="setTitle" onClose={() => useSetView.setState({ id: '' })}>
      <DialogHeader id="setTitle" title={group?.name} />
      <div className="pieces" id="setPieces">
        <Pieces
          pieces={group?.pieces ?? []}
          onPick={(p) => {
            ref.current?.close()
            edit(p)
          }}
        />
      </div>
      <button
        type="button"
        id="joinSet"
        hidden={readOnly}
        onClick={() => {
          ref.current?.close()
          if (group) startPiece(group.pieces[0])
        }}
      >
        ＋ Add another piece
      </button>
    </Dialog>
  )
}
