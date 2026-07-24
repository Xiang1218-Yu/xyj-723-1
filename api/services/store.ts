/**
 * 轻量级 JSON 文件存储
 * - 进程内维护强类型内存缓存（Fragment[]）
 * - 写盘使用防抖，避免高频写入
 * - 启动时从 data/fragments.json 加载，并做运行时校验，
 *   防止手改 JSON 或历史脏数据导致类型污染
 */
import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import type { Fragment, FragmentType, ColorName } from '../types.js'

// ESM 下获取 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 数据文件路径（位于 api/data/fragments.json）
const DATA_DIR = path.resolve(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'fragments.json')

// 合法枚举集合，用于运行时校验
const VALID_TYPES: ReadonlySet<FragmentType> = new Set(['text', 'link', 'image'])
const VALID_COLORS: ReadonlySet<ColorName> = new Set([
  'red',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'cyan',
  'gray',
])

/**
 * 内存中的数据结构——fragments 强类型为 Fragment[]，
 * 不再使用 unknown[]，从源头保证类型安全
 */
interface DataShape {
  fragments: Fragment[]
}

// 内存缓存（强类型）
let memoryCache: DataShape | null = null
// 防抖写盘定时器
let writeTimer: ReturnType<typeof setTimeout> | null = null

/**
 * 运行时类型守卫：判断任意值是否为合法的 Fragment
 * 在 JSON 反序列化后调用，避免脏数据进入缓存
 */
function isFragment(value: unknown): value is Fragment {
  if (typeof value !== 'object' || value === null) return false
  const obj = value as Record<string, unknown>
  return (
    typeof obj.id === 'string' &&
    typeof obj.type === 'string' &&
    VALID_TYPES.has(obj.type as FragmentType) &&
    typeof obj.content === 'string' &&
    (obj.note === undefined ||
      obj.note === null ||
      typeof obj.note === 'string') &&
    Array.isArray(obj.tags) &&
    obj.tags.every((t) => typeof t === 'string') &&
    typeof obj.color === 'string' &&
    VALID_COLORS.has(obj.color as ColorName) &&
    typeof obj.createdAt === 'number' &&
    typeof obj.updatedAt === 'number'
  )
}

/**
 * 把任意输入规范化为 Fragment[]：
 * - 非数组返回空数组
 * - 数组中非法条目会被过滤掉，并在控制台打印警告
 */
function sanitizeFragments(raw: unknown): Fragment[] {
  if (!Array.isArray(raw)) {
    console.warn('[store] fragments 字段不是数组，已重置为空')
    return []
  }
  const valid: Fragment[] = []
  for (const item of raw) {
    if (isFragment(item)) {
      valid.push(item)
    } else {
      console.warn('[store] 丢弃非法碎片记录:', JSON.stringify(item)?.slice(0, 120))
    }
  }
  return valid
}

/**
 * 解析原始 JSON 字符串为强类型 DataShape
 */
function parseDataShape(raw: string): DataShape {
  const parsed = JSON.parse(raw) as unknown
  if (typeof parsed !== 'object' || parsed === null) {
    return { fragments: [] }
  }
  const obj = parsed as Record<string, unknown>
  return { fragments: sanitizeFragments(obj.fragments) }
}

/**
 * 确保数据目录存在
 */
async function ensureDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
  } catch (err) {
    // 目录已存在则忽略
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
  }
}

/**
 * 从磁盘读取数据到内存（带运行时校验）
 */
export async function loadFromDisk(): Promise<DataShape> {
  await ensureDir()
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8')
    memoryCache = parseDataShape(raw)
  } catch (err) {
    // 文件不存在时初始化为空
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      memoryCache = { fragments: [] }
      await flushToDisk()
    } else {
      throw err
    }
  }
  return memoryCache
}

/**
 * 获取内存中的数据（如未加载则先加载）
 * 返回值类型为 DataShape，其中 fragments 已是 Fragment[]，
 * 调用方无需再做类型断言
 */
export async function getData(): Promise<DataShape> {
  if (!memoryCache) {
    await loadFromDisk()
  }
  return memoryCache as DataShape
}

/**
 * 将当前内存数据写回磁盘（防抖 300ms）
 */
export function flushToDisk(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (writeTimer) clearTimeout(writeTimer)
    writeTimer = setTimeout(async () => {
      try {
        await ensureDir()
        await fs.writeFile(
          DATA_FILE,
          JSON.stringify(memoryCache, null, 2),
          'utf-8',
        )
        resolve()
      } catch (err) {
        reject(err)
      }
    }, 300)
  })
}

/**
 * 强制立刻写盘（在测试或关停前使用）
 */
export async function flushNow(): Promise<void> {
  if (writeTimer) {
    clearTimeout(writeTimer)
    writeTimer = null
  }
  await ensureDir()
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(memoryCache, null, 2),
    'utf-8',
  )
}
