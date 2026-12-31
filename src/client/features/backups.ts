import { useConnection, isReadOnly } from '../stores/connection.ts'
import { currentInventory } from '../api/library.ts'

import { readBackup } from '../../shared/inventory.ts'
import { isFashion } from './wardrobe.ts'
import { writeShared } from './sync.ts'
export async function exportLibrary() {
  if (useConnection.getState().offline || useConnection.getState().busy) return
  if (
    !currentInventory().inbox?.length &&
    !currentInventory().lookbook?.length &&
    !currentInventory().items.length &&
    !Object.keys(currentInventory().hairPrefs ?? {}).length
  )
    return alert('Add your own products before exporting.')
  try {
    const response = await fetch('/export', { cache: 'no-store' })
    if (!response.ok) throw Error()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await response.blob())
    link.download = 'Aurea-' + new Date().toISOString().slice(0, 10) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  } catch {
    alert('Could not export the backup. Check your connection and try again.')
  }
}

export async function importLibrary(file: File, close: () => void) {
  if (isReadOnly() || useConnection.getState().busy) return
  try {
    const { items: next, hairPrefs: restored, lookbook, inbox } = readBackup(JSON.parse(await file.text()))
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
          (inbox ? ' This replaces the inbox with ' + inbox.length + ' drafts.' : '') +
          (lookbook ? ' This also replaces Lookbook with ' + lookbook.length + ' saved looks.' : '') +
          (!clothingCount && currentInventory().items.some(isFashion) ? ' This clears your wardrobe.' : ''),
      )
    ) {
      await writeShared('import', next, { afterSave: close, hairPrefs: restored, lookbook, inbox })
    }
  } catch {
    alert('Choose an Auréa version 2 backup. Older formats are unsupported.')
  }
}
