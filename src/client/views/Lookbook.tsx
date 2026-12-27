import { EmptyState } from '../components/EmptyState'
import { writeLookbook } from '../features/sync'
import { useConnection, isReadOnly } from '../stores/connection'
import { freshID } from '../features/identity'
import { updateCanvas, validateLook, type Canvas } from '../stores/atelier'
import { wardrobeChoices, resolveOutfit } from '../stores/outfit'
import { useLook } from '../stores/look'
import { pickResolver } from '../features/choices'
import { switchView } from '../features/navigation'
import { hairCatalogue } from '../../domain/hairstyles'
import { coverOf, canvasSchema, type Inventory } from '../../shared/inventory'
import { gridPhoto } from '../features/catalog'
import { Portrait } from './HairstyleDialog'
import { pieceName } from '../../engines/styling'
export async function saveLook(look: Canvas, inventory: Inventory) {
  const parsed = canvasSchema.safeParse(look)
  if (!parsed.success) return 'Could not save this look. Check the selected items.'
  const saved = inventory.lookbook ?? []
  const name = 'Look ' + (saved.length + 1) + ' · ' + new Date().toLocaleDateString()
  return (await writeLookbook(inventory, [{ id: freshID(), name, look: parsed.data }, ...saved]))
    ? 'Saved in Lookbook.'
    : 'Look not saved.'
}
export function Lookbook({ inventory }: { inventory: Inventory }) {
  const { items, lookbook: saved = [] } = inventory
  const disabled = useConnection((s) => isReadOnly(s) || !!s.busy)
  const rows = useLook((s) => s.playRows)
  const stock = wardrobeChoices(items)
  const valid = validateLook(items, new Set(stock.map((p) => p.uid)), pickResolver(rows))
  function update(id: string, name?: string) {
    const next = saved.flatMap((entry) => (entry.id !== id ? [entry] : name ? [{ ...entry, name }] : []))
    void writeLookbook(inventory, next)
  }
  return (
    <section id="savedLooks">
      <p>Saved looks sync across your devices. Studio drafts stay on this device.</p>
      {!saved.length ? (
        <EmptyState
          view="lookbook"
          title="Your first look"
          action={<button onClick={() => switchView('atelierStudio')}>Open Studio</button>}
        >
          Build a look in Studio, then choose Save look to keep it here.
        </EmptyState>
      ) : null}

      <div className="savedGrid">
        {saved.map((entry) => {
          const look = valid(entry.look)
          const hair = hairCatalogue.find((h) => h.id === look.hair)
          const pieces = resolveOutfit(stock, look.outfit).map((d) => d.p)
          const scent = items.find((p) => p.uid === look.fragrance)
          const missing =
            look.outfit.length !== entry.look.outfit.length ||
            look.makeup.length !== entry.look.makeup.length ||
            look.fragrance !== entry.look.fragrance ||
            look.hair !== entry.look.hair
          return (
            <article key={entry.id} className="lookBar">
              <h3>{entry.name}</h3>
              <div className="savedPhotos">
                {hair && <Portrait h={hair} />}
                {[...pieces, ...(scent ? [scent] : [])].map((p) =>
                  coverOf(p) ? (
                    <img key={p.uid} src={gridPhoto(coverOf(p))} alt={pieceName(p)} />
                  ) : (
                    <span key={p.uid}>{pieceName(p)}</span>
                  ),
                )}
              </div>
              <div className="storyPans">
                {look.makeup.map((x) => (
                  <i key={x.key} title={x.name} style={{ background: x.c ?? 'ivory' }} />
                ))}
              </div>
              {missing && <p>Unavailable pieces will be left out when opened.</p>}
              <div className="lookActions">
                <button
                  onClick={() => {
                    updateCanvas(look)
                    switchView('atelierStudio')
                  }}
                >
                  Open in Studio
                </button>
                <button
                  disabled={disabled}
                  onClick={() => {
                    const name = window.prompt('Name this look', entry.name)?.trim()
                    if (name) update(entry.id, name)
                  }}
                >
                  Rename
                </button>
                <button
                  disabled={disabled}
                  onClick={() => {
                    if (window.confirm('Remove ' + entry.name + ' from Lookbook?')) update(entry.id)
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
