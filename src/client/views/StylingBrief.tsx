import { BriefFields } from '../components/BriefFields'
import { directions, initialBrief, type StylingBrief } from '../features/concierge'

export const names = { outfit: 'Outfit', makeup: 'Makeup', hair: 'Hairstyle', fragrance: 'Fragrance' }
export function StylingOptions({
  brief,
  change,
}: {
  brief: StylingBrief
  change: (b: StylingBrief) => void
}) {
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
      </BriefFields>
      <div className="lookActions">
        <button onClick={() => change(initialBrief)}>Reset brief</button>
      </div>
    </div>
  )
}
