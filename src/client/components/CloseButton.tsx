export function CloseButton() {
  return (
    <button
      type="button"
      className="right"
      autoFocus
      onClick={(event) => event.currentTarget.closest('dialog')?.close()}
    >
      Close
    </button>
  )
}
