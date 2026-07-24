/**
 * 前端使用的类型定义，与后端 api/types.ts 保持一致。
 */

export type FragmentType = 'text' | 'link' | 'image'

export type ColorName =
  | 'red'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'cyan'
  | 'gray'

export type TimeRange = 'all' | 'today' | 'week' | 'month'

export interface Fragment {
  id: string
  type: FragmentType
  content: string
  note?: string
  tags: string[]
  color: ColorName
  createdAt: number
  updatedAt: number
}

export interface FragmentInput {
  type: FragmentType
  content: string
  note?: string
  tags?: string[]
  color?: ColorName
}

export interface FragmentQuery {
  colors?: ColorName[]
  tag?: string
  range?: TimeRange
  keyword?: string
}

export interface CollideResult {
  pair: [Fragment, Fragment]
  hint: string
}

export interface TagStat {
  name: string
  count: number
}

export interface ColorStat {
  color: ColorName
  count: number
}

export interface MetaInfo {
  total: number
  tags: TagStat[]
  colors: ColorStat[]
  ranges: Record<TimeRange, number>
}

export interface ApiResponse<T = unknown> {
  ok: boolean
  data?: T
  error?: string
}

// 颜色 -> 色值（卡片色条与筛选圆点）
export const COLOR_HEX: Record<ColorName, string> = {
  red: '#E85D3F',
  yellow: '#E8B53F',
  green: '#3F6E5A',
  blue: '#3F58E8',
  purple: '#9C6BD4',
  pink: '#E88AA8',
  cyan: '#6B9DA8',
  gray: '#B8B0A0',
}

// 颜色中文名（用于筛选条 title）
export const COLOR_LABEL: Record<ColorName, string> = {
  red: '番茄红',
  yellow: '芥末黄',
  green: '墨绿',
  blue: '靛蓝',
  purple: '丁香紫',
  pink: '珊瑚粉',
  cyan: '青灰',
  gray: '暖灰',
}

export const ALL_COLORS: ColorName[] = [
  'red',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'cyan',
  'gray',
]

export const TYPE_LABEL: Record<FragmentType, string> = {
  text: '文字',
  link: '链接',
  image: '图片',
}
