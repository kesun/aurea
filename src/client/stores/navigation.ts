import { create } from 'zustand'
export const destinations = {
  beauty: ['collection', 'library', 'playground'],
  fashion: ['wardrobe', 'hair', 'outfit'],
  atelier: ['concierge', 'atelierPlayground', 'lookbook'],
} as const
export type World = keyof typeof destinations
export type View = (typeof destinations)[World][number]
export const worlds = Object.keys(destinations) as World[]
type Navigation = { world: World; last: { [K in World]: (typeof destinations)[K][number] } }
export const useNavigation = create<Navigation>(() => ({
  world: 'beauty',
  last: {
    beauty: destinations.beauty[0],
    fashion: destinations.fashion[0],
    atelier: destinations.atelier[0],
  },
}))
export function currentView({ world, last }: Navigation) {
  return last[world]
}
export function browsesInventory(view: View) {
  return view === 'collection' || view === 'library' || view === 'wardrobe'
}
export function restoreNavigation(saved: Partial<Navigation>) {
  const last = { ...useNavigation.getInitialState().last }
  for (const world of worlds) {
    const view = saved.last?.[world]
    if (view && destinations[world].some((v) => v === view)) Object.assign(last, { [world]: view })
  }
  useNavigation.setState({
    world: saved.world && worlds.includes(saved.world) ? saved.world : 'beauty',
    last,
  })
}
