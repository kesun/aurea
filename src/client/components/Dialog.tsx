import { useRef, type ComponentPropsWithRef, type MouseEvent } from 'react'
import { useConnection } from '../stores/connection'

function outside(event: MouseEvent<HTMLDialogElement>) {
  if (event.currentTarget !== event.target) return false
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}
export function Dialog(props: ComponentPropsWithRef<'dialog'>) {
  const pointer = useRef<number | null>(null)
  return (
    <dialog
      {...props}
      onPointerDown={(e) => {
        pointer.current = e.isPrimary && e.button === 0 && outside(e) ? e.pointerId : null
      }}
      onPointerCancel={() => {
        pointer.current = null
      }}
      onClick={(e) => {
        const id = pointer.current
        pointer.current = null
        const clickId = (e.nativeEvent as PointerEvent).pointerId
        if (
          id !== null &&
          (clickId == null || clickId === id) &&
          outside(e) &&
          !useConnection.getState().busy &&
          e.currentTarget.open
        )
          e.currentTarget.close()
      }}
    />
  )
}
