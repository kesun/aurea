import { useRef, useState } from 'react'
import { recognizeLabel } from '../api/library'
import { materialNames } from '../../domain/materials'
import { useEditorDraft } from '../stores/editor'
import { useShades } from '../stores/shades'
import { readImage } from '../features/photos'
import { changeKind, changeFormat } from '../features/editorOptions'
import { fieldNames, parseLabel } from '../../domain/label.ts'

export function LabelReader({ fashion }: { fashion: boolean }) {
  const panel = useRef<HTMLDetailsElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [reading, setReading] = useState(false)
  const [message, status] = useState('')
  const [skip, setSkip] = useState<string[]>([])
  const d = useEditorDraft()
  const { tier, tiers, rows } = useShades()
  const photo = tiers[tier]?.src || d.cover
  const fields = parseLabel(text, fashion)
  const keys = Object.keys(fields) as (keyof typeof fields)[]
  async function scan(source: File | string) {
    setReading(true)
    status('Reading the English label on your home computer…')
    try {
      const value = await recognizeLabel(typeof source === 'string' ? source : await readImage(source))
      if (value) {
        setText((old) => [old, value].filter(Boolean).join('\n'))
        setSkip([])
      }
      status(
        value
          ? 'Review the text and select fields to apply.'
          : 'No text found. Try a closer, brighter photo.',
      )
    } catch {
      status('Could not read this label. Check the connection or try another photo.')
    } finally {
      setReading(false)
    }
  }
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
    <details ref={panel} className="labelReader">
      <summary>Read a label or paste a description</summary>
      <div className="batchStart">
        <input
          hidden
          id="labelFile"
          type="file"
          accept="image/*"
          ref={file}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void scan(f)
          }}
        />
        <button type="button" disabled={reading} onClick={() => file.current?.click()}>
          Choose label photo
        </button>
        {photo && (
          <button type="button" disabled={reading} onClick={() => void scan(photo)}>
            Read selected photo
          </button>
        )}
      </div>
      <small>English text only. A separate label photo is used for reading only.</small>
      <textarea
        rows={4}
        aria-label="Label or description"
        placeholder="Paste a product description or edit scanned text"
        disabled={reading}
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
        <button type="button" disabled={reading || skip.length === keys.length} onClick={apply}>
          Apply selected fields
        </button>
      )}
    </details>
  )
}
