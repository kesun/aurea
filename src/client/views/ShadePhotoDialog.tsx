import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../components/Dialog'
import type { Photo } from '../features/types'
import { balanceCanvas, validReference } from '../../engines/photography'
import { SampleRings } from '../components/SampleRing'
export function ShadePhotoDialog({ source, close }: { source?: Photo; close: () => void }) {
  const [image, setImage] = useState<{ width: number; height: number }>()
  const shade = source?.shade
  const ref = useRef<HTMLDialogElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = surface.current!,
      dialog = ref.current!
    if (!source) return
    let cancelled = false
    const { photo } = source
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
        setImage({ width: canvas.width, height: canvas.height })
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
      <div className="itemPhoto">
        <canvas ref={surface} id="shadeCanvas" />
        {image && shade?.point && (
          <SampleRings
            image={image}
            closeButton
            samples={[
              {
                point: shade.point,
                radius: Math.max(1, Math.round(Math.min(image.width, image.height) * (shade.area ?? 0.038))),
                number: source?.shadeNumber,
                selected: true,
              },
            ]}
          />
        )}
      </div>
      <button type="button" className="photoX" aria-label="Close photo" autoFocus onClick={close}>
        ×
      </button>
    </Dialog>
  )
}
