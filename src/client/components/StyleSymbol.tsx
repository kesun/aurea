const styleFaces = {
  Romantic: ['#863f43', '#df7884', '#ba355a', 'M5 20Q2 1 20 3T35 19Q26 18 23 8Q19 15 9 15Q10 19 5 20'],
  Elegant: ['#43232d', '#c39078', '#9b2440', 'M5 18Q4 1 20 3T35 19Q28 17 26 7Q20 14 5 18'],
  Streetwear: ['#302539', '#719ec6', '#b64d63', 'M5 19Q4 1 20 3T35 18L28 12L30 16L16 10L12 16L10 13Z'],
  Goth: ['#2c1c39', '#70416b', '#481632', 'M6 17Q5 1 20 3T34 17L27 9L20 15L13 9Z'],
  Y2K: ['#744778', '#66c9fa', '#dd4189', 'M5 18Q4 0 20 3Q36 1 35 18Q25 16 20 7Q15 16 5 18'],
  Bold: ['#422033', '#eb3968', '#a00432', 'M5 19Q3 1 20 3T35 18L28 8Q20 16 5 19'],
  Natural: ['#704129', '#ad724f', '#ac5044', 'M5 19Q4 2 19 3T35 17Q22 13 16 7Q14 15 5 19'],
  'Soft glam': ['#774434', '#ffd493', '#a34052', 'M5 20Q2 2 19 3T35 19Q26 16 24 8Q18 15 5 20'],
  Coquette: ['#71384b', '#f78ea3', '#c42357', 'M5 18Q3 1 20 3T35 18L29 13L28 16L19 14L17 10L16 15L10 16Z'],
}

export function StyleSymbol({ name }: { name: keyof typeof styleFaces }) {
  const skin = '#e8c6af'
  const [hair, shadow, lip, fringe] = styleFaces[name]
  const ornaments = {
    Romantic: (
      <>
        <path fill="#659653" d="M9 11Q0 14 1 5Q7 5 9 11M9 11Q9 2 17 3Q17 10 9 11" />
        <path fill="#c52c55" d="M3 10Q1 6 6 5Q9 0 13 5Q18 7 14 12Q12 17 7 14Q2 15 3 10" />
        <path fill="#ffacb4" d="M5 7Q9 6 11 12Q7 14 5 7M13 6Q8 3 8 7Q10 6 11 8L12 10Z" />
      </>
    ),
    Elegant: (
      <>
        <path stroke="#f7cf83" strokeWidth="2" d="M5 25v6m30-6v6" />
        <g fill="#fff6d8">
          <circle cx="5" cy="31" r="3" />
          <circle cx="35" cy="31" r="3" />
          <circle cx="11" cy="9" r="2" />
          <circle cx="15" cy="7" r="1.7" />
          <circle cx="19" cy="5.5" r="1.4" />
        </g>
      </>
    ),
    Streetwear: (
      <>
        <path fill="#465790" d="M3 14Q4 1 19 1Q34 1 36 14Z" />
        <path fill="#829fe1" d="M2 14Q19 8 36 12L40 16Q23 14 5 16Z" />
        <path fill="#fff1b1" d="M22 2L23 5L27 6L24 8L24 11L21 9L18 11L19 7L17 5L21 5Z" />
      </>
    ),
    Goth: (
      <>
        <path fill="#f9dea1" d="M22 5a4 4 0 1 0 3 5q-5 1-3-5" />
      </>
    ),
    Y2K: (
      <>
        <path fill="#fff49c" d="m9 5 1.5 4L15 10l-4 2-1 4-2-4-4-1 4-2Zm21 19 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
      </>
    ),
    Bold: (
      <>
        <path fill="#ffbc55" d="m33 20-5 6h3l-1 5 6-7h-4Z" />
      </>
    ),
    Natural: (
      <>
        <path fill="#719450" d="M30 13Q21 3 31 3l1 7q1-7 7-6-1 8-9 9" />
        <path stroke="#985433" strokeWidth="1.6" strokeLinecap="round" d="M12 27h0m3-1h0m10 0h0m3 1h0" />
      </>
    ),
    'Soft glam': (
      <>
        <g fill="#fff7d9">
          <circle cx="5" cy="28" r="2.5" />
          <circle cx="35" cy="28" r="2.5" />
          <path d="m30 3 1.6 5 4.4 1.5-4.4 1.4L30 16l-1.4-5-4.6-1.5L28.6 8Z" />
        </g>
      </>
    ),
    Coquette: (
      <>
        <path fill="#ff97b6" stroke="#94294e" d="M29 8Q18-3 20 9q0 6 9 1 12 6 9-5-1-4-9 3Z" />
        <circle fill="#fff4d9" cx="29" cy="9" r="2.4" />
      </>
    ),
  }
  const wing = name === 'Goth' || name === 'Bold'
  // Keep the lid low, with a fine lash line and a soft highlight beneath the eye.
  const liner = wing ? 'M5.5 18.5 10 20Q14 18.5 18 22Q13 20.3 9 22Z' : 'M8 20Q13 18.2 18 22Q13 20.7 9 22Z'

  const eye = (
    <>
      <path d="M8 17.5Q12 15.8 17 17" stroke={hair} strokeWidth="1.35" fill="none" strokeLinecap="round" />
      <path fill={shadow} d="M8 21Q12 15 18 22L13 23Z" />
      <path fill="#fff7ed" d="M9 21Q13 19 18 22Q13 26 9 21" />
      <circle cx="13.6" cy="21.8" r="1.95" fill="#382129" />
      <circle cx="14.3" cy="21.5" r=".55" fill="white" />
      <path fill="#281723" d={liner} />
      <path d="M11 24Q14 25 16 24" fill="none" stroke="#fff1db" opacity=".68" />
      <ellipse cx="12.5" cy="26" rx="4" ry="2" fill="#ed607a" opacity={name === 'Coquette' ? 0.65 : 0.28} />
    </>
  )
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="32" height="32">
      <g fill={hair}>
        <path d="M4 35Q-2 1 20 2T36 35Q20 41 4 35" />
        {name === 'Y2K' && (
          <>
            <circle cx="7" cy="9" r="7" />
            <circle cx="33" cy="9" r="7" />
          </>
        )}
      </g>
      <path fill={skin} d="M5.5 18Q6 5 20 5T34.5 18Q35 29 26 35Q20 40 14 35Q5 29 5.5 18" />
      <path fill={hair} d={fringe} />
      {eye}
      <g transform="translate(40) scale(-1 1)">{eye}</g>
      <path d="M19 26.5q1 1 2 0" fill="none" stroke="#a8584a" strokeLinecap="round" opacity=".6" />
      <path fill={lip} d="M15 30q3-2 5-1 2-1 5 1-5 7-10 0" />
      {ornaments[name]}
    </svg>
  )
}
