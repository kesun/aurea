import {
  type AttributeName,
  availability,
  occasionFormality,
  styleTags,
  occasions,
  suitableOccasions,
  commonKeys,
  wearKeys,
  hasQuantity,
  specificKeys,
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

function Guide({ name, close }: { name: Field; close: () => void }) {
  const guide = guides[name]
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
          <h3 id="guideHeading">{name}</h3>
          <button type="button" onClick={(e) => e.currentTarget.closest('dialog')?.close()}>
            Close
          </button>
        </div>
        <p>{guide.description}</p>
        <dl>
          {Object.entries(guide.options).map(([option, meaning]) => (
            <div key={option}>
              <dt>{option}</dt>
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
  const attributes = useEditorDraft((s) => s.attributes)
  const hex = useShades((s) => (s.rows.length === 1 ? s.rows[0].c : undefined))
  const estimates: Record<string, string | undefined> = colourTraits(hex)
  return names.map((k) => {
    const id = 'attr-' + k.replaceAll(' ', '-')
    const options = Object.keys(styleGuide[k].options).map((v) => <option key={v}>{v}</option>)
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
          value={attributes[k] ?? ''}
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

export function StyleFields({ fashion }: { fashion: boolean }) {
  const { tags, occasions: selected, attributes, wearState, quantity, kind, format } = useEditorDraft()
  const styleOpen = useEditorDraft((s) => s.styleOpen)
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const [guide, setGuide] = useState<Field | null>(null)
  const help: Help = (name) =>
    fashion && (
      <button
        className="styleHint"
        type="button"
        aria-label={'About ' + name}
        aria-haspopup="dialog"
        onClick={() => setGuide(name)}
      >
        ?
      </button>
    )
  const inferred = suitableOccasions(attributes.Formality)
  return (
    <details
      id="styleEditor"
      open={styleOpen}
      onToggle={(e) => useEditorDraft.setState({ styleOpen: e.currentTarget.open })}
      className="styleBox"
    >
      <summary>
        Style &amp; details{' '}
        <small id="tagCount">
          {tags.length + selected.length ? tags.length + selected.length + ' selected' : 'Optional'}
        </small>
      </summary>
      {(['tags', 'occasions'] as const).map((key) => {
        const aesthetic = key === 'tags'
        const options = aesthetic ? styleTags : occasions
        const values = aesthetic ? tags : selected
        return (
          <details className="stylePicker" key={key}>
            <summary>
              {aesthetic ? 'Aesthetics' : 'Occasions'}
              {help(aesthetic ? 'Aesthetics' : 'Occasions')}{' '}
              <small>
                {values.length
                  ? values.join(', ')
                  : !aesthetic && inferred.length
                    ? 'Auto · ' + inferred.join(', ')
                    : 'Choose any that fit'}
              </small>
            </summary>
            <div id={aesthetic ? 'styleTags' : 'occasionTags'} className="styleTags">
              {options.map((v) => (
                <label key={v}>
                  <input
                    disabled={readOnly}
                    type="checkbox"
                    value={v}
                    checked={values.includes(v)}
                    onChange={(e) =>
                      useEditorDraft.setState({
                        [key]: options.filter((x) => (x === v ? e.target.checked : values.includes(x))),
                      })
                    }
                  />
                  {v}
                </label>
              ))}
            </div>
          </details>
        )
      })}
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
      {guide && <Guide name={guide} close={() => setGuide(null)} />}
    </details>
  )
}
