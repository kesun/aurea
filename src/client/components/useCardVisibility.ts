import { useCallback, useState } from 'react'

// Keep buttons in tab order. Share one observer so scrolling only updates
// cards crossing the overscan boundary, even in a very large wardrobe.
const listeners = new WeakMap<Element, (entry: IntersectionObserverEntry) => void>()
let observer: IntersectionObserver | undefined
export function useCardVisibility(windowed: boolean, index: number) {
  const enabled = windowed && typeof IntersectionObserver !== 'undefined'
  const [height, setHeight] = useState<number | null>(index < 20 ? null : 0)
  const ref = useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node || !enabled) return
      observer ??= new IntersectionObserver(
        (entries) => {
          for (const entry of entries) listeners.get(entry.target)?.(entry)
        },
        { rootMargin: '850px 0px' },
      )
      listeners.set(node, (entry) => {
        if (entry.isIntersecting) setHeight(null)
        else if (entry.boundingClientRect.height > 0)
          setHeight((old) => (old === null ? entry.boundingClientRect.height : old))
      })
      observer.observe(node)
      return () => {
        listeners.delete(node)
        observer?.unobserve(node)
      }
    },
    [enabled],
  )
  return { ref, mounted: !enabled || height === null, height: enabled && height ? height : undefined }
}
