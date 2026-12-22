export function materialNames(text = '', selected: string[] = []) {
  const names = [...selected]
  const seen = new Set(names.map((name) => name.toLowerCase()))
  for (const part of text.split(',')) {
    const name = part.trim()
    const key = name.toLowerCase()
    if (!name || seen.has(key)) continue
    names.push(name)
    seen.add(key)
  }
  return names
}
