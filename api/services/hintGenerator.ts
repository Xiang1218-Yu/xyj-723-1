/**
 * 灵感碰撞提示语生成器
 * 根据两张卡片的类型、标签、颜色和内容关键词，
 * 生成"把 A 的 ___ 与 B 的 ___ 结合"类的创意提示。
 */
import type { Fragment, FragmentType, ColorName } from '../types.js'
import { COLOR_LABEL, TYPE_LABEL } from '../types.js'

// 不同类型组合对应的动作动词
const TYPE_VERBS: Record<FragmentType, string> = {
  text: '文字里的意象',
  link: '链接指向的世界',
  image: '画面里的构图',
}

// 从一段文字里抽出"代表词"（简易：取前 4-10 个字符，过滤空白）
function pickPhrase(text: string, maxLen = 14): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return '某种氛围'
  // 如果是 URL，取域名
  if (/^https?:\/\//i.test(clean)) {
    try {
      const u = new URL(clean)
      return u.hostname.replace(/^www\./, '')
    } catch {
      return clean
    }
  }
  // 是 dataURL，直接返回固定提示
  if (clean.startsWith('data:image')) return '这张图像'
  return clean.length > maxLen ? clean.slice(0, maxLen) + '…' : clean
}

// 创意动作模板（随机选一句）
const ACTION_TEMPLATES = [
  '嫁接成一个新的短篇开头',
  '组合成一张海报的视觉概念',
  '写成一首歌的副歌',
  '作为新产品功能的隐喻',
  '发展成一段 30 秒的短片',
  '做成一枚徽章的图案',
  '作为今天日记的第一句话',
  '扩展成一段对话场景',
  '变成一道菜的名字与做法',
  '重新包装成一个播客选题',
]

// 关系连接词
const CONNECTORS = ['遇见', '碰撞', '叠印', '潜入', '对话', '嫁接']

/**
 * 基于两张碎片生成一句组合提示
 */
export function generateHint(a: Fragment, b: Fragment): string {
  const phraseA = pickPhrase(a.content)
  const phraseB = pickPhrase(b.content)

  // 优先使用标签作为"维度"
  const tagA = a.tags[0]
  const tagB = b.tags[0]

  // 主语组合
  const leftPart = tagA
    ? `「${phraseA}」的${tagA}`
    : `「${phraseA}」里的${TYPE_VERBS[a.type]}`
  const rightPart = tagB
    ? `「${phraseB}」的${tagB}`
    : `「${phraseB}」里的${TYPE_VERBS[b.type]}`

  const connector =
    CONNECTORS[Math.floor(Math.random() * CONNECTORS.length)]
  const action =
    ACTION_TEMPLATES[Math.floor(Math.random() * ACTION_TEMPLATES.length)]

  // 颜色彩蛋：如果两色相同，特别点出
  let colorNote = ''
  if (a.color === b.color) {
    colorNote = `让${COLOR_LABEL[a.color as ColorName]}作为主色调，`
  }

  return `把${leftPart}${connector}${rightPart}，${colorNote}${action}。`
}

/**
 * 生成"保存为灵感"时建议的正文（用于前端预填）
 */
export function buildInspirationText(a: Fragment, b: Fragment): string {
  const hint = generateHint(a, b)
  return `【灵感碰撞】\nA：${pickPhrase(a.content)}\nB：${pickPhrase(b.content)}\n\n→ ${hint}`
}

export { TYPE_LABEL }
