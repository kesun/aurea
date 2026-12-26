export function StylePreferencesButton({
  controls,
  open,
  disabled = false,
  toggle,
}: {
  controls: string
  open: boolean
  disabled?: boolean
  toggle: () => void
}) {
  return (
    <button
      type="button"
      className="stylePreferences"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      disabled={disabled}
      onClick={toggle}
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d="M2 5h16M2 15h16" />
        <path fill="#ffcf86" strokeLinejoin="round" d="M7 1.5 10 5 7 8.5 4 5ZM13 11.5 16 15 13 18.5 10 15Z" />
      </svg>
      Style preferences
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
        <path
          d="M1.5 4 6 8.5 10.5 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
