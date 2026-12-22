import { LockButton } from './LockButton'
import type { Item } from '../../shared/inventory'
import { pieceName } from '../../engines/styling'
import { productCard } from '../features/collection'
import type { Draft, resolveOutfit } from '../stores/outfit'
import { ProductCardContent, ProductSwatches } from './ProductCards'

export function PlaygroundCardContent({ p, index }: { p: Item; index: number }) {
  return <ProductCardContent card={productCard({ p, i: index, j: -1, d: 0, matches: [] })} compact={false} />
}

interface SelectedPieceProps {
  piece: ReturnType<typeof resolveOutfit>[number]
  draft: Draft
  compact?: boolean
  replacing?: boolean
  change?: (draft: Draft) => void
  swap?: () => void
}
export function SelectedPiece({ piece, draft, compact, replacing, change, swap }: SelectedPieceProps) {
  const { uid, p, index, locked } = piece
  const name = pieceName(p)
  return (
    <article className={replacing ? 'card replacing' : 'card'}>
      {compact ? (
        <div className="compactPiece">
          <ProductSwatches p={p} />
          {name}
        </div>
      ) : (
        <PlaygroundCardContent p={p} index={index} />
      )}
      {change && (
        <div className="lookActions pieceTools">
          <LockButton
            name={name}
            locked={!!locked}
            onClick={() => change(draft.map((d) => (d.uid === uid ? { uid, locked: !locked } : d)))}
          />
          {!locked && (
            <>
              {swap && (
                <button aria-label={'Swap ' + name} onClick={swap}>
                  Swap
                </button>
              )}
              <button
                aria-label={'Remove ' + name}
                onClick={() => change(draft.filter((d) => d.uid !== uid))}
              >
                ×
              </button>
            </>
          )}
        </div>
      )}
    </article>
  )
}
