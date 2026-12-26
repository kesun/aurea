import { memo, useMemo } from 'react'
import { switchView } from '../features/navigation'
import { useWorkingLook, workingLook } from '../stores/look'
import { families, colourFamily } from '../../engines/colour'
import { alphabetical } from '../features/controls'
import { togglePick, hasUpper } from '../features/look'
import { kindCounts, choiceGroups } from '../features/choices'
import { playKinds } from '../features/playground'
import type { LookPick } from '../features/types'
import { Chip } from './LookGuide'

const colours = alphabetical([...Object.keys(families), 'Clear'])
const ShadeButton = memo(function ShadeButton({
  x,
  index,
  needsUpper,
  selected,
  added,
}: {
  x: LookPick
  index: number
  needsUpper: boolean
  selected: boolean
  added: (key: string) => void
}) {
  const label = [x.place, x.name, x.label, x.detail, x.c].filter(Boolean).join(' · ')
  return (
    <button
      className="shadeTile fabricSwatch"
      data-pick={index}
      disabled={needsUpper && x.role === 'lowerLashes'}
      aria-label={label}
      title={label}
      aria-pressed={selected}
      onClick={() => {
        if (togglePick(x)) added(x.key)
      }}
    >
      <Chip x={x} choice />
      <span className="shadeText">
        <span>{x.label || (x.c ? colourFamily(x.c) : 'Clear')}</span>
        {x.finish && <small>{x.finish}</small>}
      </span>
    </button>
  )
})
export const Sources = memo(function Sources({ added }: { added: (key: string) => void }) {
  const state = useWorkingLook()
  const { playKind, playRows, look, query, family } = state
  const counts = useMemo(() => kindCounts(playRows), [playRows])
  const groups = useMemo(() => choiceGroups(state), [state])
  const needsUpper = !hasUpper(look) && groups.some((g) => g.pans.some((x) => x.role === 'lowerLashes'))
  const chosen = new Set(look.map((x) => x.key))
  let index = 0
  return (
    <section className="shadeSource">
      <div id="lookKinds" role="group" aria-label="Makeup categories">
        {playKinds.map((k, i) => (
          <button
            key={k}
            data-kind={i}
            aria-pressed={playKind === k}
            disabled={!counts.get(k)}
            onClick={() => workingLook().setState({ playKind: k })}
          >
            {k}
            <small>{counts.get(k)}</small>
          </button>
        ))}
      </div>
      <div className="lookSearch">
        <input
          type="search"
          id="lookQuery"
          placeholder="Search shades…"
          aria-label="Search playground shades"
          value={query}
          onChange={(e) => workingLook().setState({ query: e.target.value })}
        />
        <select
          id="lookFamily"
          aria-label="Colour family"
          value={family}
          onChange={(e) => workingLook().setState({ family: e.target.value })}
        >
          <option value="">All colours</option>
          {colours.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div id="lookChoices">
        {needsUpper && <small>Choose upper lashes first to add lower lashes.</small>}
        {groups.length ? (
          groups.map(({ title, pans }) => (
            <div className="lookProduct" key={pans[0].productKey || pans[0].key}>
              <h3>{title}</h3>
              <div className="lookPans">
                {pans.map((x) => (
                  <ShadeButton
                    key={x.key}
                    x={x}
                    selected={chosen.has(x.key)}
                    index={index++}
                    needsUpper={needsUpper}
                    added={added}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="lookActions">
            {playRows.length ? (
              <>
                <p>No matching shades.</p>
                <button onClick={() => workingLook().setState({ query: '', family: '' })}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p>Add a makeup product with shades to start a look.</p>
                <button onClick={() => switchView('collection')}>Open collection</button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
})
