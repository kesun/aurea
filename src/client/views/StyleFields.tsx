import {
  attributeOptions,
  styleTags,
  occasions,
  suitableOccasions,
  commonKeys,
  wearKeys,
  hasQuantity,
  specificKeys,
} from '../../domain/style'
import { useEditorDraft } from '../stores/editor'
import { alphabetical } from '../features/controls'
import { useShades } from '../stores/shades'
import { colourTraits } from '../../engines/styling'
import { useConnection } from '../stores/connection'

function Attributes({ names }: { names: string[] }) {
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const attributes = useEditorDraft((s) => s.attributes)
  const hex = useShades((s) => (s.rows.length === 1 ? s.rows[0].c : undefined))
  const estimates: Record<string, string | undefined> = colourTraits(hex)
  return names.map((k) => (
    <label key={k}>
      {k}
      <select
        disabled={readOnly}
        data-attribute={k}
        value={attributes[k] ?? ''}
        onChange={(e) => useEditorDraft.setState({ attributes: { ...attributes, [k]: e.target.value } })}
      >
        <option value="">{estimates[k] ? 'Auto · ' + estimates[k] : 'Not specified'}</option>
        {alphabetical(attributeOptions[k as keyof typeof attributeOptions].split('|')).map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  ))
}

export function StyleFields({ fashion }: { fashion: boolean }) {
  const { tags, occasions: selected, attributes, wearState, quantity, kind, format } = useEditorDraft()
  const styleOpen = useEditorDraft((s) => s.styleOpen)
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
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
              {aesthetic ? 'Aesthetics' : 'Occasions'}{' '}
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
        <Attributes names={commonKeys} />
      </div>
      {fashion && (
        <div id="garmentDetails">
          <div id="wearFields" className="styleFields">
            <label>
              Availability
              <select
                disabled={readOnly}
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
            {hasQuantity(kind) && (
              <label>
                Pieces owned
                <input
                  disabled={readOnly}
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
