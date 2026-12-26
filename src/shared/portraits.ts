export const portraitsPerSheet = 9
export function portraitSheet(id: number) {
  return 'hair-' + Math.ceil(id / portraitsPerSheet) + '.webp'
}
