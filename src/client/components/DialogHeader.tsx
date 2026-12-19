import type { ReactNode } from 'react'
import { CloseButton } from './CloseButton'
export function DialogHeader({
  id,
  title,
  children,
  closeId,
}: {
  id: string
  title?: string
  children?: ReactNode
  closeId?: string
}) {
  return (
    <div className="row editorHeader">
      <h2 id={id}>{title}</h2>
      {children}
      {closeId ? (
        <button type="button" className="right" id={closeId}>
          Close
        </button>
      ) : (
        <CloseButton />
      )}
    </div>
  )
}
