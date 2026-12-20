import { cardPhoto, coverOf } from '../../shared/inventory.ts'
import { selectionId } from '../stores/selection.ts'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { type CardData } from '../stores/results.ts'
import { isClear, surfaceFinish, usesPans, settingKind } from '../../domain/products.ts'
import { reflectiveFinishes } from '../../engines/makeup.ts'
import { colourFamily } from '../../engines/colour.ts'
import { seasonLabel } from '../features/collectionSelectors.ts'

export function FinishIcon({ finish }: { finish: string }) {
  if (!reflectiveFinishes.includes(finish)) return null
  return (
    <svg
      className="finishIcon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="#744333"
      strokeWidth="1.25"
      strokeLinejoin="round"
    >
      <use href={'#finish' + finish} />
    </svg>
  )
}
export function WardrobeArt({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      width="55%"
      height="55%"
      viewBox="0 0 90 90"
      fill="#fff8ef99"
      stroke="#aa7159"
      strokeWidth="2.2"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}
export function Crystal({ finish }: { finish: string }) {
  return (
    <>
      <svg viewBox="0 0 32 32" preserveAspectRatio="none" aria-hidden="true">
        <use href="#clearCrystal" />
      </svg>
      <FinishIcon finish={finish} />
    </>
  )
}
function Photo({ src, original }: { src: string; original: string }) {
  const [url, setUrl] = useState(src)
  const [state, setState] = useState('photoPending')
  if (!url) return <span className="photoMissing">Photo unavailable</span>
  return (
    <>
      <img
        className={state}
        loading="lazy"
        decoding="async"
        alt="Product"
        src={url}
        onLoad={(e) => {
          const img = e.currentTarget
          setState(img.naturalHeight > img.naturalWidth * 1.1 ? 'portrait' : '')
        }}
        onError={() => setUrl(url === original ? '' : original)}
      />
      {state === 'photoPending' && <span className="photoSheen" aria-hidden="true" />}
    </>
  )
}
function Artwork({ card, compact }: { card: CardData; compact: boolean }) {
  const { p, s, matches } = card.row
  const original = cardPhoto(p)
  if (
    (p.kind === 'Fragrances' && !coverOf(p)) ||
    (!original &&
      !s &&
      (['Eyebrow', 'Mascara'].includes(p.kind) || (p.kind === settingKind && /spray/i.test(p.format || ''))))
  )
    return <div className="bottle" aria-hidden="true" />
  if (original) {
    const src = original.replace(/^\/photo\/([a-f0-9]{64})$/, '/thumb/' + (compact ? 400 : 600) + '/$1')
    return <Photo key={src} src={src} original={original} />
  }
  if (card.fashion) return <WardrobeArt path={card.shape} />
  if (!s) return <div className="pan blush" style={{ '--c': 'var(--nacre)' } as CSSProperties} />
  if (!usesPans(p.kind, p.format) && !(p.kind === 'Lip' && (!p.format || p.format === 'Lipstick')))
    return <div className="shadeDisc" style={{ '--c': s.c } as CSSProperties} />
  const shades = p.shades.slice(0, 12)
  if (shades.length === 1 || p.kind === 'Lip')
    return (
      <div className={p.kind === 'Lip' ? 'pan lip' : 'pan blush'} style={{ '--c': s.c } as CSSProperties} />
    )
  const cols = Math.min(4, shades.length)
  const w = Math.min(37, Math.floor(134 / Math.ceil(shades.length / cols)) - 6)
  return (
    <div className="case" style={{ gridTemplateColumns: 'repeat(' + cols + ',' + w + 'px)' }}>
      {shades.map((x, i) => (
        <div
          key={i}
          className={reflectiveFinishes.includes(x.f) ? 'pan shine' : 'pan'}
          style={
            {
              height: w,
              '--c': x.c,
              outline: matches.includes(i) ? '2px solid white' : undefined,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
function Details({ card }: { card: CardData }) {
  const { p, matches } = card.row
  const set = card.set
  if (card.fashion)
    return (
      <>
        {p.colours?.map((c, i) => (
          <i key={i} className="wardSwatch" style={{ background: c }} />
        ))}
        <small>
          {[p.size, p.material, seasonLabel(p), p.wearState, (p.quantity ?? 0) > 1 ? '× ' + p.quantity : '']
            .filter(Boolean)
            .join(' · ')}
        </small>
        {set && (
          <span role="button" tabIndex={0} className="setBadge" aria-label={'View set ' + set.name}>
            <svg
              width="22"
              height="14"
              viewBox="0 0 22 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="7" cy="7" r="5" />
              <circle cx="15" cy="7" r="5" />
            </svg>
            <span>{set.name}</span> · {set.count}
          </span>
        )}
      </>
    )
  if (p.kind === 'Fragrances')
    return (
      <small>
        {[
          p.detail,
          p.volume && p.volume + ' ml',
          p.remaining !== '' && p.remaining != null ? p.remaining + '% left' : '',
        ]
          .filter(Boolean)
          .join(' / ')}
      </small>
    )
  const indices = matches.length ? matches : p.shades.map((_, i) => i)
  return (
    <>
      {(!p.shades.length || p.kind === 'Mascara') && p.detail && <small>{p.detail}</small>}
      <div className="matches">
        {isClear(p) ? (
          <i
            className="lookChip clearChip"
            role="img"
            aria-label="Clear / colourless"
            title="Clear / colourless"
          >
            <Crystal finish={surfaceFinish(p)} />
          </i>
        ) : (
          <>
            {matches.length > 0 && (
              <b>
                {matches.length}
                {matches.length === 1 ? ' match' : ' matches'}
              </b>
            )}
            {indices.map((i) => {
              const c = p.shades[i].c
              return (
                <i
                  key={i}
                  role="img"
                  aria-label={colourFamily(c) + ' ' + c}
                  style={{ '--swatch': c } as CSSProperties}
                />
              )
            })}
          </>
        )}
      </div>
    </>
  )
}
function Content({ card, compact, measuring }: { card: CardData; compact: boolean; measuring: boolean }) {
  const {
    row: { p, s, i },
    labels: { line, title, heading, caption },
  } = card
  return (
    <>
      {measuring ? (
        <div className="art" />
      ) : isClear(p) && !coverOf(p) ? (
        <div className="art clearChip">
          <Crystal finish={surfaceFinish(p)} />
        </div>
      ) : (
        <div
          className="art"
          style={
            {
              '--c': s?.c || 'transparent',
              '--bg': ['#f6dee6', '#fae7dc', '#ece1ef', '#f4e8de'][i % 4],
            } as CSSProperties
          }
        >
          <Artwork card={card} compact={compact} />
        </div>
      )}
      <div className="info">
        <svg className="cardDivider" viewBox="-54 -24 108 48" aria-hidden="true">
          <use href="#diamondDivider" />
        </svg>
        <div className="cardLabel" title={title}>
          <div className="brand">{line}</div>
          <h3>
            <span>{heading}</span>
            {p.colourLabel && <span className="productCode">{p.colourLabel}</span>}
          </h3>
          {caption.map((text, i) => (
            <div key={i} className="cardType">
              {text}
            </div>
          ))}
        </div>
        <Details card={card} />
      </div>
    </>
  )
}

// Keep focusable buttons in grid order. Measure labels before loading photos,
// then mount artwork only within the viewport and its overscan margin.
export function ProductCards({
  cards,
  compact,
  selected,
  activate,
}: {
  cards: CardData[]
  compact: boolean
  selected?: Set<string>
  activate?: (row: CardData['row'], set?: boolean) => void
}) {
  const virtual =
    cards.length >= 24 && typeof IntersectionObserver !== 'undefined' && typeof ResizeObserver !== 'undefined'
  const nodes = useRef(new Map<number, HTMLButtonElement>())
  const [visible, setVisible] = useState(new Set<number>())
  const [layout, setLayout] = useState<{ cards: CardData[]; heights: number[] } | null>(null)
  const measuring = virtual && !compact && layout?.cards !== cards
  useLayoutEffect(() => {
    if (!virtual) return
    const grid = nodes.current.get(0)!.parentElement!
    let width = grid.clientWidth
    let active = true
    const resize = new ResizeObserver(() => {
      if (grid.clientWidth && grid.clientWidth !== width) {
        width = grid.clientWidth
        setLayout(null)
      }
    })
    resize.observe(grid)
    if (document.fonts?.status === 'loading')
      document.fonts.ready.then(() => {
        if (active) setLayout(null)
      })
    const observer = new IntersectionObserver(
      (entries) => {
        if (!active) return
        setVisible((old) => {
          const next = new Set(old)
          for (const entry of entries) {
            const i = Number((entry.target as HTMLElement).dataset.row)
            if (entry.isIntersecting) next.add(i)
            else next.delete(i)
          }
          return next
        })
      },
      { rootMargin: Math.max(550, Math.round(innerHeight * 0.85)) + 'px 0px' },
    )
    nodes.current.forEach((node) => observer.observe(node))
    return () => {
      active = false
      observer.disconnect()
      resize.disconnect()
    }
  }, [cards, virtual])
  useLayoutEffect(() => {
    if (measuring)
      setLayout({ cards, heights: cards.map((_, i) => nodes.current.get(i)!.getBoundingClientRect().height) })
  }, [cards, measuring])
  return cards.map((card, i) => {
    const mounted = !virtual || visible.has(i)
    return (
      <button
        className="card"
        data-row={i}
        key={card.row.p.uid ?? i}
        ref={(node) => {
          if (node) nodes.current.set(i, node)
          else nodes.current.delete(i)
        }}
        aria-pressed={selected?.has(selectionId(card.row.p))}
        onClick={(e) => activate?.(card.row, !!(e.target as HTMLElement).closest('.setBadge'))}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).matches('.setBadge') && ['Enter', ' '].includes(e.key)) {
            e.preventDefault()
            activate?.(card.row, true)
          }
        }}
        aria-label={mounted ? undefined : card.label}
        style={
          measuring
            ? { alignSelf: 'start' }
            : virtual && !compact
              ? { minHeight: layout?.heights[i] }
              : undefined
        }
      >
        {(mounted || measuring) && <Content card={card} compact={compact} measuring={measuring} />}
      </button>
    )
  })
}
