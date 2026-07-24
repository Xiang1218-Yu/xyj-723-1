<script setup lang="ts">
/**
 * 新建/编辑碎片右侧抽屉
 * - 支持三种类型切换：文字 / 链接 / 图片
 * - 图片类型支持 URL 粘贴或本地上传（转 base64）
 * - 标签通过回车/逗号录入
 * - 颜色 8 选 1
 * - 编辑态额外提供删除按钮
 */
import { ref, reactive, watch, computed } from 'vue'
import { X, Type, Link as LinkIcon, Image as ImageIcon, Upload, Trash2 } from 'lucide-vue-next'
import {
  ALL_COLORS,
  COLOR_HEX,
  COLOR_LABEL,
  TYPE_LABEL,
  type Fragment,
  type FragmentType,
  type ColorName,
} from '@/lib/types'
import { fileToDataUrl } from '@/lib/format'

const props = defineProps<{
  open: boolean
  editing: Fragment | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', payload: {
    type: FragmentType
    content: string
    note?: string
    tags: string[]
    color: ColorName
  }): void
  (e: 'delete', id: string): void
}>()

// 表单状态
const formType = ref<FragmentType>('text')
const formContent = ref('')
const formNote = ref('')
const formColor = ref<ColorName>('gray')
const tagInput = ref('')
const tagList = ref<string[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
const saving = ref(false)
const errorMsg = ref('')

// 当抽屉打开或 editing 变化时，重置表单
watch(
  () => [props.open, props.editing] as [boolean, Fragment | null],
  ([isOpen, editing]) => {
    if (!isOpen) return
    errorMsg.value = ''
    if (editing) {
      formType.value = editing.type
      formContent.value = editing.content
      formNote.value = editing.note ?? ''
      formColor.value = editing.color
      tagList.value = [...editing.tags]
    } else {
      formType.value = 'text'
      formContent.value = ''
      formNote.value = ''
      formColor.value = 'gray'
      tagList.value = []
    }
    tagInput.value = ''
  },
  { immediate: true },
)

const isEditing = computed(() => props.editing !== null)

// 切换类型时清空内容（避免类型不符的残留）
function switchType(type: FragmentType): void {
  if (formType.value === type) return
  formType.value = type
  formContent.value = ''
}

// 添加标签
function addTag(): void {
  const raw = tagInput.value.trim().replace(/,$/, '').trim()
  if (!raw) return
  const key = raw.toLowerCase()
  if (!tagList.value.some((t) => t.toLowerCase() === key)) {
    tagList.value.push(raw)
  }
  tagInput.value = ''
}

// 回车或逗号触发添加
function onTagKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
    e.preventDefault()
    addTag()
  } else if (e.key === 'Backspace' && tagInput.value === '' && tagList.value.length) {
    tagList.value.pop()
  }
}

function removeTag(tag: string): void {
  tagList.value = tagList.value.filter((t) => t !== tag)
}

// 文件上传转 base64
async function onFilePicked(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    errorMsg.value = '请选择图片文件'
    return
  }
  try {
    const dataUrl = await fileToDataUrl(file)
    formContent.value = dataUrl
    errorMsg.value = ''
  } catch {
    errorMsg.value = '读取图片失败，请重试'
  }
}

function triggerFilePick(): void {
  fileInput.value?.click()
}

// 提交保存
function onSubmit(): void {
  errorMsg.value = ''
  // 先把标签输入框里未回车确认的文字吞入标签列表
  addTag()
  const content = formContent.value.trim()
  if (!content) {
    errorMsg.value =
      formType.value === 'text'
        ? '正文不能为空'
        : formType.value === 'link'
          ? '请输入链接 URL'
          : '请粘贴图片链接或上传图片'
    return
  }
  if (formType.value === 'link' && !/^https?:\/\//i.test(content)) {
    errorMsg.value = '链接请以 http:// 或 https:// 开头'
    return
  }
  saving.value = true
  emit('save', {
    type: formType.value,
    content,
    note: formNote.value.trim() || undefined,
    tags: [...tagList.value],
    color: formColor.value,
  })
  // 父组件会在保存成功后关闭抽屉；这里仅复位 saving
  setTimeout(() => {
    saving.value = false
  }, 400)
}

