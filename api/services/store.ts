/**
 * 轻量级 JSON 文件存储
 * - 进程内维护内存缓存
 * - 写盘使用防抖，避免高频写入
 * - 启动时从 data/fragments.json 加载
 */
import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// ESM 下获取 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 数据文件路径（位于 api/data/fragments.json）
const DATA_DIR = path.resolve(__dirname, '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'fragments.json')

// 内存中的数据结构
interface DataShape {
  fragments: unknown[]
}

// 内存缓存
let memoryCache: DataShape | null = null
// 防抖写盘定时器
let writeTimer: ReturnType<typeof setTimeout> | null = null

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
 * 从磁盘读取数据到内存
 */
export async function loadFromDisk(): Promise<DataShape> {
  await ensureDir()
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8')
    memoryCache = JSON.parse(raw) as DataShape
  } catch (err) {
    // 文件不存在时初始化为空
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      memoryCache = { fragments: [] }
      await flushToDisk()
    } else {
      throw err
    }
  }
  return memoryCache as DataShape
}

/**
 * 获取内存中的数据（如未加载则先加载）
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
