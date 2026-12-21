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
  concierge: { label: 'Concierge', title: 'Style concierge' },
  atelierPlayground: { label: 'Playground', title: 'Atelier playground' },
  lookbook: { label: 'Lookbook' },
}
const illustrations = {
  collection: (
    <>
      <path d={'M13 15V12C13 4 27 4 27 12V15M16 14V12C16 8 24 8 24 12V14'} />
      <rect x={'4'} y={'14'} width={'32'} height={'21'} rx={'5'} fill={'#fff2e6'} />
      <path d={'M4 21Q20 27 36 21M10 15V34M30 15V34M7 33V35M33 33V35'} />
      <path d={'M20 19L24 24 20 29 16 24Z'} fill={'#ebafac'} />
    </>
  ),
  library: (
    <>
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
    </>
  ),
  playground: (
    <>
      <path d={'M5 32L23 14 26 17 8 35Q4 36 5 32Z'} fill={'#efb7bf'} />
      <path d={'M19 18L22 21M27 3Q28 11 36 12Q28 13 27 21Q26 13 18 12Q26 11 27 3Z'} fill={'#ffe3bc'} />
      <path d={'M10 8V16M6 12H14M29 25V33M25 29H33'} />
    </>
  ),
  wardrobe: (
    <>
      <path d="M16 9a4 4 0 1 1 6 3.4Q20 14 20 17L3 28q-2 3 2 3h30q4 0 2-3L20 17" />
      <path fill="#efb7bf" d="M20 17l-7-3q-2 4 0 7l7-4 7 4q2-4 0-7zM20 18l-4 8m4-8 4 8" />
    </>
  ),
  hair: (
    <g transform="rotate(-28 20 20)">
      <path d="M7 17l2 17m3-17 1 18m4-18 1 18m4-18-1 18m6-18-1 18m6-18-2 17" />
      <rect x="5" y="12" width="29" height="6" rx="3" fill="#ffe3bc" />
      <path d="M20 14Q5 14 12 5Q18 5 20 14Q35 14 28 5Q22 5 20 14" fill="#efb7bf" />
      <circle cx="20" cy="13" r="3" fill="#fff4e8" />
    </g>
  ),
  outfit: (
    <>
      <path d="M20 2v34m-7 1q7-5 14 0" />
      <path fill="#efb7bf" d="M16 5h8q-1 3 5 4l-4 9q5 6 5 11H10q0-5 5-11l-4-9q6-1 5-4Z" />
      <path d="M15 18h10M12 10l8 5 8-5M15 26l2-5m8 5-2-5" />
    </>
  ),
  concierge: (
    <g transform="rotate(24 20 20)">
      <rect x="18" y="22" width="4" height="16" rx="2" fill="#efb7bf" />
      <ellipse cx="20" cy="14" rx="12" ry="13" fill="#ffe3bc" />
      <ellipse cx="20" cy="14" rx="9" ry="10" fill="#fff4e8" />
      <path d="M15 13l5-5m-3 10 8-8M16 27h8" />
    </g>
  ),
  atelierPlayground: (
    <>
      <ellipse cx="20" cy="13" rx="9" ry="11" fill="#fff4e8" />
      <path d="M17 14l5-6m-2 9 4-5M7 29v7m26-7v7" />
      <path fill="#efb7bf" d="M3 23h34v7H3zM5 23v-9h4v9m22 0v-6h5v6" />
      <path d="M17 26h6m9-12h3" />
    </>
  ),
  lookbook: (
    <>
      <rect x="6" y="4" width="28" height="32" rx="4" fill="#fff4e8" />
      <path d="M11 4v32m-4-5h27" />
      <path fill="#efb7bf" d="M22 9l3 5 5 3-5 3-3 5-3-5-5-3 5-3zM25 31v7l3-2 3 2v-7" />
    </>
  ),
}
function Icon({ view }: { view: View }) {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {illustrations[view]}
    </svg>
  )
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
              <Icon view={v} />
              <span>{tabs[v].label}</span>
            </button>
          ))}
          <span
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
      {world === 'atelier' && (
        <section className="atelierPreview" aria-label={title + ' preview'}>
          <Icon view={view} />
          <h2>{title}</h2>
          <p>Atelier preview</p>
        </section>
      )}
    </>
  )
}
