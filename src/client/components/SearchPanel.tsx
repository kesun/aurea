import { useState, type ReactNode } from 'react'
type Props = { hair?: boolean; activeLabel: string; reset: () => void; tools: ReactNode; children: ReactNode }
export function SearchPanel({ hair, activeLabel, reset, tools, children }: Props) {
  const key = hair ? 'aurea-hair-search-open' : 'aurea-search-open'
  const panel = hair ? 'hairPanel' : 'filterPanel'
  const [expanded, setExpanded] = useState(() => {
    try {
      return localStorage.getItem(key) !== 'false'
    } catch {
      return true
    }
  })
  function toggleFilters() {
    setExpanded(!expanded)
    try {
      localStorage.setItem(key, String(!expanded))
    } catch {}
  }

  return (
    <>
      <div className="searchBar">
        <button
          id={hair ? 'hairToggle' : 'filterToggle'}
          type="button"
          aria-controls={panel}
          aria-expanded={expanded}
          onClick={toggleFilters}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6" />
            <path d="M12 12L18 18" />
          </svg>
          <span className="filterLabel">{'Search & filters'}</span>
          <span id={hair ? 'hairActive' : 'activeFilters'}>{activeLabel}</span>
          <svg width="13" height="8" aria-hidden="true">
            <path d="M1 1L6.5 6.5L12 1" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
        <button
          id={hair ? 'hairClear' : 'clearFilters'}
          type="button"
          hidden={expanded || !activeLabel}
          onClick={reset}
        >
          Clear all
        </button>
        {tools}
      </div>
      <section className="panel" id={panel} hidden={!expanded}>
        {children}
      </section>
    </>
  )
}
