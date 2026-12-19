import { $ } from './controls.ts'
import { session } from './session.ts'

function outsideDialog(dialog: HTMLDialogElement, event: MouseEvent) {
  const b = dialog.getBoundingClientRect()
  return (
    event.target === dialog &&
    (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom)
  )
}
export function bindDialogs(signal: AbortSignal) {
  for (const id of [
    'editor',
    'back',
    'review',
    'shadePhoto',
    'usedArchive',
    'overview',
    'setView',
    'batchDialog',
    'hairDialog',
  ] as const) {
    const dialog = $(id)
    let outsidePointer: number | null = null
    dialog.onpointerdown = (e) => {
      outsidePointer = e.isPrimary && e.button === 0 && outsideDialog(dialog, e) ? e.pointerId : null
    }
    dialog.onpointercancel = () => {
      outsidePointer = null
    }
    dialog.onclick = (e) => {
      const dismiss =
        outsidePointer !== null &&
        (e.pointerId == null || e.pointerId === outsidePointer) &&
        outsideDialog(dialog, e)
      outsidePointer = null
      if (dismiss && dialog.open && !session.busy) dialog.close()
    }
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    const updateTopButton = () => {
      $('toTop').inert = window.scrollY < 250
    }
    window.addEventListener('scroll', updateTopButton, { passive: true, signal })
    updateTopButton()
    $('toTop').onclick = () =>
      window.scrollTo({
        top: 0,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }
}
