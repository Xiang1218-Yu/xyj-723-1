<script setup lang="ts">
/**
 * 顶部工具栏
 * - 品牌 Logo（Fraunces 斜体衬线）
 * - 搜索框（实时触发 keyword 筛选，300ms 防抖）
 * - 新建按钮（打开右侧抽屉）
 * - 碰撞按钮（打开灵感碰撞模态）
 */
import { ref, watch } from 'vue'
import { Plus, Zap, Search } from 'lucide-vue-next'

const props = defineProps<{
  keyword: string
  totalCount: number
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'update:keyword', value: string): void
  (e: 'create'): void
  (e: 'collide'): void
}>()

// 搜索输入值（本地），与父级 keyword 通过防抖同步
const searchInput = ref(props.keyword)
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.keyword,
  (val) => {
    if (val !== searchInput.value) searchInput.value = val
  },
)

function onSearchInput(): void {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    emit('update:keyword', searchInput.value.trim())
  }, 300)
}
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-cream-300/60 bg-cream-100/80 backdrop-blur-md"
  >
    <div
      class="mx-auto flex max-w-[1440px] items-center gap-4 px-6 py-4 md:gap-6 md:px-10"
    >
      <!-- Logo -->
      <div class="flex items-baseline gap-2">
        <h1
          class="font-display text-2xl font-semibold tracking-tight text-ink-900 md:text-3xl"
        >
          Fragments<span class="text-tag-red">.</span>
        </h1>
        <span
          class="hidden font-display text-sm italic text-ink-500 md:inline"
        >
          碎片收集板
        </span>
      </div>

      <!-- 搜索框 -->
      <div class="relative ml-auto hidden flex-1 max-w-md md:block">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300"
        />
        <input
          v-model="searchInput"
          type="text"
          placeholder="搜索碎片、标签、备注…"
          class="field pl-9"
          @input="onSearchInput"
        />
      </div>

      <!-- 计数 -->
      <div
        class="hidden items-center gap-1.5 text-xs text-ink-500 lg:flex"
      >
        <span class="font-mono text-base font-semibold text-ink-900">{{
          totalCount
        }}</span>
        <span>条灵感</span>
        <span
          v-if="loading"
          class="ml-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-tag-red"
        />
      </div>

      <!-- 操作按钮组 -->
      <div class="flex items-center gap-2 md:gap-3">
        <button
          class="btn-press flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-2 text-xs font-medium text-cream-50 md:px-4 md:text-sm"
          @click="emit('collide')"
        >
          <Zap class="h-4 w-4 text-tag-yellow" />
          <span class="hidden sm:inline">碰撞</span>
        </button>
        <button
          class="btn-press flex items-center gap-1.5 rounded-full bg-tag-red px-4 py-2 text-sm font-medium text-white md:px-5"
          @click="emit('create')"
        >
          <Plus class="h-4 w-4" />
          <span>新建</span>
        </button>
      </div>
    </div>

    <!-- 移动端搜索框 -->
    <div class="px-4 pb-3 md:hidden">
      <div class="relative">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300"
        />
        <input
          v-model="searchInput"
          type="text"
          placeholder="搜索…"
          class="field pl-9"
          @input="onSearchInput"
        />
      </div>
    </div>
  </header>
</template>
