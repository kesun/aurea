import type { ReactNode } from 'react'
import { occasions, styleTags } from '../../domain/style'
import { adventures } from '../../engines/styling'
import { weatherOptions, type Brief } from '../../engines/outfit'
export function toggleStyle(brief: Brief, tag: string) {
  return {
    ...brief,
    aesthetics: brief.aesthetics.includes(tag)
      ? brief.aesthetics.filter((t) => t !== tag)
      : [...brief.aesthetics, tag],
  }
}
export function SetPreference({ brief, change }: { brief: Brief; change: (next: Brief) => void }) {
  return (
    <label className="setPreference">
      <input
        type="checkbox"
        checked={brief.preferSets}
        onChange={(e) => change({ ...brief, preferSets: e.target.checked })}
      />
      Prioritize matching sets
    </label>
  )
}
export function BriefFields({
  brief,
  change,
  children,
}: {
  children?: ReactNode
  brief: Brief
  change: (next: Brief) => void
}) {
  return (
    <div className="outfitBrief">
      <details>
        <summary>Aesthetics · {brief.aesthetics.join(' + ') || 'Any'}</summary>
        <div className="styleTags">
          {styleTags.map((tag) => (
            <label key={tag}>
              <input
                type="checkbox"
                checked={brief.aesthetics.includes(tag)}
                onChange={() => change(toggleStyle(brief, tag))}
              />
              {tag}
            </label>
          ))}
        </div>
      </details>
      <div className="briefFields">
        <label>
          Occasion
          <select value={brief.occasion} onChange={(e) => change({ ...brief, occasion: e.target.value })}>
            <option value="">Any occasion</option>
            {occasions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Weather
          <select
            value={brief.weather}
            onChange={(e) => change({ ...brief, weather: e.target.value as Brief['weather'] })}
          >
            <option value="">Any weather</option>
            {weatherOptions.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <label>
          Adventure
          <select
            value={brief.adventure}
            onChange={(e) => change({ ...brief, adventure: e.target.value as Brief['adventure'] })}
          >
            {adventures.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        {children}
      </div>
      <SetPreference brief={brief} change={change} />
    </div>
  )
}
