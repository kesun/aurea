import type { Ref } from 'react'
import './RollButtons.css'

export function RollButtons({
  ref,
  label,
  disabled,
  suggest,
  wild,
}: {
  ref?: Ref<HTMLDivElement>
  label: string
  disabled?: boolean
  suggest: () => void
  wild: () => void
}) {
  return (
    <div className="outfitRolls" ref={ref}>
      <button aria-label={label} disabled={disabled} onClick={suggest}>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path fill="#f1afbd" d="M3 26 18 11l3 3L6 29z" />
          <path d="m14 15 3 3" />
          <path fill="currentColor" d="M23 2q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z" />
          <path d="M8 6v6m-3-3h6m13 11v6m-3-3h6" />
        </svg>
        {label}
        <small>Follow my preferences</small>
      </button>
      <button className="wildCard" aria-label="Wild card" disabled={disabled} onClick={wild}>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <rect x="3" y="6" width="16" height="21" rx="3" transform="rotate(-14 11 16)" fill="#a65d82" />
          <g transform="rotate(13 20 16)">
            <rect x="12" y="5" width="16" height="22" rx="3" fill="#fff1d4" />
            <path fill="#a22d59" stroke="none" d="m20 9 5 7-5 7-5-7Z" />
          </g>
        </svg>
        Wild card
        <small>Skip my preferences</small>
      </button>
    </div>
  )
}
