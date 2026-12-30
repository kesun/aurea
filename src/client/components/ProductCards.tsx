import { useCardVisibility } from './useCardVisibility'
import { cardPhoto, coverOf } from '../../shared/inventory.ts'
import { selectionId } from '../stores/selection.ts'
import { useState, type CSSProperties } from 'react'
import { type CardData } from '../stores/results.ts'
import { productDetail, isClear, surfaceFinish, usesPans, settingKind } from '../../domain/products.ts'
import { reflectiveFinishes } from '../../domain/makeupGuide.ts'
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
export function Photo({ src, original, rotated }: { src: string; original: string; rotated?: boolean }) {
  const [url, setUrl] = useState(src)
  const [state, setState] = useState('photoPending')
  if (!url) return <span className="photoMissing">Photo unavailable</span>
  return (
    <>
      <img
        className={state}
        style={rotated ? { rotate: '180deg' } : undefined}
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
    return <Photo key={src} src={src} original={original} rotated={p.photos[0].cardRotated} />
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
type InfoProps = Pick<CardData, 'labels' | 'set'> & { p: CardData['row']['p']; matches?: number[] }
function Details({ p, set }: Pick<InfoProps, 'p' | 'set'>) {
  if (p.collection === 'fashion')
    return (
      <>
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
  const detail = productDetail(p)
  return detail ? <small>{detail}</small> : null
}

export function ProductSwatches({ p, matches = [] }: Pick<InfoProps, 'p' | 'matches'>) {
  const clear = isClear(p)
  const colours =
    p.collection === 'fashion'
      ? p.colours
      : matches.length
        ? matches.map((i) => p.shades[i].c)
        : p.shades.map((s) => s.c)
  if (!clear && !colours?.length) return null
  return (
    <div className="productSwatches">
      {matches.length > 0 && (
        <b>
          {matches.length}
          {matches.length === 1 ? ' match' : ' matches'}
        </b>
      )}
      {clear ? (
        <i
          className="lookChip clearChip"
          role="img"
          aria-label="Clear / colourless"
          title="Clear / colourless"
        >
          <Crystal finish={surfaceFinish(p)} />
        </i>
      ) : (
        colours?.map((c, i) => (
          <i key={i} role="img" aria-label={colourFamily(c) + ' ' + c} style={{ backgroundColor: c }} />
        ))
      )}
    </div>
  )
}

export function ProductInfo({ p, labels: { line, title, heading, caption }, matches, set }: InfoProps) {
  return (
    <>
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

      <Details p={p} set={set} />
      {p.archivedAt && (
        <small>
          Archived{' '}
          {new Date(p.archivedAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </small>
      )}
      <ProductSwatches p={p} matches={matches} />
    </>
  )
}

export function ProductCardContent({ card, compact }: { card: CardData; compact: boolean }) {
  const {
    row: { p, s, i },
  } = card
  return (
    <>
      {isClear(p) && !coverOf(p) ? (
        <div className="art clearChip">
          <Crystal finish={surfaceFinish(p)} />
        </div>
      ) : (
        <div
          className="art"
          style={
            {
              '--c': s?.c || 'transparent',
              '--bg': [
                'light-dark(#f6dee6,#462837)',
                'light-dark(#fae7dc,#402b2d)',
                'light-dark(#ece1ef,#31283e)',
                'light-dark(#f4e8de,#382c29)',
              ][i % 4],
            } as CSSProperties
          }
        >
          <Artwork card={card} compact={compact} />
        </div>
      )}
      <div className="info">
        <CardDivider />
        <ProductInfo p={p} labels={card.labels} matches={card.row.matches} set={card.set} />
      </div>
    </>
  )
}

interface GridProps {
  cards: CardData[]
  compact: boolean
  selected?: Set<string>
  activate?: (row: CardData['row'], set?: boolean) => void
}
function ProductButton({
  card,
  i,
  compact,
  selected,
  activate,
  windowed,
}: Omit<GridProps, 'cards'> & { card: CardData; i: number; windowed: boolean }) {
  const { ref, mounted, height } = useCardVisibility(windowed, i)
  return (
    <button
      className="card"
      data-row={i}
      ref={ref}
      aria-pressed={selected?.has(selectionId(card.row.p))}
      onClick={(e) => activate?.(card.row, !!(e.target as HTMLElement).closest('.setBadge'))}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).matches('.setBadge') && ['Enter', ' '].includes(e.key)) {
          e.preventDefault()
          activate?.(card.row, true)
        }
      }}
      aria-label={mounted ? undefined : card.label}
      style={!mounted && !compact ? { height: height ?? 320 } : undefined}
    >
      {mounted && <ProductCardContent card={card} compact={compact} />}
    </button>
  )
}
export function ProductCards({ cards, ...props }: GridProps) {
  return cards.map((card, i) => (
    <ProductButton key={card.row.p.uid ?? i} card={card} i={i} windowed={cards.length >= 24} {...props} />
  ))
}
export function CardDivider() {
  return (
    <svg className="cardDivider" viewBox="-54 -24 108 48" aria-hidden="true">
      <use href="#diamondDivider" />
    </svg>
  )
}
