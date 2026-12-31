import { lashStyles } from '../../domain/controls.ts'
import {
  type AttributeName,
  availability,
  occasionFormality,
  styleTags,
  selectedAesthetics,
  occasions,
  suitableOccasions,
  commonKeys,
  wearKeys,
  hasQuantity,
  specificKeys,
  lengthOptions,
} from '../../domain/style'
import { useEditorDraft } from '../stores/editor'
import { Dialog } from '../components/Dialog'
import { useState } from 'react'
import { styleGuide } from '../../domain/styleGuide'
import { useShades } from '../stores/shades'
import { colourTraits } from '../../engines/styling'
import { useConnection } from '../stores/connection'

const guides = {
  ...styleGuide,
  'Lash style': {
    description:
      'Choose the feature that stands out most. Look at the length, spacing and fullness of the lashes.',
    options: lashStyles,
  },
  Occasions: {
    description:
      'Choose where you would wear the item. Leave all unchecked to use the suggestions below based on Formality. Your selections replace those suggestions.',
    options: Object.fromEntries(occasions.map((name) => [name, occasionFormality[name].join(' · ')])),
  },
  'Pieces owned': {
    description:
      'Count individual accessories that can be used at the same time. Enter 2 for a matching pair of clips. Auréa uses this count to check whether you have enough pieces for a hairstyle.',
    options: { '1–999': 'Enter a whole number. A single accessory counts as 1.' },
  },
}
type Field = keyof typeof guides
type Help = (name: Field) => React.ReactNode

function useLengths() {
  const kind = useEditorDraft((s) => s.kind)
  const format = useEditorDraft((s) => s.format)
  return lengthOptions(kind, format)
}

function Guide({ name, close }: { name: Field; close: () => void }) {
  const guide = guides[name]
  const lengths = useLengths()
  return (
    <Dialog
      className="styleGuide"
      aria-labelledby="guideHeading"
      ref={(dialog) => dialog?.showModal()}
      onCancel={(e) => e.stopPropagation()}
      onClose={(e) => {
        e.stopPropagation()
        close()
      }}
    >
      <div>
        <div className="guideTitle">
          <h3 id="guideHeading">{name === 'Aesthetics' ? 'Aesthetics glossary' : name}</h3>
          <button type="button" onClick={(e) => e.currentTarget.closest('dialog')?.close()}>
            Close
          </button>
        </div>
        <p>{guide.description}</p>
        <dl>
          {Object.entries(guide.options)
            .filter(([key]) => name !== 'Length' || lengths.includes(key))
            .map(([option, meaning]) => (
              <div key={option}>
                <dt>
                  {option}
                  {name === 'Lash style' && (
                    <img className="lashExample" src={'/lash-' + option.toLowerCase() + '.webp'} alt="" />
                  )}
                </dt>
                <dd>{meaning}</dd>
              </div>
            ))}
        </dl>
      </div>
    </Dialog>
  )
}

function Attributes({ names, help }: { names: AttributeName[]; help: Help }) {
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const lengths = useLengths()
  const attributes = useEditorDraft((s) => s.attributes)
  const hex = useShades((s) => (s.rows.length === 1 ? s.rows[0].c : undefined))
  const estimates: Record<string, string | undefined> = colourTraits(hex)
  return names.map((k) => {
    const id = 'attr-' + k.replaceAll(' ', '-')
    const options = (k === 'Length' ? lengths : Object.keys(styleGuide[k].options)).map((v) => (
      <option key={v}>{v}</option>
    ))
    return (
      <div className="styleControl" key={k}>
        <div>
          <label htmlFor={id}>{k}</label>
          {help(k)}
        </div>
        <select
          disabled={readOnly}
          id={id}
          data-attribute={k}
          value={k === 'Length' && !lengths.includes(attributes[k]) ? '' : (attributes[k] ?? '')}
          onChange={(e) => useEditorDraft.setState({ attributes: { ...attributes, [k]: e.target.value } })}
        >
          <option value="">{estimates[k] ? 'Auto · ' + estimates[k] : 'Not specified'}</option>
          {k === 'Jewellery length' ? (
            <>
              <optgroup label="Earrings">{options.slice(0, 3)}</optgroup>
              <optgroup label="Necklaces">{options.slice(3)}</optgroup>
            </>
          ) : (
            options
          )}
        </select>
      </div>
    )
  })
}

