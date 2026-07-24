<script setup lang="ts">
/**
 * 多维筛选条
 * - 颜色圆点（8 色，多选）
 * - 标签云（chip 样式，点击切换）
 * - 时间分段（All/Today/Week/Month）
 * - "清除筛选"按钮（有条件时出现）
 */
import { computed } from 'vue'
import { X } from 'lucide-vue-next'
import {
  ALL_COLORS,
  COLOR_HEX,
  COLOR_LABEL,
  type ColorName,
  type TimeRange,
  type TagStat,
} from '@/lib/types'

const props = defineProps<{
  selectedColors: ColorName[]
  selectedTag?: string
  range: TimeRange
  tags: TagStat[]
  rangeCounts: Record<TimeRange, number>
  hasActiveFilter: boolean
}>()

const emit = defineEmits<{
  (e: 'toggleColor', color: ColorName): void
  (e: 'selectTag', tag: string | undefined): void
  (e: 'changeRange', range: TimeRange): void
  (e: 'clear'): void
}>()

// 时间分段按钮配置
const rangeOptions: { value: TimeRange; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今天' },
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
]

// 颜色圆点是否被选中
function isColorSelected(color: ColorName): boolean {
  return props.selectedColors.includes(color)
}

// 当前标签是否被选中
function isTagSelected(tagName: string): boolean {
  return props.selectedTag === tagName
}

// 是否有标签可展示
const hasTags = computed(() => props.tags && props.tags.length > 0)
</script>

<template>
  <section
    class="sticky top-[69px] z-20 border-b border-cream-300/60 bg-cream-100/70 backdrop-blur-md md:top-[73px]"
  >
    <div class="mx-auto max-w-[1440px] px-6 py-3 md:px-10">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <!-- 颜色筛选 -->
        <div class="flex items-center gap-2">
          <span
            class="text-[11px] font-medium uppercase tracking-widest text-ink-500"
          >
            颜色
          </span>
          <div class="flex items-center gap-1.5">
            <button
              v-for="color in ALL_COLORS"
              :key="color"
              type="button"
              :title="COLOR_LABEL[color]"
              class="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
              :class="[
                isColorSelected(color)
                  ? 'border-ink-900 scale-110'
                  : 'border-white/60',
              ]"
              :style="{ backgroundColor: COLOR_HEX[color] }"
              @click="emit('toggleColor', color)"
            />
          </div>
        </div>

        <!-- 时间分段 -->
        <div class="flex items-center gap-2">
          <span
            class="text-[11px] font-medium uppercase tracking-widest text-ink-500"
          >
            时间
          </span>
          <div
            class="inline-flex rounded-full border border-cream-300 bg-cream-50 p-0.5"
          >
            <button
              v-for="opt in rangeOptions"
              :key="opt.value"
              type="button"
              class="rounded-full px-3 py-1 text-xs font-medium transition-colors"
              :class="[
                range === opt.value
                  ? 'bg-ink-900 text-cream-50'
                  : 'text-ink-700 hover:text-ink-900',
              ]"
              @click="emit('changeRange', opt.value)"
            >
              {{ opt.label }}
              <span class="ml-1 font-mono text-[10px] opacity-70">{{
                rangeCounts[opt.value] ?? 0
              }}</span>
            </button>
          </div>
        </div>

        <!-- 清除筛选 -->
        <button
          v-if="hasActiveFilter"
          type="button"
          class="ml-auto inline-flex items-center gap-1 rounded-full border border-ink-900/20 bg-cream-50 px-3 py-1 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900"
          @click="emit('clear')"
        >
          <X class="h-3 w-3" />
          清除筛选
        </button>
      </div>

      <!-- 标签云 -->
      <div v-if="hasTags" class="mt-3 flex flex-wrap items-center gap-1.5">
        <span
          class="mr-1 text-[11px] font-medium uppercase tracking-widest text-ink-500"
          >标签</span
        >
        <button
          v-for="tag in tags"
          :key="tag.name"
          type="button"
          class="rounded-full border px-2.5 py-0.5 text-xs transition-all"
          :class="[
            isTagSelected(tag.name)
              ? 'border-ink-900 bg-ink-900 text-cream-50'
              : 'border-cream-300 bg-cream-50 text-ink-700 hover:border-ink-900',
          ]"
          @click="
            emit('selectTag', isTagSelected(tag.name) ? undefined : tag.name)
          "
        >
          {{ tag.name }}
          <span class="ml-1 font-mono text-[10px] opacity-60">{{
            tag.count
          }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
