<script setup>
/**
 * 碎片编辑弹窗组件（同时用于新建与编辑）
 * 通过 mode 与传入的 fragment 决定标题与初始值，
 * 保存时向父组件抛出 submit 事件，由父组件决定调用创建或更新接口。
 */
import { ref, watch } from 'vue';
import { uploadImage } from '../services/fragmentApi.js';

const props = defineProps({
  // 是否显示弹窗
  visible: {
    type: Boolean,
    default: false
  },
  // 待编辑的碎片；为 null 时表示新建
  editingFragment: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['submit', 'close']);

// 类型可选项
const typeOptions = [
  { value: 'text', label: '文字' },
  { value: 'link', label: '链接' },
  { value: 'image', label: '图片' }
];

// 预设颜色
const presetColors = ['#ffd54f', '#ff8a65', '#4fc3f7', '#81c784', '#ba68c8', '#f06292'];

// 表单草稿
const draft = ref(createEmptyDraft());
// 表单校验错误提示
const errorMessage = ref('');

/**
 * 生成空草稿
 */
function createEmptyDraft() {
  return {
    type: 'text',
    content: '',
    imageUrl: '',
    color: '#ffd54f',
    tagsText: ''
  };
}

// 当弹窗打开或编辑目标变化时，同步初始化草稿
watch(
  () => [props.visible, props.editingFragment],
  () => {
    if (!props.visible) return;
    errorMessage.value = '';
    if (props.editingFragment) {
      // 编辑模式：回填现有数据
      const target = props.editingFragment;
      draft.value = {
        type: target.type,
        content: target.content,
        imageUrl: target.imageUrl,
        color: target.color,
        tagsText: (target.tags || []).join(', ')
      };
    } else {
      // 新建模式：重置为空
      draft.value = createEmptyDraft();
    }
  },
  { immediate: true }
);

/**
 * 处理图片选择并上传
 */
async function handleImageSelect(event) {
  const selectedFile = event.target.files[0];
  if (!selectedFile) return;
  try {
    const result = await uploadImage(selectedFile);
    draft.value.imageUrl = result.imageUrl;
    errorMessage.value = '';
  } catch (uploadError) {
    // 上传失败（类型/大小不符）时展示后端返回的错误信息
    errorMessage.value = uploadError.message;
  }
}

/**
 * 校验字符串是否为合法的 http/https 链接
 */
function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * 提交前的必填与格式校验
 * @returns {boolean} 是否通过校验
 */
function validateDraft() {
  const { type, content, imageUrl } = draft.value;
  if (type === 'image') {
    if (!imageUrl) {
      errorMessage.value = '请先上传图片';
      return false;
    }
  } else if (type === 'link') {
    if (!content.trim()) {
      errorMessage.value = '请输入链接地址';
      return false;
    }
    if (!isValidHttpUrl(content.trim())) {
      errorMessage.value = '请输入合法的 http(s) 链接';
      return false;
    }
  } else {
    // 文字类型
    if (!content.trim()) {
      errorMessage.value = '请输入文字内容';
      return false;
    }
  }
  errorMessage.value = '';
  return true;
}

/**
 * 提交表单
 */
function handleSubmit() {
  // 先做前端必填与格式校验，未通过则中断提交
  if (!validateDraft()) {
    return;
  }

  // 将逗号分隔的标签文本解析为去重数组
  const tagList = draft.value.tagsText
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  emit('submit', {
    type: draft.value.type,
    content: draft.value.content.trim(),
    imageUrl: draft.value.imageUrl,
    color: draft.value.color,
    tags: Array.from(new Set(tagList))
  });
}
</script>

<template>
  <div v-if="visible" class="modal-mask" @click.self="emit('close')">
    <div class="modal-panel">
      <h3 class="modal-title">{{ editingFragment ? '编辑碎片' : '记录一条碎片' }}</h3>

      <!-- 类型选择 -->
      <div class="form-row">
        <label class="form-label">类型</label>
        <div class="type-tabs">
          <button
            v-for="typeOption in typeOptions"
            :key="typeOption.value"
            class="type-tab"
            :class="{ active: draft.type === typeOption.value }"
            @click="draft.type = typeOption.value"
          >{{ typeOption.label }}</button>
        </div>
      </div>

      <!-- 文字 / 链接内容 -->
      <div class="form-row" v-if="draft.type !== 'image'">
        <label class="form-label">{{ draft.type === 'link' ? '链接地址' : '文字内容' }}</label>
        <textarea
          class="form-textarea"
          v-model="draft.content"
          :placeholder="draft.type === 'link' ? 'https://…' : '记录你的灵感…'"
        ></textarea>
      </div>

      <!-- 图片上传 -->
      <div class="form-row" v-else>
        <label class="form-label">上传图片</label>
        <input type="file" accept="image/*" @change="handleImageSelect" />
        <img v-if="draft.imageUrl" class="preview-image" :src="draft.imageUrl" alt="预览" />
      </div>

      <!-- 颜色选择 -->
      <div class="form-row">
        <label class="form-label">卡片颜色</label>
        <div class="color-picker">
          <span
            v-for="colorValue in presetColors"
            :key="colorValue"
            class="color-dot"
            :class="{ active: draft.color === colorValue }"
            :style="{ background: colorValue }"
            @click="draft.color = colorValue"
          ></span>
        </div>
      </div>

      <!-- 标签输入 -->
      <div class="form-row">
        <label class="form-label">标签（逗号分隔）</label>
        <input class="form-input" type="text" v-model="draft.tagsText" placeholder="灵感, 待办, 收藏" />
      </div>

      <!-- 校验错误提示 -->
      <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>

      <div class="modal-actions">
        <button class="btn btn-text" @click="emit('close')">取消</button>
        <button class="btn btn-primary" @click="handleSubmit">保存</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-panel {
  background: #fff;
  border-radius: 14px;
  padding: 24px;
  width: 420px;
  max-width: 90vw;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-title {
  margin-bottom: 18px;
}

.form-row {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 13px;
  color: #666;
  margin-bottom: 6px;
}

.form-input,
.form-textarea {
  width: 100%;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 14px;
  outline: none;
  box-sizing: border-box;
}

.form-input:focus,
.form-textarea:focus {
  border-color: #4f6cff;
}

.form-textarea {
  min-height: 90px;
  resize: vertical;
}

.type-tabs {
  display: flex;
  gap: 8px;
}

.type-tab {
  flex: 1;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 8px;
  padding: 8px;
  cursor: pointer;
  font-size: 14px;
}

.type-tab.active {
  border-color: #4f6cff;
  background: #eef1ff;
  color: #4f6cff;
}

.color-picker {
  display: flex;
  gap: 8px;
}

.color-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
}

.color-dot.active {
  border-color: #333;
  box-shadow: 0 0 0 2px #fff, 0 0 0 4px #333;
}

.preview-image {
  margin-top: 10px;
  max-width: 100%;
  border-radius: 6px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.btn {
  border: none;
  border-radius: 8px;
  padding: 9px 16px;
  font-size: 14px;
  cursor: pointer;
}

.btn-primary {
  background: #4f6cff;
  color: #fff;
}

.btn-text {
  background: transparent;
  color: #666;
}

.error-message {
  color: #f06292;
  font-size: 13px;
  margin-bottom: 12px;
  text-align: right;
}
</style>
