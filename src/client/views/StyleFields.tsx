import { attributeOptions, styleTags } from '../../domain/style'
import { useEditorDraft } from '../stores/editor'
import { alphabetical } from '../features/controls'
import { addColour, commonKeys, wearKeys, hasQuantity, specificKeys } from '../features/attributes'
import { useConnection } from '../stores/connection'

function Attributes({ names }: { names: string[] }) {
  const attributes = useEditorDraft((s) => s.attributes)
  return names.map((k) => (
    <label key={k}>
      {k}
      <select
        data-attribute={k}
        value={attributes[k] ?? ''}
        onChange={(e) => useEditorDraft.setState({ attributes: { ...attributes, [k]: e.target.value } })}
      >
        <option value="">Not specified</option>
        {alphabetical(attributeOptions[k as keyof typeof attributeOptions].split('|')).map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  ))
}

export function StyleFields({ fashion }: { fashion: boolean }) {
  const { tags, colours, wearState, quantity, kind, format } = useEditorDraft()
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  return (
    <details id="styleEditor" className="styleBox">
      <summary>
        Style &amp; details{' '}
        <small id="tagCount">
          {tags.length ? tags.length + ' aesthetic' + (tags.length === 1 ? '' : 's') : 'Optional'}
        </small>
      </summary>
      <details id="tagPicker">
        <summary>
          Aesthetics <small>Choose any that fit</small>
        </summary>
        <div id="styleTags" className="styleTags">
          {styleTags.map((v) => (
            <label key={v}>
              <input
                type="checkbox"
                value={v}
                checked={tags.includes(v)}
                onChange={(e) =>
                  useEditorDraft.setState({
                    tags: styleTags.filter((x) => (x === v ? e.target.checked : tags.includes(x))),
                  })
                }
              />
              {v}
            </label>
          ))}
        </div>
      </details>
      <div id="styleCommon" className="styleFields">
        <Attributes names={commonKeys} />
      </div>
      {fashion && (
        <div id="garmentDetails">
          <label>
            Colour palette <small>First colour is primary. Tap a swatch to edit.</small>
          </label>
          <div className="row" id="colourPicks">
            {colours.map((c, i) => (
              <span key={i}>
                <input
                  type="color"
                  aria-label="Wardrobe colour"
                  value={c}
                  onChange={(e) =>
                    useEditorDraft.setState({
                      colours: colours.map((v, j) => (i === j ? e.target.value : v)),
                    })
                  }
                />
                <button
                  type="button"
                  aria-label="Remove colour"
                  disabled={readOnly}
                  onClick={() => useEditorDraft.setState({ colours: colours.filter((_, j) => i !== j) })}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              id="newColour"
              hidden={colours.length >= 5}
              disabled={readOnly}
              onClick={() => addColour()}
            >
              + Add colour
            </button>
          </div>
          <div id="wearFields" className="styleFields">
            <label>
              Availability
              <select
                id="wearState"
                value={wearState}
                onChange={(e) => useEditorDraft.setState({ wearState: e.target.value })}
              >
                {['Available', 'In laundry', 'Set aside'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <Attributes names={wearKeys} />
          </div>
          <div id="cutFields" className="styleFields">
            <Attributes names={specificKeys(kind, format)} />
            {hasQuantity(kind, format) && (
              <label>
                Pieces owned
                <input
                  id="hairQuantity"
                  type="number"
                  min="1"
                  max="999"
                  value={quantity}
                  onChange={(e) => useEditorDraft.setState({ quantity: e.target.value })}
                />
              </label>
            )}
          </div>
        </div>
      )}
    </details>
  )
}
