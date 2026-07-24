/**
 * 碎片（Fragment）相关的共享类型定义
 * 后端与前端在结构上保持一致，便于协同开发。
 */

// 碎片的三种类型：纯文字 / 外链 / 图片
export type FragmentType = 'text' | 'link' | 'image'

// 八种可选颜色，用于筛选与卡片色条
export type ColorName =
  | 'red'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'cyan'
  | 'gray'

// 时间线筛选范围
export type TimeRange = 'all' | 'today' | 'week' | 'month'

// 碎片实体结构
export interface Fragment {
  id: string
  type: FragmentType
  content: string // 文字正文 / 链接 URL / 图片 URL 或 base64 dataURL
  note?: string // 备注
  tags: string[]
  color: ColorName
  createdAt: number // 创建时间（毫秒时间戳）
  updatedAt: number // 更新时间（毫秒时间戳）
}

// 创建碎片时的入参
export interface FragmentInput {
  type: FragmentType
  content: string
  note?: string
  tags?: string[]
  color?: ColorName
}

// 查询碎片的过滤条件
export interface FragmentQuery {
  colors?: ColorName[] // 支持多色同时筛选
  tag?: string
  range?: TimeRange
  keyword?: string
}

// 灵感碰撞返回结构
export interface CollideResult {
  pair: [Fragment, Fragment]
  hint: string // 自动生成的组合提示文字
}

// 标签聚合统计
export interface TagStat {
  name: string
  count: number
}

// 颜色聚合统计
export interface ColorStat {
  color: ColorName
  count: number
}

// /api/meta 返回的聚合信息
export interface MetaInfo {
  total: number
  tags: TagStat[]
  colors: ColorStat[]
  ranges: Record<TimeRange, number>
}

// 统一响应包装
export interface ApiResponse<T = unknown> {
  ok: boolean
  data?: T
  error?: string
}

// 8 种颜色对应的实际色值（用于卡片色条与筛选圆点）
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

// 颜色中文名（用于生成提示语）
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

// 类型中文名
export const TYPE_LABEL: Record<FragmentType, string> = {
  text: '文字',
  link: '链接',
  image: '图片',
}
