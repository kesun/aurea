import { useRef, useEffect } from 'react'
import { useEditorDraft } from '../stores/editor'
import { useShades } from '../stores/shades'
import { loadBatchPhoto, startBatch, usePausedImports, resumeBatch } from '../features/photoBatch'
import { selectTier } from '../features/photos'

function NextImage({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img alt="" ref={ref} decoding="async" />
}
export function PhotoBatch({ fashion }: { fashion: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const { batch, cover, kind, colourless } = useEditorDraft()
  const { tier, tiers, rows, uploading, choosing } = useShades()
  const world = fashion ? 'fashion' : 'beauty'
  const paused = usePausedImports((s) => s[world])
  const single = kind === 'Fragrances' || colourless
  const empty = !cover && !tiers.length
  if (!batch) {
    if (!empty || uploading || rows.length) return null
    if (paused)
      return (
        <div className="batchStart">
          <button type="button" onClick={resumeBatch}>
            Resume photo batch
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirm('Discard the paused draft and remaining photos? Saved items will stay.'))
                usePausedImports.setState({ [world]: undefined })
            }}
          >
            Discard batch
          </button>
        </div>
      )
    return (
      <div className="batchStart">
        <button type="button" onClick={() => input.current?.click()}>
          Import photos
        </button>
        <small>Choose or paste photos. Group them as you go.</small>
        <input
          hidden
          ref={input}
          id="batchFiles"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => startBatch(Array.from(e.target.files ?? []))}
        />
      </div>
    )
  }
  const { processed, grouped, files, variant } = batch
  const total = processed + files.length
  const failed = !grouped
  const next = files[grouped]
  const preview = tiers[tier]?.src || cover || tiers[0]?.src
  return (
    <section className="batchPanel" aria-label="Photo batch">
      {preview && (
        <button
          className="batchPreview"
          type="button"
          onClick={(e) => {
            const form = e.currentTarget.form!
            ;(
              form.querySelector('.photoSuggestions') ?? form.querySelector('#wb:not([hidden]),.itemPhoto')
            )?.scrollIntoView({ block: 'start' })
          }}
        >
          <img alt="" src={preview} />
          Review photo
        </button>
      )}
      <div role="status">
        Photo {processed + 1}
        {grouped > 1 ? '–' + (processed + grouped) : ''} of {total} · {files[0].name}
      </div>
      <progress value={processed} max={total} aria-label="Photos processed" />
      <small>
        Keep category, brand, {fashion ? 'size' : 'series'}, format and location. Close to pause in this tab.
      </small>
      <label>
        <input
          type="checkbox"
          checked={variant}
          disabled={uploading}
          onChange={() => useEditorDraft.setState({ batch: { ...batch, variant: !variant } })}
        />
        Keep product details for variants
      </label>
      <div className="batchStart">
        {uploading ? (
          <span>Loading photo…</span>
        ) : failed ? (
          <button type="button" onClick={() => void loadBatchPhoto(batch)}>
            Retry photo
          </button>
        ) : (
          <>
            {!fashion && !choosing && !rows.length && !cover && tiers.length === 1 && (
              <button
                type="button"
                onClick={() => {
                  useEditorDraft.setState({ cover: tiers[0].src })
                  selectTier(-1, [])
                }}
              >
                Use as cover
              </button>
            )}
            {!fashion && !single && cover && !tiers.length && (
              <button
                type="button"
                onClick={() => {
                  useEditorDraft.setState({ cover: '' })
                  useShades.setState({ scan: cover })
                  selectTier(0, [{ src: cover, whiteRef: null }])
                }}
              >
                Use as interior
              </button>
            )}
            {next && !single && !choosing && (
              <button type="button" onClick={() => void loadBatchPhoto(batch)}>
                <NextImage file={next} />
                Group next · {next.name}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
