import { switchView } from '../features/navigation'
import { useLayoutEffect, useRef } from 'react'
import {
  useNavigation,
  currentBeautyView,
  beautyViews,
  viewSide,
  type BeautyView,
} from '../stores/navigation'
import { useArchivedCount } from '../api/library'
import { openArchive } from '../stores/summary'
export function ViewNavigation() {
  const state = useNavigation()
  const { fashion, fashionView } = state
  const view = currentBeautyView(state)
  const count = useArchivedCount()
  const nav = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const icon = useRef<SVGSVGElement>(null)
  const origin = useRef<React.Touch | null>(null)
  const last = useRef(state)
  useLayoutEffect(() => {
    const previous = last.current
    last.current = state
    const bar = nav.current!
    if (
      previous.fashion ||
      fashion ||
      previous.beautyView === view ||
      !bar.animate ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const side = viewSide(view, previous.beautyView) === 'next' ? 1 : -1
    const offset = side * bar.clientWidth * 0.38
    function enter(el: Element, x: number) {
      return el.animate(
        [
          { transform: 'translateX(' + x + 'px) scale(.8)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, easing: 'cubic-bezier(.2,.7,.25,1)' },
      )
    }
    const animations = [
      enter(icon.current!, offset),
      enter(title.current!, offset * 0.25),
      enter(bar.querySelector(side === 1 ? '[data-side=prev]' : '[data-side=next]')!, offset),
      enter(bar.querySelector(side === 1 ? '[data-side=next]' : '[data-side=prev]')!, side * 12),
    ]
    return () => animations.forEach((a) => a.cancel())
  }, [state, fashion, view])
  function move(direction: 'prev' | 'next') {
    const target = beautyViews.find((v) => viewSide(v, view) === direction)!
    switchView(target)
    nav.current?.querySelector<HTMLButtonElement>('#' + target)?.focus({ preventScroll: true })
  }
  function tab(name: BeautyView) {
    const active = !fashion && view === name
    return {
      'aria-current': active ? ('page' as const) : false,
      'data-side': viewSide(name, view),
      className: active ? 'active' : '',
      onClick: () => switchView(name),
    }
  }
  return (
    <>
      <section className={'hero'}>
        <nav
          ref={nav}
          hidden={fashion}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              move(e.key === 'ArrowLeft' ? 'prev' : 'next')
            }
          }}
          onTouchStart={(e) => {
            origin.current = e.touches.length === 1 ? e.touches[0] : null
          }}
          onTouchCancel={() => {
            origin.current = null
          }}
          onTouchEnd={(e) => {
            const start = origin.current
            origin.current = null
            if (!start) return
            const end = e.changedTouches[0],
              dx = end.clientX - start.clientX,
              dy = end.clientY - start.clientY
            if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.5) {
              if (e.cancelable) e.preventDefault()
              move(dx < 0 ? 'next' : 'prev')
            }
          }}
          id={'beautyNav'}
          aria-label={'Beauty'}
        >
          <button id={'collection'} {...tab('collection')} aria-label={'Collection'} title={'Collection'}>
            <svg
              id={'collectionIcon'}
              viewBox={'0 0 40 40'}
              aria-hidden={'true'}
              fill={'none'}
              stroke={'currentColor'}
              strokeWidth={'1.55'}
              strokeLinejoin={'round'}
              strokeLinecap={'round'}
            >
              <path d={'M13 15V12C13 4 27 4 27 12V15M16 14V12C16 8 24 8 24 12V14'} />
              <rect x={'4'} y={'14'} width={'32'} height={'21'} rx={'5'} fill={'#fff2e6'} />
              <path d={'M4 21Q20 27 36 21M10 15V34M30 15V34M7 33V35M33 33V35'} />
              <path d={'M20 19L24 24 20 29 16 24Z'} fill={'#ebafac'} />
            </svg>
            <span>{'Collection'}</span>
          </button>
          <button id={'library'} {...tab('library')} aria-label={'Shade library'} title={'Shade library'}>
            <svg
              id={'libraryIcon'}
              viewBox={'0 0 40 40'}
              aria-hidden={'true'}
              fill={'none'}
              stroke={'currentColor'}
              strokeWidth={'1.55'}
              strokeLinejoin={'round'}
              strokeLinecap={'round'}
            >
              <g transform={'rotate(68 11 30)'}>
                <rect x={'6'} y={'4'} width={'10'} height={'31'} rx={'3'} fill={'#ffe3c4'} />
                <path d={'M7 12H15M7 19H15'} />
              </g>
              <g transform={'rotate(34 11 30)'}>
                <rect x={'6'} y={'4'} width={'10'} height={'31'} rx={'3'} fill={'#efb7bf'} />
                <path d={'M7 12H15M7 19H15'} />
              </g>
              <rect x={'6'} y={'4'} width={'10'} height={'31'} rx={'3'} fill={'#fff4e8'} />
              <path d={'M7 12H15M7 19H15M7 26H15'} />
              <circle cx={'11'} cy={'30'} r={'1.3'} fill={'currentColor'} />
            </svg>
            <span>{'Shade library'}</span>
          </button>
          <button id={'playground'} {...tab('playground')} aria-label={'Playground'} title={'Playground'}>
            <svg
              id={'playgroundIcon'}
              viewBox={'0 0 40 40'}
              aria-hidden={'true'}
              fill={'none'}
              stroke={'currentColor'}
              strokeWidth={'1.55'}
              strokeLinejoin={'round'}
              strokeLinecap={'round'}
            >
              <path d={'M5 32L23 14 26 17 8 35Q4 36 5 32Z'} fill={'#efb7bf'} />
              <path
                d={'M19 18L22 21M27 3Q28 11 36 12Q28 13 27 21Q26 13 18 12Q26 11 27 3Z'}
                fill={'#ffe3bc'}
              />
              <path d={'M10 8V16M6 12H14M29 25V33M25 29H33'} />
            </svg>
            <span>{'Playground'}</span>
          </button>
        </nav>
        <div className={'caption'}>
          <svg
            className={'filigree'}
            preserveAspectRatio={'xMaxYMid slice'}
            viewBox={'0 0 210 68'}
            aria-hidden={'true'}
          >
            <defs>
              <path
                id={'leaf'}
                d={'M0 0Q4-12 23-10C15-7 15 2 0 0L14-7Z'}
                fill={'url(#gold)'}
                stroke={'#bb8039'}
                strokeWidth={'.55'}
              />
              <g id={'pearlCluster'} fill={'url(#opal)'} stroke={'#bc8136'} strokeWidth={'.9'}>
                <circle r={'4.6'} />
                <circle cx={'-8'} cy={'2'} r={'2.3'} />
                <circle cx={'7'} cy={'-3'} r={'1.7'} />
              </g>
              <path
                id={'pendant'}
                d={'M0 0C-2 5-8 9-5 14A5.6 5.6 0 0 0 5 14C8 9 2 5 0 0Z'}
                fill={'url(#opal)'}
                stroke={'#b5762d'}
                strokeWidth={'1.35'}
              />
              <g id={'vine'}>
                <g fill={'none'} stroke={'url(#gold)'} strokeLinecap={'round'}>
                  <path
                    strokeWidth={'2.2'}
                    d={
                      'M6 43C54 59 66 9 111 27S161 58 192 29M68 30C110 6 126 53 99 48C86 45 93 32 101 38M132 36C164 53 186 14 164 11C147 9 145 29 158 26Q165 23 160 19'
                    }
                  />
                  <path
                    strokeWidth={'1.2'}
                    d={
                      'M22 46C54 45 54 21 37 26C26 30 36 39 39 34M47 41C89 21 88 64 126 44M72 28Q94 8 118 24T151 32M113 28Q143 49 144 18M157 43Q181 52 204 27'
                    }
                  />
                </g>
                <use href={'#leaf'} transform={'translate(50 40) rotate(-28)'} />
                <use href={'#leaf'} transform={'translate(62 34) rotate(164) scale(.76)'} />
                <use href={'#leaf'} transform={'translate(80 24) rotate(-78) scale(.75)'} />
                <use href={'#leaf'} transform={'translate(87 23) rotate(-14) scale(.83)'} />
                <use href={'#leaf'} transform={'translate(112 27) rotate(210) scale(.67)'} />
                <use href={'#leaf'} transform={'translate(129 33) rotate(-58)'} />
                <use href={'#leaf'} transform={'translate(141 41) rotate(171) scale(.86)'} />
                <use href={'#leaf'} transform={'translate(157 44) rotate(61) scale(.82)'} />
                <use href={'#leaf'} transform={'translate(174 39) rotate(-28) scale(.85)'} />
                <use href={'#pearlCluster'} x={'69'} y={'30'} />
                <use href={'#pearlCluster'} x={'151'} y={'40'} />
                <use href={'#spark'} transform={'translate(18 43) scale(.58)'} />
                <use href={'#spark'} transform={'translate(116 24) scale(.55)'} />
                <circle cx={'159'} cy={'20'} r={'3.6'} fill={'url(#opal)'} stroke={'#c28c42'} />
              </g>
            </defs>
            <use href={'#vine'} />
            <path
              d={'M24 48Q50 68 69 31Q83 62 111 53'}
              fill={'none'}
              stroke={'#c39153'}
              strokeWidth={'2.4'}
              strokeDasharray={'.2 5'}
              strokeLinecap={'round'}
            />
            <use href={'#pendant'} x={'101'} y={'47'} />
            <use href={'#spark'} transform={'translate(58 14) scale(.72)'} />
            <use href={'#spark'} transform={'translate(46 18) scale(.32)'} />
            <path
              d={'M202 9C177 8 174 41 204 38C188 34 187 16 202 9Z'}
              fill={'url(#gold)'}
              stroke={'#b67b2c'}
            />
            <use href={'#spark'} transform={'translate(203 21) scale(.6)'} />
            <use href={'#spark'} transform={'translate(182 52) scale(.44)'} />
          </svg>
          <svg ref={icon} className={'viewIcon'} viewBox={'0 0 40 40'} aria-hidden={'true'}>
            <use href={'#' + view + 'Icon'} id={'viewGlyph'} />
          </svg>
          <h1 ref={title} id={'title'} aria-live={'polite'}>
            {fashionView === 'outfit'
              ? 'Outfit playground'
              : fashionView === 'hair'
                ? 'Hairstyles'
                : fashion
                  ? 'My wardrobe'
                  : view === 'playground'
                    ? 'Playground'
                    : view === 'library'
                      ? 'Shade library'
                      : 'My collection'}
          </h1>
          <svg
            className={'filigree'}
            preserveAspectRatio={'xMinYMid slice'}
            viewBox={'0 0 210 68'}
            aria-hidden={'true'}
          >
            <g transform={'translate(210 0) scale(-1 1)'}>
              <use href={'#vine'} transform={'rotate(4 105 34)'} />
              <path
                d={'M48 37Q83 79 134 40Q162 70 196 36'}
                fill={'none'}
                stroke={'#c39153'}
                strokeWidth={'2.6'}
                strokeDasharray={'.2 5'}
                strokeLinecap={'round'}
              />
              <use href={'#pendant'} x={'151'} y={'45'} />
              <use href={'#spark'} transform={'translate(194 26) scale(1.35)'} />
              <use href={'#spark'} transform={'translate(204 40) scale(.52)'} />
              <use href={'#spark'} transform={'translate(135 9) scale(.52)'} />
              <use href={'#spark'} transform={'translate(66 51) scale(.66)'} />
              <use href={'#pearlCluster'} x={'93'} y={'56'} />
            </g>
          </svg>
        </div>
        <div className={'row'} id={'summary'} aria-live={'polite'}>
          {!fashion && view === 'collection' && count > 0 && (
            <button id="archiveOpen" type="button" aria-haspopup="dialog" onClick={() => openArchive()}>
              Used up archive ({count})
            </button>
          )}
        </div>
      </section>{' '}
      <div
        id={'wardrobeNav'}
        className={'worlds'}
        role={'group'}
        aria-label={'Fashion views'}
        hidden={!fashion}
      >
        <button
          id={'wardrobeHome'}
          aria-pressed={fashionView === 'wardrobe'}
          onClick={() => switchView('wardrobe')}
        >
          {'Wardrobe'}
        </button>
        <button id={'hairHome'} aria-pressed={fashionView === 'hair'} onClick={() => switchView('hair')}>
          {'Hairstyles'}
        </button>
        <button id="outfitHome" aria-pressed={fashionView === 'outfit'} onClick={() => switchView('outfit')}>
          Playground
        </button>
      </div>
    </>
  )
}
