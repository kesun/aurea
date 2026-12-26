import { occasions, styleTags } from '../../domain/style'
import { weatherOptions, type Brief } from '../../engines/outfit'
import { adventures } from '../../engines/styling'
import { SetPreference, toggleStyle } from './BriefFields'

const styles = [
  {
    name: 'Romantic',
    mood: 'Delicate florals and soft draping',
    art: (
      <>
        <path fill="#648050" d="M21 27Q30 16 39 17Q37 31 21 27M20 26Q9 19 3 23Q8 34 20 26" />
        <path fill="#af3457" d="M19 27C4 26 4 13 11 11C10 3 21 2 25 7C36 5 38 16 31 20Q31 28 19 27" />
        <path
          fill="#f78997"
          d="M9 12Q20 10 25 23Q14 28 9 12M30 10Q19 7 16 14Q20 16 21 18Q22 12 27 14Q22 16 24 21Q33 18 30 10"
        />
        <path fill="none" d="M21 26Q24 32 17 39" />
      </>
    ),
  },
  {
    name: 'Goth',
    mood: 'Dark velvet and intricate lace',
    art: (
      <>
        <path fill="#39223e" d="M7 6Q15 3 21 11Q27 3 35 6L30 22L34 33L21 38L8 33L12 22Z" />
        <path
          stroke="#dcb3d8"
          fill="none"
          d="M8 9Q14 7 21 14Q28 7 34 9M16 14L25 20L17 26L26 32M26 14L17 20L25 26L16 32M12 13L16 22L13 32M30 13L26 22L29 32"
        />
        <path fill="#f390ac" d="M21 9L24 13L21 17L18 13Z" />
      </>
    ),
  },
  {
    name: 'Elegant',
    mood: 'Polished tailoring and pearl accents',
    art: (
      <>
        <path fill="#563b53" d="M5 17L36 13L39 34L4 34Z" />
        <path fill="#ae7f89" d="M6 16L18 29L36 14Z" />
        <path fill="none" stroke="#926334" strokeWidth="3" d="M12 15Q16 -5 30 14" />
        <path fill="none" stroke="#fff8da" strokeWidth="3" strokeDasharray=".4 4" d="M12 15Q16 -5 30 14" />
        <path fill="#ffe3a1" d="M6 17L36 13L36 16L6 20ZM20 22L24 26L20 30L16 26Z" />
      </>
    ),
  },
  {
    name: 'Natural',
    mood: 'Airy linen and earthy tones',
    art: (
      <>
        <path fill="#698b60" d="M20 34Q3 32 4 13Q21 16 20 34M21 25Q18 5 36 3Q38 20 21 25" />
        <path fill="#b8bd69" d="M21 32Q30 20 40 26Q34 37 21 32" />
        <path fill="none" stroke="#fff6ce" d="M20 34L9 21M21 26L32 9M22 32L34 28" />
        <path fill="none" d="M21 22Q19 32 23 40" />
      </>
    ),
  },
  {
    name: 'Coquette',
    mood: 'Satin bows and delicate trims',
    art: (
      <>
        <path fill="#d87596" d="M19 17L8 35L15 33L18 39L22 20L26 38L30 32L37 34L24 16Z" />
        <path fill="#ffbdd4" d="M21 15Q1 -4 3 16Q2 30 21 19Q40 30 39 16Q41 -4 21 15Z" />
        <path fill="#a74470" d="M19 17Q4 12 6 20Q10 22 19 17M23 17Q38 12 36 20Q32 22 23 17" />
        <circle cx="21" cy="17" r="5" fill="#fff5dd" />
      </>
    ),
  },
  {
    name: 'Streetwear',
    mood: 'Sporty shapes and relaxed layers',
    art: (
      <>
        <path fill="#fcf3e0" d="M4 14L12 17L19 11Q29 24 38 24L40 30Q32 36 4 32Z" />
        <path fill="#5472a1" d="M4 21L13 23L24 17L30 22L17 29L4 28ZM32 24Q39 23 39 29L29 29Z" />
        <path fill="none" d="M5 28Q28 32 39 28M18 19L24 14M22 22L27 18M26 24L31 21" />
      </>
    ),
  },
]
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
export function FashionChoices({
  brief,
  change,
  pieces,
  mystery,
}: {
  brief: Brief
  change: (brief: Brief) => void
  pieces: { aesthetics?: string[] }[]
  mystery: () => void
}) {
  const extra = brief.aesthetics.filter((t) => more.includes(t))
  return (
    <div className="outfitBrief fashionChoices">
      <div className="styleChoices fashionStyles" role="group" aria-label="Mix and match aesthetics">
        {styles.map(({ name, mood, art }) => {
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
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 42 42"
                  aria-hidden="true"
                  stroke="#623a46"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  {art}
                </svg>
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
      <SetPreference brief={brief} change={change} />
      <button className="fashionMystery" onClick={mystery}>
        ✧ Wild card <small>Keep locks, skip preferences</small>
      </button>
    </div>
  )
}
