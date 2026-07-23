<script setup lang="ts">
/**
 * 单个碎片卡片
 * - 顶部色条标识颜色
 * - 根据 type 展示文字 / 链接 / 图片预览
 * - 底部标签（胶带样式）+ 时间 + 操作按钮
 * - 微小随机旋转营造纸张感，hover 回正上浮
 */
import { computed } from 'vue'
import { Type, Link as LinkIcon, Image as ImageIcon, Pencil, Trash2, ExternalLink } from 'lucide-vue-next'
import type { Fragment } from '@/lib/types'
import { COLOR_HEX, TYPE_LABEL } from '@/lib/types'
import { formatRelativeTime, getHostname, truncate } from '@/lib/format'

const props = defineProps<{
  fragment: Fragment
  index?: number
}>()

const emit = defineEmits<{
  (e: 'edit', fragment: Fragment): void
  (e: 'delete', fragment: Fragment): void
}>()

// 稳定的伪随机旋转角度（根据 id 哈希，避免每次渲染跳动）
const rotateDeg = computed(() => {
  const id = props.fragment.id
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) & 0xffffffff
  }
  // 映射到 -0.6 ~ 0.6 deg
  return ((hash % 120) / 100 - 0.6).toFixed(2)
})

const accentColor = computed(() => COLOR_HEX[props.fragment.color])

// 展示文本：截断长内容
const displayContent = computed(() => truncate(props.fragment.content, 240))

// 链接展示用的 hostname
const linkHost = computed(() =>
  props.fragment.type === 'link' ? getHostname(props.fragment.content) : '',
)

function onDelete(): void {
  if (confirm(`确定删除这条碎片吗？\n\n${truncate(props.fragment.content, 40)}`)) {
    emit('delete', props.fragment)
  }
}
</script>

<template>
  <article
    class="group relative animate-card-in rounded-md bg-cream-50 shadow-paper transition-all duration-300 hover:-translate-y-1 hover:rotate-0 hover:shadow-paper-hover"
    :style="{ transform: `rotate(${rotateDeg}deg)`, animationDelay: `${(index ?? 0) * 30}ms` }"
  >
    <!-- 顶部色条 -->
    <div
      class="h-1.5 w-full rounded-t-md"
      :style="{ backgroundColor: accentColor }"
    />

    <!-- 卡片主体 -->
    <div class="p-4">
      <!-- 类型图标 + 时间 -->
      <div class="mb-2 flex items-center justify-between text-[11px] text-ink-500">
        <span class="inline-flex items-center gap-1 font-medium uppercase tracking-wider">
          <Type v-if="fragment.type === 'text'" class="h-3 w-3" />
          <LinkIcon v-else-if="fragment.type === 'link'" class="h-3 w-3" />
          <ImageIcon v-else class="h-3 w-3" />
          {{ TYPE_LABEL[fragment.type] }}
        </span>
        <span class="font-mono text-[10px]">
          {{ formatRelativeTime(fragment.createdAt) }}
        </span>
      </div>

      <!-- 文字类型 -->
      <div v-if="fragment.type === 'text'">
        <p
          class="whitespace-pre-wrap break-words font-display text-[15px] leading-relaxed text-ink-900"
        >
          {{ displayContent }}
        </p>
      </div>

      <!-- 链接类型 -->
      <div v-else-if="fragment.type === 'link'" class="space-y-2">
        <a
          :href="fragment.content"
          target="_blank"
          rel="noopener noreferrer"
          class="group/link flex items-start gap-2 rounded border border-cream-300 bg-cream-100 p-2 transition-colors hover:border-ink-900 hover:bg-cream-200"
        >
          <ExternalLink
            class="mt-0.5 h-4 w-4 flex-shrink-0 text-ink-500 group-hover/link:text-ink-900"
          />
          <div class="min-w-0 flex-1">
            <div class="truncate font-mono text-xs text-ink-900">
              {{ linkHost }}
            </div>
            <div class="truncate text-[11px] text-ink-500">
              {{ fragment.content }}
            </div>
          </div>
        </a>
        <p
          v-if="fragment.note"
          class="font-display text-sm italic leading-relaxed text-ink-700"
        >
          {{ fragment.note }}
        </p>
      </div>

      <!-- 图片类型 -->
      <div v-else class="space-y-2">
        <div
          class="overflow-hidden rounded border border-cream-300 bg-cream-200"
        >
          <img
            v-if="fragment.content"
            :src="fragment.content"
            :alt="fragment.note || 'image fragment'"
            class="block h-auto w-full object-cover"
            loading="lazy"
          />
          <div
            v-else
            class="flex h-32 items-center justify-center text-xs text-ink-500"
          >
            （空图片碎片）
          </div>
        </div>
        <p
          v-if="fragment.note"
          class="font-display text-sm italic leading-relaxed text-ink-700"
        >
          {{ fragment.note }}
        </p>
      </div>

      <!-- 文字类型的备注（非文字类型已经在上方展示） -->
      <p
        v-if="fragment.type === 'text' && fragment.note"
        class="mt-2 border-l-2 pl-2 font-display text-xs italic text-ink-500"
        :style="{ borderColor: accentColor }"
      >
        {{ fragment.note }}
      </p>

      <!-- 标签 -->
      <div
        v-if="fragment.tags && fragment.tags.length > 0"
        class="mt-3 flex flex-wrap gap-1.5"
      >
        <span
          v-for="(tag, idx) in fragment.tags"
          :key="tag"
          class="tape-tag font-sans text-ink-900"
          :style="{
            backgroundColor: accentColor + '22',
            transform: `rotate(${(idx % 2 === 0 ? -1.5 : 1.5).toFixed(1)}deg)`,
          }"
        >
          #{{ tag }}
        </span>
      </div>

      <!-- 操作按钮：hover 时显示 -->
      <div
        class="pointer-events-none absolute right-2 top-2 flex opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100"
      >
        <button
          type="button"
          title="编辑"
          class="rounded-bl-md rounded-tr-md bg-cream-50/90 p-1.5 text-ink-700 backdrop-blur hover:bg-tag-purple hover:text-white"
          @click.stop="emit('edit', fragment)"
        >
          <Pencil class="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="删除"
          class="rounded-br-md rounded-tl-md bg-cream-50/90 p-1.5 text-ink-700 backdrop-blur hover:bg-tag-red hover:text-white"
          @click.stop="onDelete"
        >
          <Trash2 class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </article>
</template>
