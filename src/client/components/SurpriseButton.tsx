export function SurpriseButton({
  id,
  controls,
  open,
  disabled,
  toggle,
}: {
  id: string
  controls: string
  open: boolean
  disabled: boolean
  toggle: () => void
}) {
  return (
    <button
      id={id}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      disabled={disabled}
      onClick={toggle}
    >
      <span aria-hidden="true">✦</span> Surprise me
    </button>
  )
}