export function useFieldGuide(fashion: boolean) {
  const [guide, setGuide] = useState<Field | null>(null)
  const help: Help = (name) =>
    (fashion || name === 'Aesthetics' || name === 'Lash style') && (
      <button
        className={name === 'Aesthetics' ? 'styleHint glossaryButton' : 'styleHint'}
        type="button"
        aria-label={name === 'Aesthetics' ? 'Aesthetics glossary' : 'About ' + name}
        aria-haspopup="dialog"
        onClick={() => setGuide(name)}
      >
        {name === 'Aesthetics' ? 'Glossary' : '?'}
      </button>
    )
  return { help, dialog: guide && <Guide name={guide} close={() => setGuide(null)} /> }
}

export function StyleFields({ fashion, help }: { fashion: boolean; help: Help }) {
  const {
    aestheticLevels,
    occasions: selected,
    attributes,
    wearState,
    quantity,
    kind,
    format,
  } = useEditorDraft()
  const styleOpen = useEditorDraft((s) => s.styleOpen)
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const tags = selectedAesthetics(aestheticLevels)
  const inferred = suitableOccasions(attributes.Formality)
  return (
    <details
      id="styleEditor"
      open={styleOpen}
      onToggle={(e) => useEditorDraft.setState({ styleOpen: e.currentTarget.open })}
      className="styleBox"
    >
      <summary>Style &amp; details {!tags.length && !selected.length && <small>Optional</small>}</summary>
      <details className="stylePicker aestheticPicker">
        <summary>
          Aesthetics{help('Aesthetics')}
          <small>{tags.join(', ') || 'Optional'}</small>
        </summary>
        <div id="styleTags" className="aestheticSliders">
          {styleTags.map((tag) => (
            <label key={tag}>
              {tag}
              <input
                disabled={readOnly}
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={aestheticLevels[tag] ?? 0}
                onChange={(e) =>
                  useEditorDraft.setState({
                    aestheticLevels: { ...aestheticLevels, [tag]: e.target.valueAsNumber },
                  })
                }
              />
            </label>
          ))}
        </div>
      </details>
      <details className="stylePicker">
        <summary>
          Occasions{help('Occasions')}
          <small>
            {selected.join(', ') ||
              (inferred.length ? 'Auto · ' + inferred.join(', ') : 'Choose any that fit')}
          </small>
        </summary>
        <div id="occasionTags" className="styleTags">
          {occasions.map((occasion) => (
            <label key={occasion}>
              <input
                disabled={readOnly}
                type="checkbox"
                value={occasion}
                checked={selected.includes(occasion)}
                onChange={(e) =>
                  useEditorDraft.setState({
                    occasions: occasions.filter((v) =>
                      v === occasion ? e.target.checked : selected.includes(v),
                    ),
                  })
                }
              />
              {occasion}
            </label>
          ))}
        </div>
      </details>
      <div id="styleCommon" className="styleFields">
        <Attributes help={help} names={commonKeys} />
      </div>
      {fashion && (
        <div id="garmentDetails">
          <div id="wearFields" className="styleFields">
            <div className="styleControl">
              <div>
                <label htmlFor="wearState">Availability</label>
                {help('Availability')}
              </div>
              <select
                disabled={readOnly}
                id="wearState"
                value={wearState}
                onChange={(e) => useEditorDraft.setState({ wearState: e.target.value })}
              >
                {availability.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <Attributes help={help} names={wearKeys} />
          </div>
          <div id="cutFields" className="styleFields">
            <Attributes help={help} names={specificKeys(kind, format)} />
            {hasQuantity(kind) && (
              <div className="styleControl">
                <div>
                  <label htmlFor="hairQuantity">Pieces owned</label>
                  {help('Pieces owned')}
                </div>
                <input
                  disabled={readOnly}
                  id="hairQuantity"
                  type="number"
                  min="1"
                  max="999"
                  value={quantity}
                  onChange={(e) => useEditorDraft.setState({ quantity: e.target.value })}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </details>
  )
}
