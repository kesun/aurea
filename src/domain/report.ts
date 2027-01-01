function readModel(text: string) {
  try {
    const obj: unknown = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj as Record<string, unknown>
  } catch {
    /* Preserve the original report for review even if the model failed. */
  }
  return {}
}
export function parseReport(report: string) {
  const sections = report
    .replace(/\r/g, '')
    .match(
      /^\s*ORIGINAL TEXT[ \t]*[:：]?\s*\n([\s\S]*?)\n\s*ENGLISH TRANSLATION[ \t]*[:：]?\s*\n([\s\S]*?)\n\s*FINAL JSON[ \t]*[:：]?\s*\n([\s\S]*)$/i,
    )
  if (!sections) return
  const raw = sections[1].normalize('NFKC').trim()
  const translated = sections[2].trim()
  const model = readModel(sections[3])
  return { raw, translated, model }
}