function onDelete(): void {
  if (props.editing && confirm('确定删除这条碎片吗？')) {
    emit('delete', props.editing.id)
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-40 bg-ink-900/40 backdrop-blur-sm"
        @click="emit('close')"
      />
    </Transition>

    <Transition name="drawer">
      <aside
        v-if="open"
        class="fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col bg-cream-100 shadow-2xl animate-drawer-in"
      >
        <!-- 抽屉标题栏 -->
        <div
          class="flex items-center justify-between border-b border-cream-300 px-6 py-4"
        >
          <h2 class="font-display text-xl font-semibold text-ink-900">
            {{ isEditing ? '编辑碎片' : '捕获灵感' }}
          </h2>
          <button
            type="button"
            class="rounded-full p-1.5 text-ink-700 transition-colors hover:bg-cream-200"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <!-- 表单内容（可滚动） -->
        <div class="flex-1 overflow-y-auto px-6 py-5">
          <!-- 类型切换 Tab -->
          <div
            class="mb-5 inline-flex rounded-lg border border-cream-300 bg-cream-50 p-1"
          >
            <button
              v-for="opt in (['text', 'link', 'image'] as FragmentType[])"
              :key="opt"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              :class="[
                formType === opt
                  ? 'bg-ink-900 text-cream-50'
                  : 'text-ink-700 hover:text-ink-900',
              ]"
              @click="switchType(opt)"
            >
              <Type v-if="opt === 'text'" class="h-4 w-4" />
              <LinkIcon v-else-if="opt === 'link'" class="h-4 w-4" />
              <ImageIcon v-else class="h-4 w-4" />
              {{ TYPE_LABEL[opt] }}
            </button>
          </div>

          <!-- 文字正文 -->
          <div v-if="formType === 'text'" class="mb-4">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >正文</label
            >
            <textarea
              v-model="formContent"
              rows="6"
              class="field resize-y font-display text-[15px] leading-relaxed"
              placeholder="写下此刻掠过脑海的那句话…"
            />
          </div>

          <!-- 链接 URL -->
          <div v-else-if="formType === 'link'" class="mb-4">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >链接地址</label
            >
            <input
              v-model="formContent"
              type="url"
              class="field font-mono text-sm"
              placeholder="https://…"
            />
          </div>

          <!-- 图片：URL + 本地上传 -->
          <div v-else class="mb-4 space-y-3">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >图片</label
            >
            <input
              v-model="formContent"
              type="text"
              class="field font-mono text-sm"
              placeholder="粘贴图片 URL，或点右侧按钮上传本地图片"
            />
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="btn-press inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-4 py-2 text-sm text-ink-900"
                @click="triggerFilePick"
              >
                <Upload class="h-4 w-4" />
                上传本地图片
              </button>
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="onFilePicked"
              />
              <span class="text-xs text-ink-500">将自动转为 base64 嵌入</span>
            </div>
            <div
              v-if="formContent"
              class="overflow-hidden rounded border border-cream-300 bg-cream-50"
            >
              <img
                :src="formContent"
                alt="预览"
                class="block h-auto max-h-64 w-full object-contain"
                @error="errorMsg = '图片加载失败，请检查链接'"
              />
            </div>
          </div>

          <!-- 备注 -->
          <div class="mb-4">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >备注（可选）</label
            >
            <textarea
              v-model="formNote"
              rows="2"
              class="field resize-y text-sm"
              placeholder="一句关于它为什么被留下的理由…"
            />
          </div>

          <!-- 标签 -->
          <div class="mb-4">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >标签</label
            >
            <div
              class="flex flex-wrap items-center gap-1.5 rounded-lg border border-cream-300 bg-cream-50 p-2 focus-within:border-ink-900"
            >
              <span
                v-for="tag in tagList"
                :key="tag"
                class="inline-flex items-center gap-1 rounded bg-ink-900 px-2 py-0.5 text-xs text-cream-50"
              >
                #{{ tag }}
                <button
                  type="button"
                  class="text-cream-50/70 hover:text-white"
                  @click="removeTag(tag)"
                >
                  <X class="h-3 w-3" />
                </button>
              </span>
              <input
                v-model="tagInput"
                type="text"
                class="min-w-[120px] flex-1 bg-transparent text-sm outline-none placeholder:text-ink-300 placeholder:italic"
                placeholder="回车或逗号添加标签"
                @keydown="onTagKeydown"
                @blur="addTag"
              />
            </div>
          </div>

          <!-- 颜色选择 -->
          <div class="mb-4">
            <label class="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink-500"
              >颜色</label
            >
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="color in ALL_COLORS"
                :key="color"
                type="button"
                :title="COLOR_LABEL[color]"
                class="h-8 w-8 rounded-full border-2 transition-transform hover:scale-110"
                :class="[
                  formColor === color
                    ? 'border-ink-900 scale-110'
                    : 'border-white/70',
                ]"
                :style="{ backgroundColor: COLOR_HEX[color] }"
                @click="formColor = color"
              />
            </div>
          </div>

          <!-- 错误提示 -->
          <p v-if="errorMsg" class="mb-2 text-sm text-tag-red">{{ errorMsg }}</p>
        </div>

        <!-- 底部操作栏 -->
        <div
          class="flex items-center justify-between gap-3 border-t border-cream-300 bg-cream-50 px-6 py-4"
        >
          <button
            v-if="isEditing"
            type="button"
            class="btn-press inline-flex items-center gap-1.5 rounded-full bg-tag-red/10 px-4 py-2 text-sm font-medium text-tag-red"
            @click="onDelete"
          >
            <Trash2 class="h-4 w-4" />
            删除
          </button>
          <span v-else />
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-full border border-ink-900/20 bg-cream-100 px-5 py-2 text-sm text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900"
              @click="emit('close')"
            >
              取消
            </button>
            <button
              type="button"
              class="btn-press rounded-full bg-tag-red px-6 py-2 text-sm font-medium text-white"
              :disabled="saving"
              @click="onSubmit"
            >
              {{ saving ? '保存中…' : isEditing ? '保存修改' : '钉上墙' }}
            </button>
          </div>
        </div>
      </aside>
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
.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.32s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}
</style>
