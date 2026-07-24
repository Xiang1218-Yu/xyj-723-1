<script setup lang="ts">
/**
 * 主页：把工具栏/筛选条/瀑布流/新建抽屉/碰撞模态串起来
 * 负责协调 useFragments 状态与各子组件的事件
 */
import { ref, onMounted } from 'vue'
import Toolbar from '@/components/Toolbar.vue'
import FilterBar from '@/components/FilterBar.vue'
import MasonryGrid from '@/components/MasonryGrid.vue'
import FragmentEditor from '@/components/FragmentEditor.vue'
import CollideModal from '@/components/CollideModal.vue'
import { useFragments } from '@/composables/useFragments'
import type { Fragment, FragmentType, ColorName } from '@/lib/types'

// 使用共享碎片状态
const {
  fragmentList,
  meta,
  loading,
  errorMessage,
  query,
  hasActiveFilter,
  loadAll,
  applyQuery,
  clearQuery,
  toggleColor,
  addFragment,
  saveFragment,
  removeFragment,
} = useFragments()

// 编辑器抽屉状态
const editorOpen = ref(false)
const editingFragment = ref<Fragment | null>(null)

// 碰撞模态状态
const collideOpen = ref(false)

// 初始加载
onMounted(() => {
  void loadAll()
})

// 打开新建抽屉
function openCreate(): void {
  editingFragment.value = null
  editorOpen.value = true
}

// 打开编辑抽屉
function openEdit(frag: Fragment): void {
  editingFragment.value = frag
  editorOpen.value = true
}

// 保存碎片（新建或更新）
async function onSave(payload: {
  type: FragmentType
  content: string
  note?: string
  tags: string[]
  color: ColorName
}): Promise<void> {
  try {
    if (editingFragment.value) {
      await saveFragment(editingFragment.value.id, payload)
    } else {
      await addFragment(payload)
    }
    editorOpen.value = false
    editingFragment.value = null
  } catch (err) {
    alert('保存失败：' + (err as Error).message)
  }
}

// 在编辑器内删除
async function onEditorDelete(id: string): Promise<void> {
  try {
    await removeFragment(id)
    editorOpen.value = false
    editingFragment.value = null
  } catch (err) {
    alert('删除失败：' + (err as Error).message)
  }
}

// 列表上的删除
async function onDelete(frag: Fragment): Promise<void> {
  try {
    await removeFragment(frag.id)
  } catch (err) {
    alert('删除失败：' + (err as Error).message)
  }
}

// 关键词变化（来自 Toolbar）
function onKeywordChange(keyword: string): void {
  void applyQuery({ keyword: keyword || undefined })
}

// 标签筛选
function onSelectTag(tag: string | undefined): void {
  void applyQuery({ tag })
}

// 时间范围变化
function onChangeRange(range: 'all' | 'today' | 'week' | 'month'): void {
  void applyQuery({ range })
}

// 颜色切换
function onToggleColor(color: ColorName): void {
  void toggleColor(color)
}

// 碰撞保存后刷新
function onCollideSaved(): void {
  void loadAll()
}
</script>

<template>
  <div class="min-h-screen pb-16">
    <Toolbar
      :keyword="query.keyword ?? ''"
      :total-count="meta?.total ?? fragmentList.length"
      :loading="loading"
      @update:keyword="onKeywordChange"
      @create="openCreate"
      @collide="collideOpen = true"
    />

    <FilterBar
      v-if="meta"
      :selected-colors="query.colors ?? []"
      :selected-tag="query.tag"
      :range="query.range ?? 'all'"
      :tags="meta.tags"
      :range-counts="meta.ranges"
      :has-active-filter="hasActiveFilter"
      @toggle-color="onToggleColor"
      @select-tag="onSelectTag"
      @change-range="onChangeRange"
      @clear="clearQuery"
    />

    <!-- 错误条 -->
    <div
      v-if="errorMessage"
      class="mx-auto mt-4 max-w-[1440px] rounded-md bg-tag-red/10 px-6 py-3 text-sm text-tag-red md:px-10"
    >
      {{ errorMessage }}
    </div>

    <MasonryGrid
      :fragments="fragmentList"
      :loading="loading"
      :has-active-filter="hasActiveFilter"
      @edit="openEdit"
      @delete="onDelete"
      @create="openCreate"
      @clear-filter="clearQuery"
    />

    <!-- 新建/编辑抽屉 -->
    <FragmentEditor
      :open="editorOpen"
      :editing="editingFragment"
      @close="editorOpen = false"
      @save="onSave"
      @delete="onEditorDelete"
    />

    <!-- 灵感碰撞模态 -->
    <CollideModal
      :open="collideOpen"
      :query="query"
      @close="collideOpen = false"
      @saved="onCollideSaved"
    />
  </div>
</template>
