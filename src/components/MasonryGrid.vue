<script setup lang="ts">
/**
 * 瀑布流网格 + 空状态 / 加载态
 * - 使用 CSS columns 实现瀑布流（.masonry 工具类定义在 style.css）
 * - 空状态时展示引导金句与"新建"按钮
 * - 加载时展示骨架占位
 */
import { Sparkles, Loader2 } from 'lucide-vue-next'
import FragmentCard from './FragmentCard.vue'
import type { Fragment } from '@/lib/types'

defineProps<{
  fragments: Fragment[]
  loading: boolean
  hasActiveFilter: boolean
}>()

const emit = defineEmits<{
  (e: 'edit', fragment: Fragment): void
  (e: 'delete', fragment: Fragment): void
  (e: 'create'): void
  (e: 'clearFilter'): void
}>()
</script>

<template>
  <main class="mx-auto max-w-[1440px] px-6 py-6 md:px-10 md:py-8">
    <!-- 加载态 -->
    <div
      v-if="loading && fragments.length === 0"
      class="flex flex-col items-center justify-center py-24 text-ink-500"
    >
      <Loader2 class="h-8 w-8 animate-spin text-ink-700" />
      <p class="mt-4 font-display italic">正在翻找你的灵感收藏…</p>
    </div>

    <!-- 空状态：无任何碎片 -->
    <div
      v-else-if="!loading && fragments.length === 0 && !hasActiveFilter"
      class="flex flex-col items-center justify-center py-24 text-center"
    >
      <div
        class="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-cream-200 text-tag-red"
      >
        <Sparkles class="h-9 w-9" />
      </div>
      <h2
        class="max-w-md font-display text-2xl italic leading-relaxed text-ink-900 md:text-3xl"
      >
        "Every big idea starts as a fragment."
      </h2>
      <p class="mt-3 max-w-sm text-sm text-ink-500">
        把路过脑际的一句话、一个链接、一张图钉在这里。它们会自己长出新的连接。
      </p>
      <button
        class="btn-press mt-8 inline-flex items-center gap-2 rounded-full bg-tag-red px-6 py-3 text-sm font-medium text-white"
        @click="emit('create')"
      >
        记下第一块碎片
      </button>
    </div>

    <!-- 空状态：筛选后无结果 -->
    <div
      v-else-if="!loading && fragments.length === 0 && hasActiveFilter"
      class="flex flex-col items-center justify-center py-24 text-center"
    >
      <h2 class="font-display text-2xl italic text-ink-700">
        这面墙还空着一片
      </h2>
      <p class="mt-2 text-sm text-ink-500">
        试试放宽筛选条件，或者你就是还没记下这种灵感。
      </p>
      <button
        class="mt-6 rounded-full border border-ink-900/20 bg-cream-50 px-5 py-2 text-sm text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900"
        @click="emit('clearFilter')"
      >
        清除所有筛选
      </button>
    </div>

    <!-- 瀑布流 -->
    <div v-else class="masonry">
      <FragmentCard
        v-for="(frag, i) in fragments"
        :key="frag.id"
        :fragment="frag"
        :index="i"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
      />
    </div>
  </main>
</template>
