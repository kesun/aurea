import { ViewIcon } from '../components/ViewIcon'
import { useRef } from 'react'
import { switchView } from '../features/navigation'
import { currentView, destinations, useNavigation, type View } from '../stores/navigation'
import { useArchivedCount } from '../api/library'
import { openArchive } from '../stores/summary'
import './navigation.css'

const tabs: Record<View, { label: string; title?: string; id?: string }> = {
  collection: { label: 'Collection', title: 'My collection' },
  library: { label: 'Shade library' },
  playground: { label: 'Playground' },
  wardrobe: { label: 'Wardrobe', title: 'My wardrobe', id: 'wardrobeHome' },
  hair: { label: 'Hairstyles', id: 'hairHome' },
  outfit: { label: 'Playground', title: 'Outfit playground', id: 'outfitHome' },
  atelierStudio: { label: 'Studio', title: 'Atelier studio' },
  lookbook: { label: 'Lookbook' },
}
export function ViewNavigation() {
  const state = useNavigation()
  const { world } = state
  const view = currentView(state)
  const pages: readonly View[] = destinations[world]
  const title = tabs[view].title ?? tabs[view].label
  const count = useArchivedCount()
  const origin = useRef<React.Touch | null>(null)
  function move(step: number) {
    const next = pages[(pages.indexOf(view) + step + pages.length) % pages.length]
    switchView(next)
    document.getElementById(tabs[next].id ?? next)?.focus({ preventScroll: true })
  }
  return (
    <>
      <section
        className="hero"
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
          if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1)
        }}
      >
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
          <h1 id="title" aria-live="polite">
            {title}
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

        <nav
          className="destinations"
          aria-label={world + ' views'}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              move(e.key === 'ArrowLeft' ? -1 : 1)
            }
          }}
        >
          {pages.map((v) => (
            <button
              key={v}
              id={tabs[v].id ?? v}
              className={v === view ? 'active' : ''}
              aria-current={v === view ? 'page' : undefined}
              onClick={() => switchView(v)}
            >
              <ViewIcon view={v} />
              <span>{tabs[v].label}</span>
            </button>
          ))}
          {/* A third-tab offset would overflow the wider two-tab layout during the slide. */}
          <span
            key={pages.length}
            aria-hidden="true"
            className="tabOrnament"
            style={{ transform: 'translateX(calc(' + pages.indexOf(view) + ' * (100% + var(--tab-gap))))' }}
          />
        </nav>
        <div className="row" id="summary" aria-live="polite">
          {view === 'collection' && count > 0 && (
            <button id="archiveOpen" type="button" aria-haspopup="dialog" onClick={() => openArchive()}>
              Used up archive ({count})
            </button>
          )}
        </div>
      </section>
    </>
  )
}
