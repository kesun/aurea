import type { ReactNode } from 'react'
import type { View } from '../stores/navigation'
import { ViewIcon } from './ViewIcon'
import './empty.css'

export function EmptyState({
  view,
  title,
  children,
  action,
}: {
  view: View
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="emptyState">
      <div className="emptyEmblem" aria-hidden="true">
        <ViewIcon view={view} />
      </div>
      <div role="status">
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      {action}
    </div>
  )
}
