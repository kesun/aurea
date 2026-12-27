import type { View } from '../stores/navigation'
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
  atelierStudio: (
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
export function ViewIcon({ view }: { view: View }) {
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
