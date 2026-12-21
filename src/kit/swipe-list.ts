import type { GlassMaterial } from './glass-layer'

export type GlassSwipeListId = string | number
export type GlassSwipeListExitAnimation = 'particles' | 'slide' | 'scale' | 'fold' | 'liquid'

export interface GlassSwipeListAction {
  id: GlassSwipeListId
  label: string
  material?: GlassMaterial
  tint?: number
  color?: string
  radius?: number | string
  disabled?: boolean
}

export interface GlassSwipeListItem {
  id: GlassSwipeListId
  title: string
  description: string
  actions?: readonly GlassSwipeListAction[]
}

export interface GlassSwipeListProps {
  items: readonly GlassSwipeListItem[]
  actions?: readonly GlassSwipeListAction[]
  exitAnimation?: GlassSwipeListExitAnimation
  gap?: number | string
  radius?: number | string
  tint?: number
  blur?: number
  live?: boolean
  actionRadius?: number | string
  openLabel?: string
  closeLabel?: string
}
