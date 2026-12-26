const paths = {
  undo: 'M8 4 3 9l5 5M3 9h9a5 5 0 0 1 5 5v2',
  redo: 'M12 4l5 5-5 5M17 9H8a5 5 0 0 0-5 5v2',
  clear: 'M6 17l-4-4L12 3l6 6-8 8H6ZM6 9l6 6M10 17h8',
  save: 'M5 3h10v14l-5-3.5L5 17ZM8 6h4',
  even: 'M2 4h3v12H2zM8.5 4h3v12h-3zM15 4h3v12h-3z',
}

export function DraftIcon({ action }: { action: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="17"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[action]} />
    </svg>
  )
}
