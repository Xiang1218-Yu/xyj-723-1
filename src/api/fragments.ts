/**
 * 碎片相关 API 封装
 * 所有请求走 vite 代理 /api → http://localhost:3001
 */
import type {
  Fragment,
  FragmentInput,
  FragmentQuery,
  CollideResult,
  MetaInfo,
  ApiResponse,
} from '@/lib/types'

/**
 * 统一的 fetch 包装：处理 JSON 解析与错误抛出
 */
async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const body = (await res.json()) as ApiResponse<T>
  if (!body.ok) {
    throw new Error(body.error || `请求失败 (${res.status})`)
  }
  return body.data as T
}

/**
 * 把查询对象序列化为 URL query string
 */
function buildQueryString(query: FragmentQuery): string {
  const params = new URLSearchParams()
  if (query.colors && query.colors.length > 0) {
    query.colors.forEach((c) => params.append('color', c))
  }
  if (query.tag) params.set('tag', query.tag)
  if (query.range && query.range !== 'all') params.set('range', query.range)
  if (query.keyword) params.set('keyword', query.keyword)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

// 获取碎片列表（支持筛选）
export function fetchFragments(query: FragmentQuery = {}): Promise<{
  list: Fragment[]
  total: number
  query: FragmentQuery
}> {
  return request<{ list: Fragment[]; total: number; query: FragmentQuery }>(
    `/api/fragments${buildQueryString(query)}`,
  )
}

// 获取聚合元信息
export function fetchMeta(): Promise<MetaInfo> {
  return request<MetaInfo>('/api/fragments/meta')
}

// 创建碎片
export function createFragment(input: FragmentInput): Promise<Fragment> {
  return request<Fragment>('/api/fragments', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// 更新碎片
export function updateFragment(
  id: string,
  patch: Partial<FragmentInput>,
): Promise<Fragment> {
  return request<Fragment>(`/api/fragments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  })
}

// 删除碎片
export function deleteFragment(id: string): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/api/fragments/${id}`, {
    method: 'DELETE',
  })
}

// 灵感碰撞：从给定筛选范围随机抽两张
export function collide(query: FragmentQuery = {}): Promise<CollideResult> {
  return request<CollideResult>('/api/fragments/collide', {
    method: 'POST',
    body: JSON.stringify(query),
  })
}
