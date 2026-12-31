import { useRef, useState } from 'react'
import { materialNames } from '../../domain/materials'
import { useEditorDraft } from '../stores/editor'
import { useShades } from '../stores/shades'
import { changeKind, changeFormat } from '../features/editorOptions'
import { fieldNames, parseLabel } from '../../domain/label.ts'

export function DescriptionImport({ fashion }: { fashion: boolean }) {
  const panel = useRef<HTMLDetailsElement>(null)
  const [text, setText] = useState('')
  const [message, status] = useState('')
  const [skip, setSkip] = useState<string[]>([])
  const d = useEditorDraft()
  const { tiers, rows } = useShades()
  const fields = parseLabel(text, fashion)
  const keys = Object.keys(fields) as (keyof typeof fields)[]
  function apply() {
    const { kind, format, material, ...values } = fields
    for (const key of Object.keys(values) as (keyof typeof values)[])
      if (skip.includes(key)) delete values[key]
    const target = kind && !skip.includes('kind') ? kind : d.kind
    if (target === 'Fragrances' && (tiers.length || rows.length))
      return status('Remove interior photos and shades before switching to fragrances.')
    if (target !== d.kind) changeKind(target)
    if (format && target === kind && !skip.includes('format') && format !== d.format) changeFormat(format)
    if (material && !skip.includes('material'))
      useEditorDraft.setState({ materials: materialNames(material, d.materials) })
    if (target !== 'Fragrances') delete values.volume
    useEditorDraft.setState(values)
    panel.current!.open = false
  }
  return (
    <details ref={panel} className="entryDetails">
      <summary>Paste a description</summary>
      <textarea
        rows={4}
        aria-label="Product description"
        placeholder="Paste product details here"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setSkip([])
          status('')
        }}
      />
      <small role="status">{message}</small>
      {keys.map((key) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={!skip.includes(key)}
            onChange={(e) => setSkip(e.target.checked ? skip.filter((k) => k !== key) : [...skip, key])}
          />
          {fieldNames[key]} · {fields[key]}
        </label>
      ))}
      {keys.length > 0 && (
        <button type="button" disabled={skip.length === keys.length} onClick={apply}>
          Apply selected fields
        </button>
      )}
    </details>
  )
}
