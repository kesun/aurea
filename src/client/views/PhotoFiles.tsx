import { Photo } from '../components/ProductCards'
import { useState, type ChangeEvent } from 'react'
import { useShades } from '../stores/shades'
import { useEditorDraft } from '../stores/editor'
import { isReadOnly } from '../stores/connection'
import { readImage, selectTier } from '../features/photos'
import { categoryHelp } from '../features/editorOptions'

export type PhotoEditorProps = { fashion: boolean; readOnly: boolean }
export function PhotoRemove({ label, remove }: { label: string; remove: () => void }) {
  return (
    <button type="button" className="photoX" title={label} aria-label={label} onClick={remove}>
      ×
    </button>
  )
}
export function PhotoFiles({ fashion, readOnly }: PhotoEditorProps) {
  const { kind, format, cover, colourless, rotatedPhoto } = useEditorDraft()
  const { uploading, version, tiers } = useShades()
  const [loadingFile, setLoadingFile] = useState('')
  const scent = kind === 'Fragrances'
  const preview = cover || (!fashion && !scent && tiers[0]?.src)
  const rotated = preview === rotatedPhoto
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    if (!file || readOnly || uploading) return
    input.value = ''
    const current = () => version === useShades.getState().version && useEditorDraft.getState().open
    setLoadingFile(input.id)
    useShades.setState({ uploading: true })
    try {
      const src = await readImage(file)
      if (!current() || isReadOnly()) return
      if (input.id === 'outside') {
        useEditorDraft.setState({ cover: src })
        selectTier(-1)
      } else {
        const { tiers } = useShades.getState()
        useShades.setState({ scan: src })
        selectTier(tiers.length, [...tiers, { src, whiteRef: null }])
      }
    } catch {
      if (current()) alert('Could not open this photo. Try a JPEG or a screenshot.')
    } finally {
      if (current()) useShades.setState({ uploading: false })
    }
  }
  return (
    <div id="productPhotos">
      <small id="categoryHelp" hidden={scent || fashion}>
        {categoryHelp(kind, format, colourless)}
      </small>
      <div className="row">
        <label
          className="file"
          id="caseAdd"
          aria-busy={uploading && loadingFile === 'outside'}
          aria-disabled={uploading || readOnly}
          hidden={!!cover}
        >
          <span id="coverText">
            {uploading && loadingFile === 'outside'
              ? 'Loading photo…'
              : fashion
                ? '+ Item'
                : scent
                  ? '+ Bottle photo'
                  : '+ Exterior'}
          </span>
          <input
            hidden
            type="file"
            disabled={uploading || readOnly}
            accept="image/*"
            capture="environment"
            id="outside"
            onChange={upload}
          />
        </label>
        <label
          className="file"
          id="insideAdd"
          aria-busy={uploading && loadingFile === 'inside'}
          aria-disabled={uploading || readOnly}
          hidden={scent || colourless}
        >
          <span id="interiorText">
            {uploading && loadingFile === 'inside' ? 'Loading photo…' : fashion ? '+ Swatch' : '+ Interior'}
          </span>
          <input
            hidden
            type="file"
            disabled={uploading || readOnly}
            accept="image/*"
            capture="environment"
            id="inside"
            onChange={upload}
          />
        </label>
      </div>
      {preview && !readOnly && (
        <div className="cardPreview">
          <div className="art">
            <Photo key={preview} src={preview} original={preview} rotated={rotated} />
          </div>
          <div>
            <small>Card preview</small>
            <button
              type="button"
              aria-pressed={rotated}
              disabled={uploading}
              onClick={() => useEditorDraft.setState({ rotatedPhoto: rotated ? '' : preview })}
            >
              Rotate 180°
            </button>
          </div>
        </div>
      )}
      {fashion && !readOnly && (
        <small>For calibrated colours, add a swatch photo with your Lumina card beside the item.</small>
      )}
    </div>
  )
}

export function removeCover() {
  useEditorDraft.setState({ cover: '' })
  useShades.setState(({ rows }) => ({
    rows: rows.map((row) => (row.tier === -1 ? { ...row, tier: 0, point: undefined } : row)),
  }))
  selectTier(0)
}
