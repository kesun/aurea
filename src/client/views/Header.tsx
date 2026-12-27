import { useConnection } from '../stores/connection'
import { useInventory } from '../api/library'
import { setHubbyMode } from '../features/preferences'
import { edit } from '../features/editor'
import { useRef } from 'react'
import { BackDialog } from './BackDialog'
import { useEffect, useState } from 'react'
import { useNavigation, worlds } from '../stores/navigation'
import { switchView } from '../features/navigation'
export function Header() {
  const offline = useConnection((s) => s.offline)
  const preferredMode = useConnection((s) => s.preferredMode)
  const busy = useConnection((s) => s.busy)
  const library = useInventory()
  const back = useRef<HTMLDialogElement>(null)
  const { world, last } = useNavigation()
  const fashion = world === 'fashion'
  return (
    <>
      <header>
        <Wordmark playful={preferredMode} />
        <div className="worlds" role="group" aria-label="Collections">
          {worlds.map((w) => (
            <button
              key={w}
              id={w + 'Tab'}
              aria-pressed={world === w}
              onClick={() => world !== w && switchView(last[w])}
            >
              {w[0].toUpperCase() + w.slice(1)}
            </button>
          ))}
        </div>
        <div className={'right actions'}>
          <button
            id="hubbyMode"
            className="modeButton"
            type="button"
            role="switch"
            aria-label="Hubby mode"
            aria-checked={preferredMode}
            disabled={offline}
            onClick={() => setHubbyMode(!preferredMode)}
            title={preferredMode ? 'Turn off Hubby mode' : 'Turn on Hubby mode (view only on this device)'}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {preferredMode ? (
                <>
                  <path d="M14 5c-3 1-3.5 4.5-8.5 6.5C-1 14 2 23 9 21c6-1.7 10-8 10-11" />
                  <path d="M19 5q.5-2 3-3M12 5q7-3 8 2l1 4-4-2-1 3-1.5-4L11 8Z" />
                </>
              ) : (
                <>
                  <path d="M12 8C4 4 0 12 5 18q3 3 7 4 4-1 7-4c5-6 1-14-7-10Z" />
                  <path d="M12 8q4 4 1 10M12 8Q11 2 5 2q1 5 7 6 1-5 7-5-2 4-7 5" />
                </>
              )}
            </svg>
          </button>
          <ThemeButton />
          <button id={'data'} disabled={!!busy || !library} onClick={() => back.current?.showModal()}>
            {'Backups'}
          </button>
        </div>
        <ScrollToTop />
        <button
          className={'primary'}
          id={'add'}
          hidden={world === 'atelier' || offline || preferredMode}
          disabled={!!busy || !library}
          onClick={() => edit()}
          aria-label={fashion ? 'Add fashion item' : 'Add product'}
          title={fashion ? 'Add fashion item' : 'Add product'}
        >
          <svg width={'30'} height={'30'} viewBox={'0 0 30 30'} aria-hidden={'true'}>
            <path
              d={'M15 4V26M4 15H26'}
              stroke={'currentColor'}
              strokeWidth={'2.5'}
              strokeLinecap={'round'}
            />
          </svg>
        </button>
        <svg className={'diadem'} viewBox={'-54 -24 108 48'} aria-hidden={'true'}>
          <defs>
            <linearGradient id={'finishMetal'} x1={'0'} y1={'0'} x2={'1'} y2={'.35'}>
              <stop stopColor={'#ffe0be'} />
              <stop offset={'.23'} stopColor={'#ae6c57'} />
              <stop offset={'.44'} stopColor={'#fffdf4'} />
              <stop offset={'.54'} stopColor={'#fffdf4'} />
              <stop offset={'.75'} stopColor={'#ad664c'} />
              <stop offset={'1'} stopColor={'#ffe8cd'} />
            </linearGradient>
            <symbol id={'finishShimmer'} viewBox={'0 0 24 24'}>
              <path d={'M10 2Q11 12 19 13Q11 14 10 23Q9 14 1 13Q9 12 10 2Z'} fill={'#fff9e6'} />
              <path d={'M19 1L20.3 4.7 23 6 20.3 7.3 19 11 17.7 7.3 15 6 17.7 4.7Z'} fill={'#ffda9d'} />
            </symbol>
            <symbol id={'finishMetallic'} viewBox={'0 0 24 24'}>
              <path d={'M1 16L6 6 22 4 17 14Z'} fill={'url(#finishMetal)'} />
              <path d={'M1 16L17 14 22 4V10L17 20 1 22Z'} fill={'#e4a079'} />
              <path d={'M17 14V20'} fill={'none'} />
              <path d={'M3 18L15 16.5'} stroke={'#fff1df'} />
            </symbol>
            <linearGradient id={'crystalTable'} x1={'.15'} y1={'0'} x2={'.85'} y2={'1'}>
              <stop stopColor={'#bfc1c7'} />
              <stop offset={'.52'} stopColor={'#e8e5e4'} />
              <stop offset={'1'} stopColor={'#c9c5c7'} />
            </linearGradient>
            <linearGradient id={'crystalFacet'} x2={'.8'} y2={'1'}>
              <stop stopColor={'#fffaf1'} />
              <stop offset={'.48'} stopColor={'#cdd9e8'} />
              <stop offset={'1'} stopColor={'#95859c'} />
            </linearGradient>
            <symbol id={'clearCrystal'} viewBox={'0 0 32 32'} preserveAspectRatio={'none'}>
              <rect width={'32'} height={'32'} fill={'url(#crystalTable)'} />
              <g opacity={'.38'}>
                <path
                  fill={'url(#crystalFacet)'}
                  d={'M0 0H32L21 7H11ZM32 0V32L25 21V11ZM32 32H0L11 25H21ZM0 32V0L7 11V21Z'}
                />
                <path
                  fill={'#fff'}
                  d={'M0 0 11 7 7 11ZM32 0 25 11 21 7ZM32 32 21 25 25 21ZM0 32 7 21 11 25Z'}
                />
                <path
                  fill={'#b4bcd1'}
                  d={'M0 0 16 0 11 7ZM32 0 32 16 25 11ZM32 32 16 32 21 25ZM0 32 0 16 7 21Z'}
                />
                <path
                  fill={'#fff5ed'}
                  d={'M16 0 32 0 21 7ZM32 16 32 32 25 21ZM16 32 0 32 11 25ZM0 16 0 0 7 11Z'}
                />
                <path
                  fill={'none'}
                  stroke={'#fff'}
                  strokeWidth={'.45'}
                  d={'M11 7H21L25 11V21L21 25H11L7 21V11Z'}
                />
              </g>
            </symbol>
            <linearGradient id={'finishPrism'} x2={'1'} y2={'.45'}>
              <stop stopColor={'#66fff6'} />
              <stop offset={'.36'} stopColor={'#929aff'} />
              <stop offset={'.65'} stopColor={'#fb86e5'} />
              <stop offset={'1'} stopColor={'#ffda81'} />
            </linearGradient>
            <radialGradient id={'pearlLustre'} cx={'.36'} cy={'.3'} r={'.7'}>
              <stop stopColor={'#fff'} />
              <stop offset={'.32'} stopColor={'#fff7e6'} />
              <stop offset={'.58'} stopColor={'#f8cfdf'} />
              <stop offset={'.82'} stopColor={'#b8b3e3'} />
              <stop offset={'1'} stopColor={'#bbece7'} />
            </radialGradient>
            <symbol id={'finishPearlescent'} viewBox={'0 0 24 24'}>
              <circle cx={'12'} cy={'12'} r={'10'} fill={'url(#pearlLustre)'} />
              <path
                d={'M5 11Q6 6 11 5'}
                fill={'none'}
                stroke={'white'}
                strokeLinecap={'round'}
                strokeWidth={'2'}
              />
            </symbol>
            <symbol id={'finishMultichrome'} viewBox={'0 0 24 24'}>
              <path d={'M1 9 6 3H18L23 9 12 22Z'} fill={'url(#finishPrism)'} />
              <path
                d={'M1 9H23M6 3 8 9 12 22 16 9 18 3'}
                fill={'none'}
                stroke={'#fff9ed'}
                strokeWidth={'1.2'}
              />
              <path d={'M8 9 12 3 16 9Z'} fill={'#fff'} stroke={'none'} />
            </symbol>
            <symbol id={'finishGlitter'} viewBox={'0 0 24 24'}>
              <path d={'M3 6L7 3 11 6 10 11 4 11Z M14 14L19 12 23 16 21 21 15 21Z'} fill={'#fff4dc'} />
              <path d={'M14 5L17 1 20 5 17 9Z M2 18L6 14 10 18 6 23Z'} fill={'#ffcc83'} />
              <circle cx={'12.5'} cy={'12'} r={'1.6'} fill={'white'} />
            </symbol>
            <linearGradient id={'gold'} x2={'.25'} y2={'1'}>
              <stop stopColor={'#97541d'} />
              <stop offset={'.4'} stopColor={'#f8cd79'} />
              <stop offset={'.65'} stopColor={'#b67124'} />
              <stop offset={'1'} stopColor={'#e0ac55'} />
            </linearGradient>
            <radialGradient id={'opal'} cx={'.3'} cy={'.23'} r={'.84'}>
              <stop stopColor={'white'} />
              <stop offset={'.31'} stopColor={'#fae2f1'} />
              <stop offset={'.56'} stopColor={'#e6c4ea'} />
              <stop offset={'.8'} stopColor={'#ffbaa9'} />
              <stop offset={'1'} stopColor={'#b5778d'} />
            </radialGradient>
            <path
              id={'spark'}
              d={'M0-13 2-3 9 0 2 2 0 13-2 2-9 0-2-3Z'}
              fill={'url(#gold)'}
              stroke={'#b67930'}
              strokeWidth={'.55'}
            />
          </defs>
          <g id={'diamondDivider'}>
            <g stroke={'#bf843a'} fill={'url(#opal)'}>
              <path d={'M-54 0Q-29-2 0 8Q29-2 54 0'} fill={'none'} />
              <circle cx={'-36'} r={'3'} />
              <circle cx={'36'} r={'3'} />
              <circle cx={'-21'} cy={'3'} r={'2'} />
              <circle cx={'21'} cy={'3'} r={'2'} />
              <path
                d={'M0-17Q6-5 16 0Q6 5 0 17Q-6 5-16 0Q-6-5 0-17Z'}
                stroke={'url(#gold)'}
                strokeWidth={'2'}
              />
            </g>
            <use href={'#spark'} transform={'scale(.64)'} />
            <use href={'#spark'} transform={'translate(-47 0) scale(.43)'} />
            <use href={'#spark'} transform={'translate(47 0) scale(.43)'} />
          </g>
        </svg>
      </header>
      <BackDialog ref={back} />
    </>
  )
}

