import { session } from './session.ts'
import './controls.ts'
import { bindAttributes } from './attributes.ts'
import { bindPreferences } from './preferences.ts'
import { bindEditorOptions } from './editorOptions.ts'
import { bindPlayground } from './playground.ts'
import { bindLookPhotos } from './lookPhotos.ts'
import { bindInstructions } from './instructions.ts'
import { bindSurprise } from './surprise.ts'
import { bindCoverage } from './coverage.ts'
import { bindLook } from './look.ts'
import { bindSampling } from './sampling.ts'
import { bindPhotos } from './photos.ts'
import { bindSuggestions } from './suggestions.ts'
import { bindEditor } from './editor.ts'
import { bindDetection } from './detection.ts'
export function mount() {
  const controller = new AbortController()
  const signal = controller.signal
  bindAttributes()
  bindPreferences()
  bindEditorOptions(signal)
  bindPlayground()
  bindLookPhotos(signal)
  bindInstructions()
  bindSurprise()
  bindCoverage(signal)
  bindLook()
  bindSampling()
  bindPhotos()
  bindSuggestions(signal)
  bindEditor()
  bindDetection()
  return () => {
    controller.abort()
    session.reading?.abort()
    session.reading = null
    session.loadVersion++
    session.editVersion++
  }
}
