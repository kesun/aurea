import { useEffect, useState, type ComponentProps } from 'react'

type Props = Omit<ComponentProps<'button'>, 'onClick'> & { onClick: () => void }

// Give the browser a paint before synchronous canvas analysis starts.
export function ScanButton({ onClick, children, disabled, ...props }: Props) {
  const [scan, setScan] = useState<(() => void) | null>(null)
  useEffect(() => {
    if (!scan) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        try {
          scan()
        } finally {
          setScan(null)
        }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [scan])
  return (
    <button
      {...props}
      disabled={disabled || !!scan}
      aria-busy={!!scan}
      onClick={() => setScan(() => onClick)}
    >
      {scan ? 'Scanning…' : children}
    </button>
  )
}