function ScrollToTop() {
  const [visible, setVisible] = useState(() => window.scrollY >= 250)
  useEffect(() => {
    const update = () => setVisible(window.scrollY >= 250)
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])
  return (
    <button
      className={'primary'}
      id={'toTop'}
      inert={!visible}
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
      }
      aria-label={'Scroll to top'}
      title={'Scroll to top'}
    >
      <svg width={'28'} height={'28'} viewBox={'0 0 28 28'} aria-hidden={'true'}>
        <path
          d={'M5 14 14 5 23 14M14 5V24'}
          fill={'none'}
          stroke={'currentColor'}
          strokeWidth={'2.2'}
          strokeLinecap={'round'}
          strokeLinejoin={'round'}
        />
      </svg>
    </button>
  )
}

const logo = 'eggplant.webp'
function Wordmark({ playful }: { playful: boolean }) {
  const emblem = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (!playful) return
    const image = emblem.current!
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    let timer: number
    let twitch: Animation | undefined

    function schedule() {
      timer = window.setTimeout(
        () => {
          const angle = 1.5 + Math.random() * 1.5
          twitch = image.animate(
            [0, -1, 0.55, -0.24, 0].map((weight) => ({
              transform: `rotate(${angle * weight}deg)`,
              easing: 'ease-in-out',
            })),
            280 + Math.random() * 140,
          )
          schedule()
        },
        3200 + Math.random() * 3800,
      )
    }

    function stop() {
      clearTimeout(timer)
      twitch?.cancel()
    }
    function update() {
      if (motion.matches) schedule()
      else stop()
    }
    update()
    motion.addEventListener('change', update)
    return () => {
      motion.removeEventListener('change', update)
      stop()
    }
  }, [playful])
  useEffect(() => {
    if (!playful) return
    const title = document.title
    const icon = document.querySelector<HTMLLinkElement>('#siteIcon')!
    const original = icon.href
    const names = Array.from(
      document.querySelectorAll<HTMLMetaElement>(
        'meta[name="application-name"],meta[name="apple-mobile-web-app-title"]',
      ),
    )
    const values = names.map((m) => m.content)
    document.title = title.replace('Auréa', 'Zaloupeau')
    icon.href = logo
    names.forEach((m) => (m.content = 'Zaloupeau'))
    return () => {
      document.title = title
      icon.href = original
      names.forEach((m, i) => (m.content = values[i]))
    }
  }, [playful])
  return (
    <strong id="wordmark" className={playful ? 'playful' : undefined}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="eveningGold" colorInterpolationFilters="sRGB">
          {/* Shade by luminance so only the brightest reflections keep their intensity. */}
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".46 .46 .48 .51 .54 .57 .61 .69 .97" />
            <feFuncG type="table" tableValues=".34 .34 .36 .40 .44 .49 .55 .65 .94" />
            <feFuncB type="table" tableValues=".52 .52 .51 .50 .50 .51 .54 .61 .88" />
            <feFuncA type="linear" slope="0" intercept="1" />
          </feComponentTransfer>
          <feBlend in2="SourceGraphic" mode="multiply" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </svg>
      <i className="wordmarkArt" aria-hidden="true">
        <img ref={emblem} className="emblem" src={playful ? logo : 'aurea-rays.webp'} alt="" />
      </i>
      {!playful && (
        <i className="pearlOrbit" aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => (
            <i
              key={index}
              className="pearl"
              style={{ '--angle': 15 + 30 * index + 'deg' } as React.CSSProperties}
            />
          ))}
        </i>
      )}
      <span>{playful ? 'Zaloupeau' : 'Auréa'}</span>
    </strong>
  )
}

function ThemeButton() {
  const root = document.documentElement
  const [dark, setDark] = useState(() => getComputedStyle(root).colorScheme === 'dark')
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    const refresh = () => setDark(getComputedStyle(root).colorScheme === 'dark')
    system.addEventListener('change', refresh)
    return () => system.removeEventListener('change', refresh)
  }, [root])
  return (
    <button
      className="modeButton"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Use light mode' : 'Use dark mode'}
      onClick={() => {
        const theme = dark ? 'light' : 'dark'
        root.dataset.theme = theme
        setDark(!dark)
        try {
          localStorage.setItem('aurea-theme', theme)
        } catch {
          // The choice still applies to this page when storage is disabled.
        }
      }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </>
        ) : (
          <path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z" />
        )}
      </svg>
    </button>
  )
}
