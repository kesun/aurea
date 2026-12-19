import { $ } from './controls.ts'
import { session } from './session.ts'
import { endSelection } from './bulk.ts'
import { configureCollection } from './wardrobe.ts'
import { reset, render } from './collection.ts'

function moveView(direction: string) {
  const button = $('beautyNav').querySelector<HTMLButtonElement>('[data-side="' + direction + '"]')
  button!.click()
  button!.focus({ preventScroll: true })
}

let swipeOrigin: Touch | null

export function navigate(wardrobe: boolean, shades = false, play = false) {
  session.hairView = false
  if (session.selecting) endSelection()
  const switching = session.fashion !== wardrobe
  const nav = $('beautyNav')
  const targetView = play ? 'playground' : shades ? 'library' : 'collection'
  const slide =
    !switching &&
    !wardrobe &&
    targetView !== session.beautyView &&
    typeof nav.animate === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  const side = slide && $(targetView).getAttribute('data-side') === 'next' ? 1 : -1
  if (!wardrobe) session.beautyView = play ? 'playground' : shades ? 'library' : 'collection'
  session.fashion = wardrobe
  session.mode = shades
  session.playing = play
  if (switching) {
    configureCollection()
    reset()
  } else render()
  if (slide) {
    const ease = { duration: 320, easing: 'cubic-bezier(.2,.7,.25,1)' }
    const offset = side * nav.clientWidth * 0.38
    const enter = (el: Element, x: number) =>
      el.animate(
        [
          { transform: 'translateX(' + x + 'px) scale(.8)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        ease,
      )
    enter(nav.nextElementSibling!.querySelector('.viewIcon')!, offset)
    enter($('title'), offset * 0.25)
    enter(nav.querySelector(side === 1 ? '[data-side="prev"]' : '[data-side="next"]')!, offset)
    enter(nav.querySelector(side === 1 ? '[data-side="next"]' : '[data-side="prev"]')!, side * 12)
  }
}
export function bindNavigation() {
  $('beautyNav').onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    moveView(e.key === 'ArrowLeft' ? 'prev' : 'next')
  }

  $('beautyNav').ontouchstart = (e) => {
    swipeOrigin = e.touches.length === 1 ? e.touches[0] : null
  }

  $('beautyNav').ontouchcancel = () => {
    swipeOrigin = null
  }

  $('beautyNav').ontouchend = (e) => {
    if (!swipeOrigin) return
    const end = e.changedTouches[0],
      dx = end.clientX - swipeOrigin.clientX,
      dy = end.clientY - swipeOrigin.clientY
    swipeOrigin = null
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (e.cancelable) e.preventDefault()
      moveView(dx < 0 ? 'next' : 'prev')
    }
  }
}
