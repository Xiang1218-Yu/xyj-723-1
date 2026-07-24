/**
 * 碎片业务逻辑层
 * - 列表查询（颜色/标签/时间/关键词多维度筛选）
 * - 创建 / 更新 / 删除
 * - 聚合元信息（标签云、颜色统计、时间分布）
 * - 随机抽取两张用于灵感碰撞
 */
import { nanoid } from 'nanoid'
import { getData, flushToDisk } from './store.js'
import { secureRandomInt } from '../utils/secureRandom.js'
import type {
  Fragment,
  FragmentInput,
  FragmentQuery,
  ColorName,
  TimeRange,
  MetaInfo,
  TagStat,
  ColorStat,
} from '../types.js'

// 合法颜色集合，用于校验
const VALID_COLORS: ColorName[] = [
  'red',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'cyan',
  'gray',
]
const VALID_TYPES = ['text', 'link', 'image']
const VALID_RANGES: TimeRange[] = ['all', 'today', 'week', 'month']

// 默认颜色（用户未指定时）
const DEFAULT_COLOR: ColorName = 'gray'

/**
 * 获取某时间范围的起始时间戳（毫秒）
 */
function rangeToTimestamp(range: TimeRange): number {
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  switch (range) {
    case 'today':
      return now - dayMs
    case 'week':
      return now - 7 * dayMs
    case 'month':
      return now - 30 * dayMs
    case 'all':
    default:
      return 0
  }
}

/**
 * 读取全部碎片并按创建时间倒序返回
 * 注：store.getData() 返回的 fragments 已是强类型 Fragment[]，无需断言
 */
export async function listAllFragments(): Promise<Fragment[]> {
  const data = await getData()
  return [...data.fragments].sort((a, b) => b.createdAt - a.createdAt)
}

/**
 * 根据查询条件筛选碎片
 */
export async function listFragments(
  query: FragmentQuery,
): Promise<{ list: Fragment[]; total: number }> {
  let list = await listAllFragments()

  // 颜色筛选（支持多色）
  if (query.colors && query.colors.length > 0) {
    const colorSet = new Set(query.colors)
    list = list.filter((f) => colorSet.has(f.color))
  }

  // 标签筛选（单标签；若需要多标签与关系可后续扩展）
  if (query.tag) {
    const target = query.tag.trim().toLowerCase()
    list = list.filter((f) =>
      f.tags.some((t) => t.toLowerCase() === target),
    )
  }

  // 时间范围筛选
  if (query.range && VALID_RANGES.includes(query.range) && query.range !== 'all') {
    const since = rangeToTimestamp(query.range)
    list = list.filter((f) => f.createdAt >= since)
  }

  // 关键词筛选（同时匹配正文、备注、标签）
  if (query.keyword && query.keyword.trim()) {
    const kw = query.keyword.trim().toLowerCase()
    list = list.filter((f) => {
      const haystack = [
        f.content,
        f.note ?? '',
        ...(f.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(kw)
    })
  }

  return { list, total: list.length }
}

/**
 * 根据 ID 获取单个碎片
 */
export async function getFragmentById(id: string): Promise<Fragment | null> {
  const data = await getData()
  return data.fragments.find((f) => f.id === id) ?? null
}

/**
 * 规范化标签数组：去空、去重、去首尾空格
 */
function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    if (typeof raw !== 'string') continue
    const t = raw.trim()
    if (!t) continue
    const key = t.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(t)
  }
  return result
}

/**
 * 创建一条新碎片
 */
export async function createFragment(input: FragmentInput): Promise<Fragment> {
  if (!VALID_TYPES.includes(input.type)) {
    throw new Error(`非法的碎片类型: ${input.type}`)
  }
  if (!input.content || !input.content.trim()) {
    throw new Error('碎片内容不能为空')
  }
  const now = Date.now()
  const fragment: Fragment = {
    id: nanoid(10),
    type: input.type,
    content: input.content.trim(),
    note: input.note?.trim() || undefined,
    tags: normalizeTags(input.tags),
    color:
      input.color && VALID_COLORS.includes(input.color)
        ? input.color
        : DEFAULT_COLOR,
    createdAt: now,
    updatedAt: now,
  }
  const data = await getData()
  data.fragments.push(fragment)
  await flushToDisk()
  return fragment
}

/**
 * 更新一条碎片；仅提供的字段会被覆盖
 */
export async function updateFragment(
  id: string,
  patch: Partial<FragmentInput>,
): Promise<Fragment | null> {
  const data = await getData()
  const list = data.fragments
  const idx = list.findIndex((f) => f.id === id)
  if (idx === -1) return null
  const current = list[idx]
  const updated: Fragment = {
    ...current,
    type: patch.type ?? current.type,
    content:
      patch.content !== undefined ? patch.content.trim() : current.content,
    note:
      patch.note !== undefined
        ? patch.note.trim() || undefined
        : current.note,
    tags: patch.tags !== undefined ? normalizeTags(patch.tags) : current.tags,
    color:
      patch.color && VALID_COLORS.includes(patch.color)
        ? patch.color
        : current.color,
    updatedAt: Date.now(),
  }
  if (!updated.content) throw new Error('碎片内容不能为空')
  list[idx] = updated
  await flushToDisk()
  return updated
}

/**
 * 删除一条碎片
 */
export async function deleteFragment(id: string): Promise<boolean> {
  const data = await getData()
  const list = data.fragments
  const idx = list.findIndex((f) => f.id === id)
  if (idx === -1) return false
  list.splice(idx, 1)
  await flushToDisk()
  return true
}

/**
 * 聚合元信息：标签云、颜色统计、时间分布
 */
export async function getMeta(): Promise<MetaInfo> {
  const list = await listAllFragments()
  const tagMap = new Map<string, number>()
  const colorMap = new Map<ColorName, number>(
    VALID_COLORS.map((c) => [c, 0]),
  )
  const ranges: Record<TimeRange, number> = {
    all: list.length,
    today: 0,
    week: 0,
    month: 0,
  }

  const dayMs = 24 * 60 * 60 * 1000
  const now = Date.now()

  for (const f of list) {
    // 标签统计
    for (const tag of f.tags) {
      tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1)
    }
    // 颜色统计
    colorMap.set(f.color, (colorMap.get(f.color) ?? 0) + 1)
    // 时间范围统计
    const age = now - f.createdAt
    if (age <= dayMs) ranges.today += 1
    if (age <= 7 * dayMs) ranges.week += 1
    if (age <= 30 * dayMs) ranges.month += 1
  }

  const tags: TagStat[] = [...tagMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  const colors: ColorStat[] = VALID_COLORS.map((color) => ({
    color,
    count: colorMap.get(color) ?? 0,
  }))

  return { total: list.length, tags, colors, ranges }
}

/**
 * 从符合筛选条件的碎片中随机抽取两张
 * 若不足 2 张则返回 null
 */
export async function pickRandomPair(
  query: FragmentQuery,
): Promise<[Fragment, Fragment] | null> {
  const { list } = await listFragments(query)
  if (list.length < 2) return null
  // 使用加密安全随机数抽取两个不重复元素（拒绝采样，无模偏差）
  const firstIdx = secureRandomInt(list.length)
  const first = list[firstIdx]
  // 在剩余元素中均匀抽取第二个
  let secondIdx = secureRandomInt(list.length - 1)
  if (secondIdx >= firstIdx) secondIdx += 1
  const second = list[secondIdx]
  return [first, second]
}
