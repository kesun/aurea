import { BriefFields } from '../components/BriefFields'
import { directions, initialBrief, type Scope, type StylingBrief } from '../features/concierge'
import { atelierSections } from '../stores/navigation'
import type { Canvas } from '../stores/atelier'

export const names = { outfit: 'Outfit', makeup: 'Makeup', hair: 'Hairstyle', fragrance: 'Fragrance' }
export function StylingOptions({
  brief,
  change,
  scope,
  choose,
  locks,
  generate,
}: {
  brief: StylingBrief
  change: (b: StylingBrief) => void
  scope: Scope
  choose: (s: Scope) => void
  locks: Canvas['locks']
  generate: () => void
}) {
  const allLocked = locks.length === atelierSections.length
  return (
    <div id="atelierOptions">
      <BriefFields brief={brief} change={(b) => change({ ...brief, ...b })}>
        <label>
          Colour direction
          <select value={brief.colour} onChange={(e) => change({ ...brief, colour: e.target.value })}>
            <option value="">Follow the look</option>
            {directions.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Prep time
          <select
            value={brief.minutes}
            onChange={(e) => change({ ...brief, minutes: Number(e.target.value) })}
          >
            <option value={0}>No limit</option>
            {[5, 10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
        <label>
          Suggest
          <select value={scope} onChange={(e) => choose(e.target.value as Scope)}>
            <option value="all">Whole look</option>
            {atelierSections.map((k) => (
              <option key={k} value={k} disabled={locks.includes(k)}>
                {names[k]}
              </option>
            ))}
          </select>
        </label>
      </BriefFields>
      <p>
        {allLocked
          ? 'Unlock a section in My look to get a suggestion.'
          : 'Locked sections and pieces stay in place. Prep time covers hair and makeup.'}
      </p>
      <div className="lookActions">
        <button className="generateLook" disabled={allLocked} onClick={generate}>
          Preview suggestion
        </button>
        <button
          onClick={() => {
            change(initialBrief)
            choose('all')
          }}
        >
          Reset brief
        </button>
      </div>
    </div>
  )
}
