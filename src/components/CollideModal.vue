<script setup lang="ts">
/**
 * 灵感碰撞模态
 * - 从当前筛选池中随机抽取两张卡片
 * - 两张卡片左右飞入 + 震屏动画
 * - 展示组合提示（Fraunces 斜体大字）
 * - 操作：再撞一次、保存为新碎片
 */
import { ref, watch } from 'vue'
import { X, Zap, RefreshCw, Save, Sparkles, AlertCircle } from 'lucide-vue-next'
import { collide } from '@/api/fragments'
import type {
  Fragment,
  CollideResult,
  FragmentQuery,
  ColorName,
} from '@/lib/types'
import { COLOR_HEX, TYPE_LABEL } from '@/lib/types'
import { getHostname, truncate } from '@/lib/format'

const props = defineProps<{
  open: boolean
  query: FragmentQuery
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved'): void
}>()

// 状态
const loading = ref(false)
const errorMsg = ref('')
const result = ref<CollideResult | null>(null)
// 用于触发重放动画
const animKey = ref(0)
const shaking = ref(false)
const saving = ref(false)

// 打开时自动抽一次
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void doCollide()
    } else {
      result.value = null
      errorMsg.value = ''
    }
  },
)

async function doCollide(): Promise<void> {
  loading.value = true
  errorMsg.value = ''
  try {
    const data = await collide(props.query)
    result.value = data
    animKey.value += 1
    // 撞击震屏延迟
    shaking.value = false
    setTimeout(() => {
      shaking.value = true
      setTimeout(() => (shaking.value = false), 450)
    }, 500)
  } catch (err) {
    errorMsg.value = (err as Error).message
  } finally {
    loading.value = false
  }
}

async function onSave(): Promise<void> {
  if (!result.value) return
  saving.value = true
  try {
    // 保存为新的文字碎片
    const body = {
      type: 'text' as const,
      content: `【灵感碰撞】\nA：${previewText(result.value.pair[0])}\nB：${previewText(result.value.pair[1])}\n\n→ ${result.value.hint}`,
      note: '由灵感碰撞生成',
      tags: ['灵感碰撞'],
      color: 'purple' as ColorName,
    }
    // 直接复用 API 客户端导入
    const { createFragment } = await import('@/api/fragments')
    await createFragment(body)
    emit('saved')
    emit('close')
  } catch (err) {
    errorMsg.value = (err as Error).message
  } finally {
    saving.value = false
  }
}

// 简短预览文字
function previewText(f: Fragment): string {
  if (f.type === 'text') return truncate(f.content.replace(/\s+/g, ' '), 30)
  if (f.type === 'link') return getHostname(f.content)
  return f.note || '[图片]'
}

const accentA = () =>
  result.value ? COLOR_HEX[result.value.pair[0].color] : '#B8B0A0'
