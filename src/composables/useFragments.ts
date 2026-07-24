/**
 * 碎片状态管理 composable
 * - 维护 fragmentList、meta、loading、error
 * - 暴露 CRUD 方法，自动与后端同步并刷新本地列表
 * - 通过 shallowRef 减少大列表响应式开销
 */
import { ref, computed } from 'vue'
import {
  fetchFragments,
  fetchMeta,
  createFragment as apiCreate,
  updateFragment as apiUpdate,
  deleteFragment as apiDelete,
} from '@/api/fragments'
import type {
  Fragment,
  FragmentInput,
  FragmentQuery,
  MetaInfo,
  ColorName,
} from '@/lib/types'

// 模块级单例状态（整个应用共享）
const fragmentList = ref<Fragment[]>([])
const meta = ref<MetaInfo | null>(null)
const loading = ref(false)
const errorMessage = ref<string | null>(null)
const query = ref<FragmentQuery>({ range: 'all' })

// 用于组件触发"刷新"的计数器
let refreshToken = 0
const refreshVersion = ref(0)

/**
 * 从后端加载碎片列表和元信息
 */
async function loadAll(): Promise<void> {
  loading.value = true
  errorMessage.value = null
  try {
    const [listResult, metaResult] = await Promise.all([
      fetchFragments(query.value),
      fetchMeta(),
    ])
    fragmentList.value = listResult.list
    meta.value = metaResult
  } catch (err) {
    errorMessage.value = (err as Error).message || '加载失败'
  } finally {
    loading.value = false
  }
}

/**
 * 更新筛选条件并重新加载
 */
async function applyQuery(next: Partial<FragmentQuery>): Promise<void> {
  query.value = { ...query.value, ...next }
  await loadAll()
}

/**
 * 清空当前筛选条件
 */
async function clearQuery(): Promise<void> {
  query.value = { range: 'all' }
  await loadAll()
}

/**
 * 切换某颜色的选中状态（多选）
 */
async function toggleColor(color: ColorName): Promise<void> {
  const current = new Set<ColorName>(query.value.colors ?? [])
  if (current.has(color)) current.delete(color)
  else current.add(color)
  query.value = {
    ...query.value,
    colors: current.size ? [...current] : undefined,
  }
  await loadAll()
}

/**
 * 创建碎片并刷新列表
 */
async function addFragment(input: FragmentInput): Promise<Fragment> {
  const created = await apiCreate(input)
  await loadAll()
  return created
}

/**
 * 更新碎片
 */
async function saveFragment(
  id: string,
  patch: Partial<FragmentInput>,
): Promise<void> {
  await apiUpdate(id, patch)
  await loadAll()
}

/**
 * 删除碎片
 */
async function removeFragment(id: string): Promise<void> {
  await apiDelete(id)
  await loadAll()
}

/**
 * 手动触发重新加载（例如碰撞保存完后）
 */
function triggerRefresh(): void {
  refreshToken += 1
  refreshVersion.value = refreshToken
}

// 是否有任意筛选条件激活（用于"清除筛选"按钮展示）
const hasActiveFilter = computed(() => {
  const q = query.value
  return Boolean(
    (q.colors && q.colors.length > 0) ||
      q.tag ||
      (q.range && q.range !== 'all') ||
      q.keyword,
  )
})

export function useFragments() {
  return {
    // 状态
    fragmentList,
    meta,
    loading,
    errorMessage,
    query,
    hasActiveFilter,
    refreshVersion,
    // 方法
    loadAll,
    applyQuery,
    clearQuery,
    toggleColor,
    addFragment,
    saveFragment,
    removeFragment,
    triggerRefresh,
  }
}
