import type { HairPrefs } from '../../shared/inventory.ts'
import type { Hair, Group, Product, ResultRow, LookPick, Tier } from './types.ts'
import type { MakeupSource } from '../../engines/makeup.ts'
class Session {
  hairView = false
  hairPrefs: HairPrefs = {}
  hairActive: Hair | null = null
  wardrobeSets = new Map<string, Group>()
  fashion = false
  beautyView = 'collection'
  hubbyMode = false
  offline = false
  preferredMode = false
  revision = -1
  busy = false
  reading: AbortController | null = null
  items: Product[] = []
  mode = false
  target = ''
  current!: number
  cover = ''
  openPhoto = ''
  focusIndex = -1
  family = ''
  productWindow: { layout: () => void; dispose: () => void } | null = null
  selecting = false
  batchRows: ResultRow[] = []
  batchLibrary!: Product[] | null
  playing = false
  playKind = 'Eyeshadow'
  playRows: MakeupSource[] = []
  look: LookPick[] = []
  previousLook: LookPick[] | null = null
  pickOptions: LookPick[] = []
  tiers: Tier[] = []
  activeTier = 0
  loadVersion = 0
  editVersion = 0
  photoAction = 'select'
  original = document.createElement('canvas')
  whiteRef: string | null = null
  choosing = false
  pendingRef: string | null = null
  placePicked = false
  dismissHistory = () => {}
}
export const session = new Session()
