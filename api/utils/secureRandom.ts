/**
 * 加密安全的随机数工具
 * - 使用 Web Crypto API 的 getRandomValues 替代 Math.random()
 *   避免 V8 的 xorshift128+ 伪随机算法在极端情况下可被预测
 * - randomInt 使用拒绝采样（rejection sampling）消除模偏差（modulo bias），
 *   保证 [0, max) 区间内每个整数概率严格相等
 * - 兼容 Node 18+（globalThis.crypto）与现代浏览器
 */

// 最大可表示的 32 位无符号整数（2^32 - 1）
const MAX_UINT32 = 0xffffffff

/**
 * 获取 crypto 实现，兼容 Node 18+ 与浏览器环境
 */
function getCrypto(): Crypto {
  const c = globalThis.crypto
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error(
      '当前运行环境不支持 crypto.getRandomValues，无法生成安全随机数',
    )
  }
  return c
}

/**
 * 返回 [0, max) 区间内的一个加密安全随机整数
 * 使用拒绝采样避免模偏差
 * @param max 上界（不含），必须是正整数
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError('secureRandomInt 的 max 必须为正整数')
  }
  if (max === 1) return 0
  const crypto = getCrypto()
  // 计算可被 max 整除的上界，拒绝落入 [limit, MAX_UINT32] 的值
  const limit = MAX_UINT32 - (MAX_UINT32 % max)
  const buf = new Uint32Array(1)
  let value: number
  do {
    crypto.getRandomValues(buf)
    value = buf[0]
  } while (value >= limit)
  return value % max
}

/**
 * 从只读数组中随机选取一个元素（加密安全）
 */
export function securePick<T>(arr: readonly T[]): T {
  if (arr.length === 0) {
    throw new Error('securePick 不能从空数组中选取元素')
  }
  return arr[secureRandomInt(arr.length)]
}

/**
 * 原地洗牌（Fisher-Yates / Knuth 洗牌），加密安全版本
 * 返回被打乱的原数组引用（非副本）
 */
export function secureShuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    // secureRandomInt(i + 1) 返回 [0, i]，保证均匀分布
    const j = secureRandomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
