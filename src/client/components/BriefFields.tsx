import { StyleSymbol } from './StyleSymbol'
import { occasions, styleTags } from '../../domain/style'
import { weatherOptions, type Brief } from '../../engines/outfit'
import { adventures } from '../../engines/styling'
import type { ReactNode } from 'react'
import './BriefFields.css'

function toggleStyle(brief: Brief, tag: string) {
  return {
    ...brief,
    aesthetics: brief.aesthetics.includes(tag)
      ? brief.aesthetics.filter((t) => t !== tag)
      : [...brief.aesthetics, tag],
  }
}

const styles = [
  {
    name: 'Romantic',
    mood: 'Delicate florals and soft draping',
  },
  {
    name: 'Goth',
    mood: 'Dark velvet and intricate lace',
  },
  {
    name: 'Elegant',
    mood: 'Polished tailoring and pearl accents',
  },
  {
    name: 'Natural',
    mood: 'Airy linen and earthy tones',
  },
  {
    name: 'Coquette',
    mood: 'Satin bows and delicate trims',
  },
  {
    name: 'Streetwear',
    mood: 'Sporty shapes and relaxed layers',
  },
] as const
const more = styleTags.filter((tag) => !styles.some((s) => s.name === tag))
const icons: Record<string, string> = {
  Everyday: '🏡',
  Work: '💼',
  Dinner: '🍷',
  Party: '🎉',
  Wedding: '💍',
  Gala: '🥂',
  Travel: '✈️',
  Hot: '☀️',
  Mild: '🌤️',
  Cool: '🍂',
  Cold: '🧣',
  Rainy: '☔',
  Snowy: '❄️',
  Safe: '🕊️',
  Balanced: '⚖️',
  Experimental: '🎲',
}
export function BriefFields({
  children,
  extraPreference,
  brief,
  change,
  pieces,
}: {
  children?: ReactNode
  extraPreference?: ReactNode
  brief: Brief
  change: (brief: Brief) => void
  pieces: { aesthetics?: string[] }[]
}) {
  const extra = brief.aesthetics.filter((t) => more.includes(t))
  return (
    <div className="outfitBrief">
      <div className="styleChoices fashionStyles" role="group" aria-label="Mix and match aesthetics">
        {styles.map(({ name, mood }) => {
          const count = pieces.filter((p) => p.aesthetics?.includes(name)).length
          return (
            <button
              key={name}
              data-style={name}
              aria-label={name}
              title={count ? count + ' tagged ' + (count === 1 ? 'piece' : 'pieces') : 'No tagged pieces'}
              aria-pressed={brief.aesthetics.includes(name)}
              onClick={() => change(toggleStyle(brief, name))}
            >
              <b>
                <StyleSymbol name={name} />
                {name}
              </b>
              <small>{mood}</small>
            </button>
          )
        })}
      </div>
      <details>
        <summary>More aesthetics{extra.length ? ' · ' + extra.join(' + ') : ''}</summary>
        <div className="styleTags">
          {more.map((tag) => (
            <label key={tag}>
              <input
                type="checkbox"
                checked={extra.includes(tag)}
                onChange={() => change(toggleStyle(brief, tag))}
              />
              {tag}
            </label>
          ))}
        </div>
      </details>
      {(
        [
          ['occasion', 'Occasion', occasions],
          ['weather', 'Weather', weatherOptions],
          ['adventure', 'Adventure', adventures],
        ] as const
      ).map(([key, label, options]) => (
        <div className="fashionOptions" data-field={key} role="group" aria-label={label} key={key}>
          <b>{label}</b>
          {options.map((value) => (
            <button
              key={value}
              aria-pressed={brief[key] === value}
              onClick={() =>
                change({ ...brief, [key]: key !== 'adventure' && brief[key] === value ? '' : value })
              }
            >
              <span aria-hidden="true">{icons[value]}</span> {value}
            </button>
          ))}
        </div>
      ))}
      {children}
      <div className="briefPreferences">
        <label className="setPreference">
          <input
            type="checkbox"
            checked={brief.preferSets}
            onChange={(e) => change({ ...brief, preferSets: e.target.checked })}
          />
          Prioritize matching sets
        </label>
        {extraPreference}
      </div>
    </div>
  )
}