const accentB = () =>
  result.value ? COLOR_HEX[result.value.pair[1].color] : '#B8B0A0'
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/70 px-4 backdrop-blur-md animate-fade-in"
        @click.self="emit('close')"
      >
        <!-- 关闭按钮 -->
        <button
          type="button"
          class="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>

        <div
          class="relative w-full max-w-4xl"
          :class="{ 'animate-shake': shaking }"
        >
          <!-- 标题 -->
          <div class="mb-6 text-center">
            <div
              class="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-tag-yellow"
            >
              <Zap class="h-3.5 w-3.5" />
              灵感碰撞
            </div>
            <p class="mt-3 font-display text-sm italic text-white/60">
              把两张看似无关的碎片相撞，让巧合递来一支笔。
            </p>
          </div>

          <!-- 加载态 -->
          <div
            v-if="loading && !result"
            class="flex items-center justify-center py-24 text-white/70"
          >
            <RefreshCw class="mr-2 h-5 w-5 animate-spin" />
            正在抽取碎片…
          </div>

          <!-- 错误态（不足两张） -->
          <div
            v-else-if="errorMsg && !result"
            class="mx-auto max-w-md rounded-lg bg-white/10 p-8 text-center text-white"
          >
            <AlertCircle class="mx-auto mb-3 h-10 w-10 text-tag-yellow" />
            <p class="font-display text-lg">{{ errorMsg }}</p>
            <button
              class="mt-6 rounded-full border border-white/30 px-5 py-2 text-sm text-white/90 transition-colors hover:bg-white/10"
              @click="emit('close')"
            >
              好的
            </button>
          </div>

          <!-- 碰撞结果 -->
          <div v-else-if="result" :key="animKey" class="space-y-6">
            <!-- 两张卡片 -->
            <div
              class="flex flex-col items-stretch gap-4 md:flex-row md:items-center md:gap-6"
            >
              <!-- 卡片 A -->
              <div
                class="flex-1 animate-fly-left overflow-hidden rounded-lg bg-cream-50 shadow-paper-hover"
              >
                <div
                  class="h-1.5 w-full"
                  :style="{ backgroundColor: accentA() }"
                />
                <div class="p-4">
                  <div
                    class="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-ink-500"
                  >
                    {{ TYPE_LABEL[result.pair[0].type] }} · A
                  </div>
                  <p
                    v-if="result.pair[0].type === 'text'"
                    class="font-display text-base leading-relaxed text-ink-900"
                  >
                    {{ truncate(result.pair[0].content, 120) }}
                  </p>
                  <a
                    v-else-if="result.pair[0].type === 'link'"
                    :href="result.pair[0].content"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="block truncate font-mono text-sm text-ink-900 underline-offset-2 hover:underline"
                  >
                    {{ getHostname(result.pair[0].content) }}
                  </a>
                  <img
                    v-else
                    :src="result.pair[0].content"
                    class="h-40 w-full rounded object-cover"
                  />
                  <div
                    v-if="result.pair[0].tags?.length"
                    class="mt-2 flex flex-wrap gap-1"
                  >
                    <span
                      v-for="t in result.pair[0].tags.slice(0, 3)"
                      :key="t"
                      class="text-[10px] text-ink-500"
                      >#{{ t }}</span
                    >
                  </div>
                </div>
              </div>

              <!-- 撞击图标 -->
              <div
                class="flex items-center justify-center text-tag-yellow"
              >
                <Sparkles class="h-8 w-8 animate-pulse md:h-10 md:w-10" />
              </div>

              <!-- 卡片 B -->
              <div
                class="flex-1 animate-fly-right overflow-hidden rounded-lg bg-cream-50 shadow-paper-hover"
              >
                <div
                  class="h-1.5 w-full"
                  :style="{ backgroundColor: accentB() }"
                />
                <div class="p-4">
                  <div
                    class="mb-1.5 text-[10px] font-medium uppercase tracking-widest text-ink-500"
                  >
                    {{ TYPE_LABEL[result.pair[1].type] }} · B
                  </div>
                  <p
                    v-if="result.pair[1].type === 'text'"
                    class="font-display text-base leading-relaxed text-ink-900"
                  >
                    {{ truncate(result.pair[1].content, 120) }}
                  </p>
                  <a
                    v-else-if="result.pair[1].type === 'link'"
                    :href="result.pair[1].content"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="block truncate font-mono text-sm text-ink-900 underline-offset-2 hover:underline"
                  >
                    {{ getHostname(result.pair[1].content) }}
                  </a>
                  <img
                    v-else
                    :src="result.pair[1].content"
                    class="h-40 w-full rounded object-cover"
                  />
                  <div
                    v-if="result.pair[1].tags?.length"
                    class="mt-2 flex flex-wrap gap-1"
                  >
                    <span
                      v-for="t in result.pair[1].tags.slice(0, 3)"
                      :key="t"
                      class="text-[10px] text-ink-500"
                      >#{{ t }}</span
                    >
                  </div>
                </div>
              </div>
            </div>

            <!-- 组合提示 -->
            <div
              class="mx-auto max-w-3xl rounded-lg bg-cream-50/95 p-6 text-center shadow-paper"
            >
              <p
                class="font-display text-lg italic leading-relaxed text-ink-900 md:text-xl"
              >
                {{ result.hint }}
              </p>
            </div>

            <!-- 操作按钮 -->
            <div class="flex items-center justify-center gap-3">
              <button
                type="button"
                class="btn-press inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm text-white transition-colors hover:bg-white/20"
                :disabled="loading"
                @click="doCollide"
              >
                <RefreshCw
                  class="h-4 w-4"
                  :class="{ 'animate-spin': loading }"
                />
                再撞一次
              </button>
              <button
                type="button"
                class="btn-press inline-flex items-center gap-2 rounded-full bg-tag-red px-6 py-2.5 text-sm font-medium text-white"
                :disabled="saving"
                @click="onSave"
              >
                <Save class="h-4 w-4" />
                {{ saving ? '保存中…' : '保存为灵感' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
