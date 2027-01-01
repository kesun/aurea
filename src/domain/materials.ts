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

const fibres = new Map<string, string>()
for (const group of [
  'Cotton|coton|algodón|algodão|cotone|baumwolle|katoen|pamuk|bawełna|хлопок|綿|棉|면',
  'Elastane|elastan|élasthanne|elasthanne|élasthane|elastano|elastam|spandex|elastaan|эластан|氨纶|氨綸|ポリウレタン|폴리우레탄',
  'Polyester|poliéster|poliestere|полиэстер|涤纶|聚酯纤维|聚酯纖維|ポリエステル|폴리에스터',
  'Polyamide|polyamid|poliamida|poliammide|锦纶|錦綸',
  'Nylon|ナイロン|尼龙|尼龍|나일론',
  'Wool|laine|lana|wolle|lã|wol|шерсть|羊毛|毛|ウール|울',
  'Linen|lin|lino|leinen|linho|亚麻|亞麻|リネン',
  'Silk|soie|seda|seta|seide|真丝|真絲|絹|シルク',
  'Viscose|viskose|viscosa|вискоза|粘纤',
  'Rayon|レーヨン|레이온',
  'Acrylic|acrylique|acrílico|acrilico|acryl|アクリル|腈纶',
  'Cashmere|cachemire|kaschmir|羊绒|羊絨|カシミヤ',
  'Leather|cuir|cuero|pelle|leder|本革|真皮',
  'Recycled polyester|polyester recyclé|poliéster reciclado|poliestere riciclato',
  'Organic cotton|coton biologique|algodón orgánico|cotone biologico',
]) {
  const [english, ...translations] = group.split('|')
  for (const name of translations) fibres.set(name, english)
}

function splitMaterials(text: string) {
  return text
    .normalize('NFKC')
    .replace(/\b(?:ca|rn)\s*[:#-]?\s*\d+\b/gi, '')
    .replace(/\d+(?:[.,]\d+)?\s*%/g, ',')
    .split(/[,;|/\n、]+/)
    .map((part) =>
      part
        .trim()
        .replace(
          /^(?:shell|lining|outer|filling|body|doublure|extérieur|forro|表地|裏地)(?=\s|:|$)\s*:?\s*/i,
          '',
        ),
    )
}

function materialName(part: string) {
  const text = part.trim().toLowerCase()
  return (
    fibres.get(text) ??
    text.replace(
      /[\p{L}\p{M}]+(?:-tex\b)?/gu,
      (word: string, offset: number) =>
        spellings.get(word) ?? (offset === 0 ? word[0].toUpperCase() + word.slice(1) : word),
    )
  )
}

export function materialNames(text = '', selected: string[] = []) {
  return [...new Set([...selected, ...splitMaterials(text)].map(materialName).filter(Boolean))]
}

export function formatMaterials(text: string) {
  return materialNames(text).join(', ')
}
