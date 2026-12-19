import { $ } from './controls.ts'
import { aesthetics, createCombo } from '../../engines/makeup.ts'
import type { LookPick } from './types.ts'
import { session } from './session.ts'
import { pairScent } from '../../engines/fragrance.ts'
import { currentScent } from './preparation.ts'
import { setGuideSteps } from './instructions.ts'
import { changeLook } from './look.ts'

const styleFaces = {
  Goth: ['#2c1c39', '#70416b', '#481632', 'M6 17Q5 1 20 3T34 17L27 9L20 15L13 9Z'],
  Y2K: ['#744778', '#66c9fa', '#dd4189', 'M5 18Q4 0 20 3Q36 1 35 18Q25 16 20 7Q15 16 5 18'],
  Bold: ['#422033', '#eb3968', '#a00432', 'M5 19Q3 1 20 3T35 18L28 8Q20 16 5 19'],
  Natural: ['#704129', '#ad724f', '#ac5044', 'M5 19Q4 2 19 3T35 17Q22 13 16 7Q14 15 5 19'],
  'Soft glam': ['#774434', '#ffd493', '#a34052', 'M5 20Q2 2 19 3T35 19Q26 16 24 8Q18 15 5 20'],
  Coquette: ['#71384b', '#f78ea3', '#c42357', 'M5 18Q3 1 20 3T35 18L29 13L28 16L19 14L17 10L16 15L10 16Z'],
}

function styleSymbol(name: string) {
  const skin = '#e8c6af'
  const [hair, shadow, lip, fringe] = styleFaces[name as keyof typeof styleFaces]
  const ornaments = {
    Goth: '<path fill="#f9dea1" d="M22 5a4 4 0 1 0 3 5q-5 1-3-5"/>',
    Y2K: '<path fill="#fff49c" d="m9 5 1.5 4L15 10l-4 2-1 4-2-4-4-1 4-2Zm21 19 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
    Bold: '<path fill="#ffbc55" d="m33 20-5 6h3l-1 5 6-7h-4Z"/>',
    Natural:
      '<path fill="#719450" d="M30 13Q21 3 31 3l1 7q1-7 7-6-1 8-9 9"/><path stroke="#985433" stroke-width="1.6" stroke-linecap="round" d="M12 27h0m3-1h0m10 0h0m3 1h0"/>',
    'Soft glam':
      '<g fill="#fff7d9"><circle cx="5" cy="28" r="2.5"/><circle cx="35" cy="28" r="2.5"/><path d="m30 3 1.6 5 4.4 1.5-4.4 1.4L30 16l-1.4-5-4.6-1.5L28.6 8Z"/></g>',
    Coquette:
      '<path fill="#ff97b6" stroke="#94294e" d="M29 8Q18-3 20 9q0 6 9 1 12 6 9-5-1-4-9 3Z"/><circle fill="#fff4d9" cx="29" cy="9" r="2.4"/>',
  }
  const wing = name === 'Goth' || name === 'Bold'
  // Keep the lid low, with a fine lash line and a soft highlight beneath the eye.
  const liner = wing ? 'M5.5 18.5 10 20Q14 18.5 18 22Q13 20.3 9 22Z' : 'M8 20Q13 18.2 18 22Q13 20.7 9 22Z'
  const eye =
    '<path d="M8 17.5Q12 15.8 17 17" stroke="' +
    hair +
    '" stroke-width="1.35" fill="none" stroke-linecap="round"/>' +
    '<path fill="' +
    shadow +
    '" d="M8 21Q12 15 18 22L13 23Z"/>' +
    '<path fill="#fff7ed" d="M9 21Q13 19 18 22Q13 26 9 21"/>' +
    '<circle cx="13.6" cy="21.8" r="1.95" fill="#382129"/><circle cx="14.3" cy="21.5" r=".55" fill="white"/>' +
    '<path fill="#281723" d="' +
    liner +
    '"/><path d="M11 24Q14 25 16 24" fill="none" stroke="#fff1db" opacity=".68"/>' +
    '<ellipse cx="12.5" cy="26" rx="4" ry="2" fill="#ed607a" opacity="' +
    (name === 'Coquette' ? 0.65 : 0.28) +
    '"/>'
  return (
    '<svg aria-hidden="true" viewBox="0 0 40 40" width="32" height="32"><g fill="' +
    hair +
    '"><path d="M4 35Q-2 1 20 2T36 35Q20 41 4 35"/>' +
    (name === 'Y2K' ? '<circle cx="7" cy="9" r="7"/><circle cx="33" cy="9" r="7"/>' : '') +
    '</g><path fill="' +
    skin +
    '" d="M5.5 18Q6 5 20 5T34.5 18Q35 29 26 35Q20 40 14 35Q5 29 5.5 18"/><path fill="' +
    hair +
    '" d="' +
    fringe +
    '"/>' +
    eye +
    '<g transform="translate(40) scale(-1 1)">' +
    eye +
    '</g><path d="M19 26.5q1 1 2 0" fill="none" stroke="#a8584a" stroke-linecap="round" opacity=".6"/><path fill="' +
    lip +
    '" d="M15 30q3-2 5-1 2-1 5 1-5 7-10 0"/>' +
    ornaments[name as keyof typeof ornaments] +
    '</svg>'
  )
}

function showStyles(open: boolean) {
  $('styleChoices').hidden = !open
  $('surprise').setAttribute('aria-expanded', String(open))
}
export function bindSurprise() {
  $('styleChoices').innerHTML = aesthetics
    .map(
      (a, i) =>
        '<button data-style="' +
        i +
        '"><b>' +
        styleSymbol(a.name) +
        a.name +
        '</b><small>' +
        a.mood +
        '</small></button>',
    )
    .join('')

  try {
    $('onePalette').checked = localStorage.getItem('aurea-one-palette') === 'true'
  } catch {}

  $('onePalette').onchange = () => {
    try {
      localStorage.setItem('aurea-one-palette', String($('onePalette').checked))
    } catch {}
  }

  $('surprise').onclick = () => showStyles($('styleChoices').hidden)

  $('styleChoices').onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-style]')
    if (!b) return
    const next: LookPick[] = createCombo(
      session.playRows,
      Number(b.dataset.style),
      session.look,
      Math.random,
      $('onePalette').checked,
    )
    if (!next.length) return
    const scent = pairScent(session.items, next[0].style!, currentScent()?.key)
    if (scent) for (const x of next) x.scentKey = scent.key
    setGuideSteps(false)
    changeLook(next)
    $('lookGuide').open = true
    const tips = $('lookGuide').querySelector?.<HTMLDetailsElement>('.guideTips')
    if (tips) tips.open = false
  }
}
