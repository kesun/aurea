import { materialNames } from '../../domain/materials.ts'
import { useConnection } from '../stores/connection'
import { historyValues } from '../features/suggestions'
import { useEditorDraft } from '../stores/editor'
import { useRef, useState, useLayoutEffect, type KeyboardEvent } from 'react'
import { useHistoryMenu } from '../stores/autocomplete'
type Props = {
  id: 'brand' | 'name' | 'place' | 'colourLabel' | 'series' | 'itemSize' | 'material'
  label: string
  placeholder?: string
  hidden?: boolean
  wrapperId?: string
  labelId?: string
}
export function HistoryField({ id, label, placeholder, wrapperId, labelId, hidden }: Props) {
  const value = useEditorDraft((s) => s[id])
  const readOnly = useConnection((s) => s.offline || s.preferredMode)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const open = useHistoryMenu((state) => state.active === id) && !readOnly
  const [cursor, setCursor] = useState(-1)
  const [values, setValues] = useState<string[]>([])
  const name = id === 'name' ? 'Product name' : label
  function close() {
    if (useHistoryMenu.getState().active === id) useHistoryMenu.setState({ active: null })
    setCursor(-1)
  }
  function show(query = '') {
    if (input.current?.disabled) return
    const results = historyValues(id, query)
    if (query && !results.length) return close()
    setValues(results)
    setCursor(-1)
    useHistoryMenu.setState({ active: id })
  }
  useLayoutEffect(() => {
    if (!open) return
    const field = input.current!,
      menu = list.current!,
      modal = field.closest('#editorBody')!.getBoundingClientRect()
    const box = field.closest('.historyBox')!.getBoundingClientRect()
    const below = Math.min(modal.bottom, window.visualViewport?.height || innerHeight) - box.bottom
    const above = box.top - Math.max(0, modal.top)
    const up = below < 165 && above > below
    menu.classList.toggle('above', up)
    menu.style.maxHeight = Math.max(70, Math.min(210, (up ? above : below) - 10)) + 'px'
    menu.scrollTop = 0
  }, [open, values])
  function commitMaterials(text: string, pending = '') {
    useEditorDraft.setState((draft) => ({
      materials: materialNames(text, draft.materials),
      material: pending,
    }))
  }
  function choose(value: string) {
    const field = input.current!
    if (field.disabled) return
    field.focus({ preventScroll: true })
    if (id === 'place') useEditorDraft.setState({ placePicked: true })
    if (id === 'material') commitMaterials(value)
    else useEditorDraft.setState({ [id]: value })
    close()
  }
  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (open && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
      return
    }
    if (open && event.key === 'Enter' && cursor >= 0) {
      event.preventDefault()
      choose(values[cursor])
      return
    }
    if (id === 'material' && event.key === 'Enter') {
      event.preventDefault()
      choose(value)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (!open) show()
    const count = open ? values.length : historyValues(id, '').length
    if (count)
      setCursor(
        event.key === 'ArrowDown'
          ? ((open ? cursor : -1) + 1) % count
          : !open || cursor <= 0
            ? count - 1
            : cursor - 1,
      )
  }
  useLayoutEffect(() => {
    if (open && cursor >= 0) list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [open, cursor])
  return (
    <div className="historyField" id={wrapperId} hidden={hidden}>
      <label id={labelId} htmlFor={id}>
        {label}
      </label>
      <div
        className={id === 'material' ? 'historyBox materialField' : 'historyBox'}
        onClick={(event) => {
          if (id === 'material' && event.target === event.currentTarget) input.current?.focus()
        }}
      >
        {id === 'material' && <MaterialTags readOnly={readOnly} />}
        <input
          disabled={readOnly}
          id={id}
          ref={input}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={id + 'List'}
          aria-activedescendant={open && cursor >= 0 ? id + 'Opt' + cursor : undefined}
          onFocus={() => show()}
          onClick={() => {
            if (!open) show()
          }}
          value={value}
          onChange={(e) => {
            const text = e.target.value
            const comma = id === 'material' ? text.lastIndexOf(',') : -1
            if (comma >= 0) {
              const pending = text.slice(comma + 1).trimStart()
              commitMaterials(text.slice(0, comma), pending)
              if (!pending) return close()
              show(pending)
            } else {
              useEditorDraft.setState({ [id]: text })
              show(text)
            }
          }}
          onBlur={() => {
            if (id === 'material' && value) commitMaterials(value)
            close()
          }}
          onKeyDown={navigate}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={'Show saved ' + name}
          aria-controls={id + 'List'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (open) return close()
            input.current?.focus({ preventScroll: true })
            show()
          }}
        >
          <svg width="13" height="8" aria-hidden="true">
            <path d="M1 1L6.5 6.5L12 1" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
        <div id={id + 'List'} ref={list} role="listbox" aria-label={'Saved ' + name} hidden={!open}>
          {open &&
            (values.length ? (
              values.map((value, i) => (
                <div
                  role="option"
                  id={id + 'Opt' + i}
                  key={value}
                  aria-selected={cursor === i}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(value)}
                >
                  {value}
                </div>
              ))
            ) : (
              <small>No saved suggestions yet</small>
            ))}
        </div>
      </div>
    </div>
  )
}

function MaterialTags({ readOnly }: { readOnly: boolean }) {
  const materials = useEditorDraft((s) => s.materials)
  if (!materials.length) return null
  return (
    <ul className="materialTags" aria-label="Materials">
      {materials.map((name) => (
        <li key={name}>
          <span>{name}</span>
          {!readOnly && (
            <button
              type="button"
              aria-label={'Remove ' + name}
              onClick={() =>
                useEditorDraft.setState((draft) => ({ materials: draft.materials.filter((v) => v !== name) }))
              }
            >
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
