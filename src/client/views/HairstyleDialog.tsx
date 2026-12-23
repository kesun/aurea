import { portraitSheet, portraitsPerSheet } from '../../domain/hairstyles.ts'
import { coverOf } from '../../shared/inventory.ts'
import { useLayoutEffect, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { DialogHeader } from '../components/DialogHeader'
import { Location } from '../components/Results'
import { useInventory } from '../api/library'
import { hairFlags } from '../../domain/style'
import { matchKit } from '../../engines/hair'
import { gridPhoto } from '../features/catalog'
import { useConnection } from '../stores/connection'
import { writeShared } from '../features/sync'
import type { Hair } from '../features/types'

export function Portrait({ h }: { h: Hair }) {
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

function Details({ h, focus, close }: { h: Hair; focus: string; close: () => void }) {
  const inventory = useInventory()
  const { offline, preferredMode, busy } = useConnection()
  const readOnly = offline || preferredMode
  const [flags, setFlags] = useState<string[]>(() => inventory?.hairPrefs?.[h.id] ?? [])
  const { matched, missing } = matchKit(h, inventory?.items ?? [], [focus])
  function save() {
    if (!inventory || busy || readOnly) return
    void writeShared('saveHair', inventory.items, close, true, {
      ...inventory.hairPrefs,
      [h.id]: hairFlags.filter((v) => flags.includes(v)),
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
        <p>
          <b>With glasses</b>{' '}
          {h.kit.toLowerCase().includes('headband')
            ? 'Set the band behind the arms of your glasses to avoid pressure above your ears.'
            : 'Put your glasses on first. Leave a little slack at the temples so you can slide the frames off freely.'}
        </p>
        <h3>Accessories</h3>
        <p>As illustrated · {h.kit}</p>
        {matched.map(({ p, count, optional }, i) => (
          <div className="hairMatch" key={i}>
            {coverOf(p) && <img alt="" src={gridPhoto(coverOf(p))} />}
            <div>
              <Location place={p.place || 'No location'} />{' '}
              {[p.brand, p.name, p.format, p.colourLabel].filter(Boolean).join(' · ')}
              <small>
                {count} × {optional ? 'Optional accent' : 'Essential'}
              </small>
            </div>
          </div>
        ))}
        <p>{missing.length ? 'Still needed · ' + missing.join(', ') : 'You have the essentials.'}</p>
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
