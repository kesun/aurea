import { useEffect, useRef } from 'react'
import { Dialog } from '../components/Dialog'
import type { Photo } from '../features/types'
import { balanceCanvas, validReference } from '../../engines/photography'
import { ring } from '../features/sampling'
export function ShadePhotoDialog({ source, close }: { source?: Photo; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = surface.current!,
      dialog = ref.current!
    if (!source) return
    let cancelled = false
    const { photo, shade } = source
    const img = new Image()
    img.src = photo.src
    img.decode().then(
      () => {
        if (cancelled) return
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const brush = canvas.getContext('2d')!
        brush.drawImage(img, 0, 0)
        if (validReference(photo.whiteRef!)) balanceCanvas(canvas, canvas, photo.whiteRef!)
        if (shade?.point)
          ring(
            shade.point,
            Math.max(1, Math.round(Math.min(canvas.width, canvas.height) * Number(shade.area || 0.038))),
            brush,
          )
        dialog.showModal()
      },
      () => {
        if (!cancelled) {
          close()
          alert('Unable to load the product photo. Check your connection and try again.')
        }
      },
    )
    return () => {
      cancelled = true
      canvas.width = 0
      dialog.close()
    }
  }, [source, close])
  return (
    <Dialog ref={ref} id="shadePhoto" aria-label="Product photo" onClose={close}>
      <canvas ref={surface} id="shadeCanvas" />
      <button type="button" className="photoX" aria-label="Close photo" autoFocus onClick={close}>
        ×
      </button>
    </Dialog>
  )
}
