import { useEffect, useRef } from 'react'

const query = '(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)'
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const glow = ref.current!
    const media = matchMedia(query)
    let card: HTMLElement | null = null
    let pending: PointerEvent | null = null
    let frame = 0
    function clearCard() {
      card?.classList.remove('lit')
      card = null
      pending = null
      cancelAnimationFrame(frame)
      frame = 0
    }
    function dim() {
      clearCard()
      glow.classList.remove('visible')
    }
    function paint() {
      frame = 0
      const event = pending
      pending = null
      if (!event || !(event.target instanceof Element) || !event.target.isConnected) return dim()
      const { clientX, clientY } = event
      const next = event.target.closest<HTMLElement>(':is(#grid,#hairGrid,.outfitGrid) .card')
      // Read geometry once before writing either glow, even on high-rate pointers.
      if (next) {
        const rect = next.getBoundingClientRect()
        const x = clientX - rect.left - next.clientLeft
        const y = clientY - rect.top - next.clientTop
        next.style.setProperty('--glow-x', x + 'px')
        next.style.setProperty('--glow-y', y + 'px')
      }
      if (next !== card) {
        card?.classList.remove('lit')
        next?.classList.add('lit')
        card = next
      }
      glow.style.transform = 'translate3d(' + clientX + 'px,' + clientY + 'px,0)'
      glow.classList.add('visible')
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || (e.target instanceof Element && e.target.closest('dialog')))
        return dim()
      pending = e
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function out(e: PointerEvent) {
      if (!e.relatedTarget) dim()
      else if (card && !card.contains(e.relatedTarget as Node)) clearCard()
    }
    function listen() {
      dim()
      if (media.matches) window.addEventListener('pointermove', move)
      else window.removeEventListener('pointermove', move)
    }
    listen()
    media.addEventListener('change', listen)
    const controller = new AbortController()
    const options = { signal: controller.signal }
    window.addEventListener('pointerout', out, options)
    window.addEventListener('pointercancel', dim, options)
    window.addEventListener('blur', dim, options)
    window.addEventListener('click', clearCard, { ...options, capture: true })
    return () => {
      controller.abort()
      window.removeEventListener('pointermove', move)
      media.removeEventListener('change', listen)
      dim()
    }
  }, [])
  return <div id="opalGlow" ref={ref} />
}
