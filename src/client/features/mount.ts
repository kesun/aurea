import { session } from './session.ts'
import './controls.ts'
import { bindPreferences } from './preferences.ts'
import { bindEditorOptions } from './editorOptions.ts'
import { bindSampling } from './sampling.ts'
import { bindPhotos } from './photos.ts'
import { bindSuggestions } from './suggestions.ts'
import { bindEditor } from './editor.ts'
import { bindDetection } from './detection.ts'
export function mount() {
  const controller = new AbortController()
  const signal = controller.signal
  bindPreferences()
  bindEditorOptions(signal)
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
