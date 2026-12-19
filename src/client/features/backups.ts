import { $ } from './controls.ts'
import { session } from './session.ts'
import { readBackup } from '../../shared/inventory.ts'
import { isFashion } from './wardrobe.ts'
import { writeShared } from './sync.ts'
export function bindBackups() {
  $('data').onclick = () => $('back').showModal()

  $('download').onclick = () => {
    if (!session.items.length && !Object.keys(session.hairPrefs).length)
      return alert('Add your own products before exporting.')
    location.href = '/export'
  }

  $('upload').onchange = async (e) => {
    try {
      const { items: next, hairPrefs: restored } = readBackup(
        JSON.parse(await (e.target as HTMLInputElement).files![0].text()),
      )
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
    } finally {
      ;(e.target as HTMLInputElement).value = ''
    }
  }
}
