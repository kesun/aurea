import { session } from './session.ts'
import { readBackup } from '../../shared/inventory.ts'
import { isFashion } from './wardrobe.ts'
import { writeShared } from './sync.ts'
export function exportLibrary() {
  if (location.protocol === 'file:') {
    const a = document.createElement('a')
    a.download = 'Aurea-recovery.json'
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ aurea: 1, items: session.items, hairPrefs: session.hairPrefs })], {
        type: 'application/json',
      }),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)

    return
  }
  if (session.offline || session.busy) return
  if (!session.items.length && !Object.keys(session.hairPrefs).length)
    return alert('Add your own products before exporting.')
  location.href = '/export'
}

export async function importLibrary(file: File) {
  if (session.hubbyMode || session.busy) return
  try {
    const { items: next, hairPrefs: restored } = readBackup(JSON.parse(await file.text()))
    const clothingCount = next.filter(isFashion).length,
      archiveCount = next.filter((p) => p.archivedAt).length
    if (
      confirm(
        'Replace both collections with ' +
          (next.length - clothingCount - archiveCount) +
          ' active Beauty, ' +
          archiveCount +
          ' archived and ' +
          clothingCount +
          ' Fashion items?' +
          (!clothingCount && session.items.some(isFashion) ? ' This clears your wardrobe.' : ''),
      )
    ) {
      await writeShared(next, null, false, restored)
    }
  } catch {
    alert('Choose a valid Auréa backup.')
  }
}
