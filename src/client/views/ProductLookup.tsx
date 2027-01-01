import { useMemo, useState } from 'react'
import {
  labelCodes,
  lookupQuery,
  matchesCode,
  type ProductMatch,
  type LookupQuery,
} from '../../domain/identification'
import { useInventory } from '../api/library'
import { useEditorDraft } from '../stores/editor'

export function ProductLookup({ report, digest }: { report: string; digest: string }) {
  const codes = useMemo(() => labelCodes(report), [report])
  const brand = useEditorDraft((s) => s.brand)
  const [barcode, setBarcode] = useState(codes.barcode)
  const [style, setStyle] = useState(codes.style)
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const items = useInventory((s) => s?.items)
  const queries = useMemo(() => {
    const list: LookupQuery[] = []
    for (const candidate of [{ barcode: barcode.replace(/[\s-]/g, '') }, { style, brand }]) {
      const parsed = lookupQuery.safeParse(candidate)
      if (parsed.success) list.push(parsed.data)
    }
    return list
  }, [barcode, style, brand])
  const local = useMemo(() => {
    if (!open || !queries.length) return []
    return (items ?? [])
      .flatMap((p) => {
        if (p.collection !== 'fashion' || !p.capture || p.capture.digest === digest || !p.name) return []
        const identified = { ...labelCodes(p.capture.report), brand: p.brand }
        const query = queries.find((q) => matchesCode(q, identified))
        return query
          ? [
              {
                brand: p.brand,
                name: p.name,
                ...('barcode' in query ? { size: p.size, colour: p.colourLabel } : {}),
              },
            ]
          : []
      })
      .slice(0, 5)
  }, [items, queries, open, digest])
  function apply(match: ProductMatch) {
    const current = useEditorDraft.getState()
    useEditorDraft.setState({
      name: match.name,
      brand: current.brand || match.brand,
      itemSize: current.itemSize || match.size || '',
      colourLabel: current.colourLabel || match.colour || '',
    })
    setNotice('Name applied. Review the fields before saving.')
  }
  return (
    <details className="entryDetails productLookup" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        Identify product{codes.barcode || codes.style ? ' · ' + (codes.barcode || codes.style) : ''}
      </summary>
      <div className="row">
        <label>
          Barcode
          <input
            inputMode="numeric"
            value={barcode}
            maxLength={30}
            onChange={(e) => setBarcode(e.target.value)}
          />
        </label>
        <label>
          Style code
          <input value={style} maxLength={40} onChange={(e) => setStyle(e.target.value)} />
        </label>
      </div>
      <small>Check the label before searching. Edits here apply to this search only.</small>
      {barcode && !queries.some((q) => 'barcode' in q) && <p>Check the barcode digits and check digit.</p>}
      {style && !queries.some((q) => 'style' in q) && (
        <p>Enter the brand below and a style code with at least three characters including a digit.</p>
      )}
      {local.length > 0 && (
        <>
          <h4>In your wardrobe</h4>
          <Matches matches={local} apply={apply} />
        </>
      )}
      {queries.length > 0 && (
        <p>Online searches send only the selected barcode or brand and style code to UPCitemdb.</p>
      )}
      {queries.map((query) => (
        <OnlineMatch key={JSON.stringify(query)} query={query} apply={apply} />
      ))}
      <div role="status">{notice}</div>
    </details>
  )
}
type Apply = (m: ProductMatch) => void
function Matches({ matches, apply }: { matches: ProductMatch[]; apply: Apply }) {
  return (
    <>
      {matches.map((m, i) => (
        <div className="lookupMatch" key={i}>
          <strong>{m.name}</strong>
          <div>{[m.brand, m.size, m.colour].filter(Boolean).join(' · ')}</div>
          <button type="button" onClick={() => apply(m)}>
            Use name and fill blanks
          </button>
        </div>
      ))}
    </>
  )
}
function OnlineMatch({ query, apply }: { query: LookupQuery; apply: Apply }) {
  const [matches, setMatches] = useState<ProductMatch[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  async function search() {
    setBusy(true)
    setStatus('Searching…')
    setMatches([])
    try {
      const response = await fetch('/api/product-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query),
        signal: AbortSignal.timeout(9000),
      })
      if (!response.ok) throw Error()
      const result: ProductMatch[] = await response.json()
      setMatches(result)
      setStatus(result.length ? 'Check the match against your label.' : 'No exact match found.')
    } catch {
      setStatus('Lookup unavailable. Try later or continue entering details manually.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <button type="button" onClick={search} disabled={busy}>
        Search {'barcode' in query ? 'barcode' : query.brand + ' ' + query.style}
      </button>
      <div role="status">{status}</div>
      <Matches matches={matches} apply={apply} />
    </div>
  )
}
