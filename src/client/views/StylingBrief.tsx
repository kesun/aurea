import { BriefFields } from '../components/BriefFields'
import { initialBrief, type StylingBrief } from '../features/concierge'
import type { wardrobeChoices } from '../stores/outfit'

export const names = { outfit: 'Outfit', makeup: 'Makeup', hair: 'Hairstyle', fragrance: 'Fragrance' }
const palettes = {
  'Follow the look': ['#ffc9bc', '#f895a6', '#bd96dc', '#92c9dc', '#b3cda2'],
  Warm: ['#f7cb7f', '#ea9056', '#ab4436'],
  Cool: ['#acdfee', '#849be1', '#69548b'],
  Neutral: ['#f4e5ca', '#b79882', '#67493f'],
  Muted: ['#bfcca9', '#ca9e9e', '#897e97'],
  Vibrant: ['#ffad19', '#ec3069', '#624bdf'],
}
export function StylingOptions({
  brief,
  change,
  pieces,
  ideas,
  setIdeas,
}: {
  brief: StylingBrief
  change: (b: StylingBrief) => void
  pieces: ReturnType<typeof wardrobeChoices>
  ideas: boolean
  setIdeas: (enabled: boolean) => void
}) {
  return (
    <div id="atelierOptions">
      <BriefFields
        brief={brief}
        pieces={pieces}
        change={(next) => change({ ...brief, ...next })}
        extraPreference={
          <label className="setPreference">
            <input type="checkbox" checked={ideas} onChange={(e) => setIdeas(e.target.checked)} />
            Show ideas for missing clothes
          </label>
        }
      >
        <div className="fashionOptions colourOptions" role="group" aria-label="Colour direction">
          <b>Colour direction</b>
          {Object.entries(palettes).map(([label, colours]) => {
            const value = label === 'Follow the look' ? '' : label
            return (
              <button
                key={label}
                aria-pressed={brief.colour === value}
                onClick={() => change({ ...brief, colour: brief.colour === value ? '' : value })}
              >
                <span aria-hidden="true">
                  {colours.map((colour) => (
                    <i key={colour} style={{ background: colour }} />
                  ))}
                </span>
                {label}
              </button>
            )
          })}
        </div>
        <div className="fashionOptions timeOptions" role="group" aria-label="Prep time">
          <b>Prep time</b>
          {[0, 5, 10, 15, 20, 30].map((minutes) => (
            <button
              key={minutes}
              aria-pressed={brief.minutes === minutes}
              onClick={() => change({ ...brief, minutes: brief.minutes === minutes ? 0 : minutes })}
            >
              <span aria-hidden="true">
                {minutes ? (
                  <svg viewBox="0 0 20 20" width="16" height="16">
                    <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <circle
                      cx="10"
                      cy="10"
                      r="3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      pathLength="60"
                      strokeDasharray={minutes + ' 60'}
                      transform="rotate(-90 10 10)"
                    />
                  </svg>
                ) : (
                  '∞'
                )}
              </span>
              {minutes ? minutes + ' min' : 'No limit'}
            </button>
          ))}
        </div>
      </BriefFields>
      <div className="lookActions">
        <button
          onClick={() => {
            change(initialBrief)
            setIdeas(true)
          }}
        >
          Reset preferences
        </button>
      </div>
    </div>
  )
}
