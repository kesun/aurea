import { useMemo } from 'react'
import { recentValues, matchingProducts } from '../features/suggestions'
import { applyProductDetails } from '../features/editor'
import { restock } from '../features/saveProduct'
import { stockLabel } from '../features/stock'
import { useEditorDraft } from '../stores/editor'
import { useShades } from '../stores/shades'

export function RecentValues({ field }: { field: 'brand' | 'place' }) {
  const values = useMemo(() => recentValues(field), [field])
  const value = useEditorDraft((s) => s[field])
  if (value || !values.length) return null
  return (
    <div
      className="entryChips"
      role="group"
      aria-label={field === 'brand' ? 'Recent brands' : 'Recent locations'}
    >
      {values.map((v) => (
        <button
          key={v}
          type="button"
          title={v}
          onClick={() =>
            useEditorDraft.setState(field === 'brand' ? { brand: v } : { place: v, placePicked: true })
          }
        >
          {v}
        </button>
      ))}
    </div>
  )
}

export function ProductMatches({ fashion, uploading }: { fashion: boolean; uploading: boolean }) {
  const d = useEditorDraft()
  const matches = matchingProducts(d)
  const sampled = useShades((s) => !!s.rows.length || !!s.tiers.length)
  if (!matches) return null
  const { same, list, p, unique } = matches
  const details = [
    p.series,
    p.kind,
    p.format,
    p.colourLabel,
    p.size,
    p.volume && p.volume + ' ml',
    p.place,
    stockLabel(p),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <section className="entryMatch">
      <strong>
        {same.length ? 'Possible duplicate' : 'Matching name'}
        {list.length > 1 ? ' (' + list.length + ')' : ''}
      </strong>
      <div>
        {p.archivedAt ? 'Archived · ' : ''}
        {details}
      </div>
      <div className="entryChips">
        {!d.existing && !sampled && (
          <button type="button" disabled={uploading} onClick={() => applyProductDetails(p)}>
            Use these details
          </button>
        )}
        {unique &&
          !d.existing &&
          !d.batch &&
          !fashion &&
          (p.archivedAt ? (
            <button type="button" disabled={uploading} onClick={() => restock(p, 'restore')}>
              Restore product
            </button>
          ) : (
            <>
              <button type="button" disabled={uploading} onClick={() => restock(p, 'backupCount')}>
                + Backup
              </button>
              <button type="button" disabled={uploading} onClick={() => restock(p, 'refillCount')}>
                + Refill
              </button>
            </>
          ))}
      </div>
      {same.length > 0 && <small>Save to create a separate item.</small>}
    </section>
  )
}
