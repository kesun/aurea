import { useRef, useEffect } from 'react'
const query = '(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)'
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const glow = ref.current!
    const controller = new AbortController()
    const options = { signal: controller.signal }
    const media = matchMedia(query)
    const dim = () => glow.classList.remove('visible')
    window.addEventListener(
      'pointermove',
      (e) => {
        if (
          !media.matches ||
          e.pointerType !== 'mouse' ||
          (e.target instanceof Element && e.target.closest('dialog'))
        )
          return dim()
        glow.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'
        glow.classList.add('visible')
      },
      options,
    )
    window.addEventListener(
      'pointerout',
      (e) => {
        if (!e.relatedTarget) dim()
      },
      options,
    )
    window.addEventListener('blur', dim, options)
    media.addEventListener('change', dim, options)
    return () => controller.abort()
  }, [])
  return <div id="opalGlow" ref={ref} />
}
export function useCardGlow() {
  const active = useRef<HTMLElement | null>(null)
  const media = useRef<MediaQueryList | null>(null)
  function dim() {
    active.current?.classList.remove('lit')
    active.current = null
  }
  useEffect(() => {
    const preference = matchMedia(query)
    media.current = preference
    window.addEventListener('blur', dim)
    preference.addEventListener('change', dim)
    return () => {
      window.removeEventListener('blur', dim)
      preference.removeEventListener('change', dim)
      dim()
    }
  }, [])
  function onPointerMove(e: React.PointerEvent) {
    if (e.pointerType !== 'mouse' || !media.current?.matches || !(e.target instanceof Element)) return dim()
    const card = e.target.closest<HTMLElement>('.card, #grid:not(.compact) .shadeTile')
    if (card !== active.current) dim()
    if (!card) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--glow-x', e.clientX - rect.left - card.clientLeft + 'px')
    card.style.setProperty('--glow-y', e.clientY - rect.top - card.clientTop + 'px')
    active.current = card
    card.classList.add('lit')
  }
  return { onPointerMove, onPointerLeave: dim, onPointerCancel: dim, onClickCapture: dim }
}
