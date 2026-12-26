import { useState } from 'react'
import { z } from 'zod'
import { canvasSchema, updateCanvas, validateLook, type Canvas } from '../stores/atelier'
import { wardrobeChoices, resolveOutfit } from '../stores/outfit'
import { useLook } from '../stores/look'
import { pickResolver } from '../features/choices'
import { switchView } from '../features/navigation'
import { hairCatalogue } from '../../domain/hairstyles'
import { coverOf, type Item } from '../../shared/inventory'
import { gridPhoto } from '../features/catalog'
import { Portrait } from './HairstyleDialog'
import { pieceName } from '../../engines/styling'
const storageKey = 'aurea-lookbook'
const entries = z.array(z.object({ id: z.string(), name: z.string(), look: canvasSchema }))
function read() {
  return entries.parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]'))
}
export function saveLook(look: Canvas) {
  try {
    const saved = read()
    const name = 'Look ' + (saved.length + 1) + ' · ' + new Date().toLocaleDateString()
    localStorage.setItem(
      storageKey,
      JSON.stringify([{ id: crypto.getRandomValues(new Uint32Array(4)).join('-'), name, look }, ...saved]),
    )
    return 'Saved in Lookbook on this device.'
  } catch {
    return 'Could not save this look. Check browser storage.'
  }
}
export function Lookbook({ items }: { items: Item[] }) {
  const [saved, setSaved] = useState(() => {
    try {
      return read()
    } catch {
      return null
    }
  })
  const [error, setError] = useState('')
  const rows = useLook((s) => s.playRows)
  const stock = wardrobeChoices(items)
  const valid = validateLook(items, new Set(stock.map((p) => p.uid)), pickResolver(rows))
  function update(id: string, name?: string) {
    try {
      const next = read().flatMap((entry) => (entry.id !== id ? [entry] : name ? [{ ...entry, name }] : []))
      localStorage.setItem(storageKey, JSON.stringify(next))
      setSaved(next)
      setError('')
    } catch {
      setError('Could not update Lookbook. Check browser storage.')
    }
  }
  return (
    <section id="savedLooks">
      <p>Saved in this browser on this device. Looks use your current inventory.</p>
      {!saved ? (
        <p>Could not read Lookbook.</p>
      ) : !saved.length ? (
        <div className="lookBar">
          <h2>Your first look</h2>
          <p>Build a look in Studio, then use Save look to keep it here.</p>
          <button onClick={() => switchView('atelierStudio')}>Open Studio</button>
        </div>
      ) : null}
      {error && <p role="alert">{error}</p>}
      <div className="savedGrid">
        {saved?.map((entry) => {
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
                  onClick={() => {
                    const name = window.prompt('Name this look', entry.name)?.trim()
                    if (name) update(entry.id, name)
                  }}
                >
                  Rename
                </button>
                <button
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
