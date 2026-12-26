export function LockButton({
  locked,
  name,
  onClick,
}: {
  locked: boolean
  name: string
  onClick: () => void
}) {
  const action = locked ? 'Unlock' : 'Lock'
  return (
    <button
      type="button"
      className="lockButton"
      title={action + ' ' + name}
      aria-label={action + ' ' + name}
      aria-pressed={locked}
      onClick={onClick}
    >
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      >
        <rect x="3.5" y="8.5" width="13" height="10" rx="2.5" />
        <path d={locked ? 'M6 8.5V6a4 4 0 0 1 8 0v2.5' : 'M6 8.5V5a4 4 0 0 1 8 0'} />
        <path d="M10 12.5v2" />
      </svg>
      {action}
    </button>
  )
}
