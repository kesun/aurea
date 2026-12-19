import { useConnection, isReadOnly } from '../stores/connection.ts'
import { currentInventory } from '../api/library.ts'

import { readBackup } from '../../shared/inventory.ts'
import { isFashion } from './wardrobe.ts'
import { writeShared } from './sync.ts'
export function exportLibrary() {
  if (location.protocol === 'file:') {
    const a = document.createElement('a')
    a.download = 'Aurea-recovery.json'
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            aurea: 1,
            items: currentInventory().items,
            hairPrefs: currentInventory().hairPrefs ?? {},
          }),
        ],
        {
          type: 'application/json',
        },
      ),
    )
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)

    return
  }
  if (useConnection.getState().offline || useConnection.getState().busy) return
  if (!currentInventory().items.length && !Object.keys(currentInventory().hairPrefs ?? {}).length)
    return alert('Add your own products before exporting.')
  location.href = '/export'
}

export async function importLibrary(file: File, close: () => void) {
  if (isReadOnly() || useConnection.getState().busy) return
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
          (!clothingCount && currentInventory().items.some(isFashion) ? ' This clears your wardrobe.' : ''),
      )
    ) {
      await writeShared(next, close, false, restored)
    }
  } catch {
    alert('Choose a valid Auréa backup.')
  }
}
