import { create } from 'zustand'
export const beautyViews = ['collection', 'library', 'playground'] as const
export type BeautyView = (typeof beautyViews)[number]
export type FashionView = 'wardrobe' | 'hair' | 'outfit'
type Navigation = { fashion: boolean; fashionView: FashionView; beautyView: BeautyView }
export const useNavigation = create<Navigation>(() => ({
  fashion: false,
  fashionView: 'wardrobe',
  beautyView: 'collection',
}))
export function currentBeautyView(state: Navigation) {
  return state.fashion ? 'collection' : state.beautyView
}
export function viewSide(view: BeautyView, current: BeautyView) {
  return (['centre', 'next', 'prev'] as const)[
    (beautyViews.indexOf(view) - beautyViews.indexOf(current) + 3) % 3
  ]
}
