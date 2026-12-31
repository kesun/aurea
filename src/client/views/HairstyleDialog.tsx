import { portraitSheet, portraitsPerSheet } from '../../shared/portraits.ts'
import { coverOf } from '../../shared/inventory.ts'
import { useLayoutEffect, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
import { Location } from '../components/Results'
import { useInventory } from '../api/library'
import { hairFlags } from '../../domain/style'
import { matchKit, finishOptions, toolLabels } from '../../engines/hair'
import { gridPhoto } from '../features/catalog'
import { useConnection } from '../stores/connection'
import { writeShared } from '../features/sync'
import type { Hair } from '../features/types'

export function Portrait({ h }: { h: Pick<Hair, 'id'> }) {
  const i = h.id - 1
  return (
    <span
      aria-hidden="true"
      className="hairPortrait"
      style={{
        backgroundImage: 'url(' + portraitSheet(h.id) + ')',
        backgroundPosition: (i % 3) * 50 + '% ' + Math.floor((i % portraitsPerSheet) / 3) * 50 + '%',
      }}
    />
  )
}

function AccessoryGrid({ matches }: { matches: ReturnType<typeof matchKit>['matched'] }) {
  const [selected, setSelected] = useState<string>()
  const active = matches.find((m) => m.p.uid === selected)
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (selected) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  if (!matches.length) return null
  const p = active?.p
  return (
    <>
      <div className="hairMatches">
        {matches.map(({ p }) => {
          const photo = coverOf(p)
          const title = [p.brand, p.name, p.format, p.attributes?.Decoration, p.colourLabel]
            .filter(Boolean)
            .join(' · ')
          return (
            <button
              key={p.uid}
              type="button"
              aria-label={title}
              title={title}
              aria-expanded={selected === p.uid}
              onClick={() => setSelected(selected === p.uid ? undefined : p.uid)}
            >
              {photo ? (
                <img alt="" loading="lazy" src={gridPhoto(photo)} />
              ) : (
                <span>{p.name || p.format}</span>
              )}
            </button>
          )
        })}
      </div>
      {active && p && (
        <div className="hairMatchDetails" ref={panel} aria-live="polite">
          {coverOf(p) && <img alt="" src={gridPhoto(coverOf(p))} />}
          <div>
            <b>{[p.brand, p.name || p.format].filter(Boolean).join(' · ')}</b>
            <Location place={p.place?.trim() || 'No location'} />
            <span>
              {[
                p.name && p.format,
                p.attributes?.Decoration,
                p.colourLabel,
                p.collection === 'fashion' && p.size,
                p.collection === 'fashion' && p.material,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <small>
              {active.optional ? 'Optional accent' : 'Essential'} · {active.count} needed · {p.quantity ?? 1}{' '}
              owned
            </small>
            <button type="button" onClick={() => setSelected(undefined)}>
              Hide details
            </button>
          </div>
        </div>
      )}
    </>
  )
}
function Details({ h, focus, close }: { h: Hair; focus: string; close: () => void }) {
  const inventory = useInventory()
  const offline = useConnection((s) => s.offline)
  const preferredMode = useConnection((s) => s.preferredMode)
  const busy = useConnection((s) => s.busy)
  const readOnly = offline || preferredMode
  const [flags, setFlags] = useState<string[]>(() => inventory?.hairPrefs?.[h.id] ?? [])
  const { matched, missing, alternatives } = matchKit(h, inventory?.items ?? [], [focus])
  function save() {
    if (!inventory || busy || readOnly) return
    void writeShared('saveHair', inventory.items, {
      afterSave: close,
      keepFilters: true,
      hairPrefs: {
        ...inventory.hairPrefs,
        [h.id]: hairFlags.filter((v) => flags.includes(v)),
      },
    })
  }
  return (
    <div id="hairBody">
      <div id="hairContents">
        <Portrait h={h} />
        <b>
          {h.level} · {h.time} min
        </b>
        <p>
          {h.shape} · {h.formality}
          <br />
          {h.tags.join(' · ')}
        </p>
        <p>
          {h.length} length · {h.frame} framing
          <br />
          Ears · {h.ears}
          <br />
          Neck · {h.neck}
        </p>
        <p>{h.how}</p>
        {h.variation && (
          <details>
            <summary>{h.variation.name}</summary>
            <Portrait h={{ id: h.variation.portrait }} />
            <p>{h.variation.how}</p>
          </details>
        )}
        <p>
          <b>With glasses</b>{' '}
          {h.needs.includes('band')
            ? 'Set the band behind the arms of your glasses to avoid pressure above your ears.'
            : 'Put your glasses on first. Leave a little slack at the temples so you can slide the frames off freely.'}
        </p>
        <h3>Tools</h3>
        <p>{toolLabels(h).join(' · ')}</p>
        <p>{missing.length ? 'Still needed · ' + missing.join(', ') : 'You have the essentials.'}</p>
        <AccessoryGrid matches={matched.filter((m) => !m.optional)} />
        {h.finish && (
          <>
            <h3>Optional finishes</h3>
            <p>
              {h.finish.placement}
              {h.finish.count > 1 ? ' · ' + h.finish.count + ' matching pieces' : ''}. Choose one option or
              leave it plain.
            </p>
            <ul>
              {finishOptions(h.finish).map(({ label }) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
            {!!alternatives.length && (
              <>
                <b>From your wardrobe</b>
                <AccessoryGrid matches={alternatives} />
              </>
            )}
          </>
        )}
        <h3>My preferences</h3>
      </div>
      <div className="styleTags" id="hairFlags">
        {hairFlags.map((v) => (
          <label key={v}>
            <input
              type="checkbox"
              value={v}
              disabled={readOnly || !!busy}
              checked={flags.includes(v)}
              onChange={(e) => setFlags(e.target.checked ? [...flags, v] : flags.filter((x) => x !== v))}
            />
            {v}
          </label>
        ))}
      </div>
      <div className="row">
        <button
          id="saveHair"
          className="right primary"
          hidden={readOnly}
          disabled={!!busy}
          aria-busy={busy === 'saveHair'}
          onClick={save}
        >
          {busy === 'saveHair' ? 'Saving…' : 'Save preferences'}
        </button>
      </div>
    </div>
  )
}
export function HairstyleDialog({
  h,
  focus,
  dismiss,
}: {
  h: Hair | null
  focus: string
  dismiss: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (h && ref.current) {
      ref.current.showModal()
      ref.current.scrollTop = 0
    }
  }, [h])
  return (
    <Dialog ref={ref} id="hairDialog" aria-labelledby="hairTitle" onClose={dismiss}>
      <DialogHeader id="hairTitle" title={h?.name} />
      {h && <Details key={h.id} h={h} focus={focus} close={() => ref.current?.close()} />}
    </Dialog>
  )
}
