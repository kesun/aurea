import { RemoveIcon } from './RemoveIcon'
import { LockButton } from './LockButton'
import type { Item } from '../../shared/inventory'
import { pieceName } from '../../engines/styling'
import { productCard } from '../features/collection'
import type { Draft, resolveOutfit } from '../stores/outfit'
import { ProductCardContent } from './ProductCards'

export function PlaygroundCardContent({ p, index }: { p: Item; index: number }) {
  return <ProductCardContent card={productCard({ p, i: index, j: -1, d: 0, matches: [] })} compact={false} />
}

interface SelectedPieceProps {
  piece: ReturnType<typeof resolveOutfit>[number]
  draft: Draft
  replacing?: boolean
  change?: (draft: Draft) => void
  swap?: () => void
}
export function SelectedPiece({ piece, draft, replacing, change, swap }: SelectedPieceProps) {
  const { uid, p, index, locked } = piece
  const name = pieceName(p)
  return (
    <article className={replacing ? 'card replacing' : 'card'}>
      <PlaygroundCardContent p={p} index={index} />
      {change && (
        <div className="lookActions pieceTools roundTools">
          <LockButton
            name={name}
            locked={!!locked}
            onClick={() => change(draft.map((d) => (d.uid === uid ? { uid, locked: !locked } : d)))}
          />
          {!locked && (
            <>
              {swap && (
                <button title={'Swap ' + name} aria-label={'Swap ' + name} onClick={swap}>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h14l-4-4M17 14H3l4 4" />
                  </svg>
                </button>
              )}
              <button
                title={'Remove ' + name}
                aria-label={'Remove ' + name}
                onClick={() => change(draft.filter((d) => d.uid !== uid))}
              >
                <RemoveIcon />
              </button>
            </>
          )}
        </div>
      )}
    </article>
  )
}
