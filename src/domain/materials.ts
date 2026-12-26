const spellings = new Map(
  [
    'PU PVC TPU EVA ABS PET rPET PE PP PTFE PBT TPE UV HDPE LDPE EPDM SBR',
    'GORE-TEX TENCEL LYCRA Lurex Velcro Kevlar Pima Supima Merino',
    'Mongolian Egyptian Japanese Italian French English Indian Chinese Spanish Turkish',
  ]
    .join(' ')
    .split(' ')
    .map((name) => [name.toLowerCase(), name]),
)

function materialName(part: string) {
  const text = part.trim().toLowerCase()
  return text.replace(
    /[\p{L}\p{M}]+(?:-tex\b)?/gu,
    (word: string, offset: number) =>
      spellings.get(word) ?? (offset === 0 ? word[0].toUpperCase() + word.slice(1) : word),
  )
}

export function materialNames(text = '', selected: string[] = []) {
  return [...new Set([...selected, ...text.split(',')].map(materialName).filter(Boolean))]
}

export function formatMaterials(text: string) {
  return materialNames(text).join(', ')
}
