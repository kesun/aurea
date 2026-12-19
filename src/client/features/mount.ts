import { session } from './session.ts'
import './controls.ts'
import { bindAttributes } from './attributes.ts'
import { bindHairstyles } from './hairstyles.ts'
import { bindWardrobe } from './wardrobe.ts'
import { bindOptions } from './options.ts'
import { bindPreferences } from './preferences.ts'
import { bindEditorOptions } from './editorOptions.ts'
import { bindCatalog } from './catalog.ts'
import { bindStock } from './stock.ts'
import { bindOrdering } from './ordering.ts'
import { bindGrid } from './grid.ts'
import { bindBulk } from './bulk.ts'
import { bindGallery } from './gallery.ts'
import { bindPlayground } from './playground.ts'
import { bindLookPhotos } from './lookPhotos.ts'
import { bindInstructions } from './instructions.ts'
import { bindSurprise } from './surprise.ts'
import { bindCoverage } from './coverage.ts'
import { bindLook } from './look.ts'
import { bindNavigation } from './navigation.ts'
import { bindSummary } from './summary.ts'
import { bindCollection } from './collection.ts'
import { bindSampling } from './sampling.ts'
import { bindPhotos } from './photos.ts'
import { bindSuggestions } from './suggestions.ts'
import { bindEditor } from './editor.ts'
import { bindDetection } from './detection.ts'
import { bindSaveProduct } from './saveProduct.ts'
import { bindBackups } from './backups.ts'
import { bindDialogs } from './dialogs.ts'
import { startApp } from './sync.ts'
export function mount() {
  const controller = new AbortController()
  const signal = controller.signal
  bindAttributes()
  bindHairstyles()
  bindWardrobe()
  bindOptions()
  bindPreferences()
  bindEditorOptions(signal)
  bindCatalog(signal)
  bindStock()
  bindOrdering()
  bindGrid()
  bindBulk()
  bindGallery()
  bindPlayground()
  bindLookPhotos(signal)
  bindInstructions()
  bindSurprise()
  bindCoverage(signal)
  bindLook()
  bindNavigation()
  bindSummary()
  bindCollection(signal)
  bindSampling()
  bindPhotos()
  bindSuggestions(signal)
  bindEditor()
  bindDetection()
  bindSaveProduct()
  bindBackups()
  bindDialogs(signal)
  startApp(signal)
  return () => {
    controller.abort()
    session.productWindow?.dispose()
    session.productWindow = null
    session.reading?.abort()
    session.reading = null
    session.loadVersion++
    session.editVersion++
  }
}
