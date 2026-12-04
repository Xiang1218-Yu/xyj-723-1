<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <h2>{{ isEditing ? '✏️ 编辑碎片' : '✨ 添加新碎片' }}</h2>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <form @submit.prevent="handleSubmit" class="modal-form">
        <!-- 类型选择 -->
        <div class="form-group">
          <label class="form-label">碎片类型</label>
          <div class="type-selector">
            <button
              type="button"
              class="type-option"
              :class="{ active: formData.type === 'text' }"
              @click="formData.type = 'text'"
            >
              📝 文字
            </button>
            <button
              type="button"
              class="type-option"
              :class="{ active: formData.type === 'link' }"
              @click="formData.type = 'link'"
            >
              🔗 链接
            </button>
            <button
              type="button"
              class="type-option"
              :class="{ active: formData.type === 'image' }"
              @click="formData.type = 'image'"
            >
              🖼️ 图片
            </button>
          </div>
        </div>

        <!-- 标题 -->
        <div class="form-group">
          <label class="form-label">标题（可选）</label>
          <input
            v-model="formData.title"
            type="text"
            class="form-input"
            placeholder="给这个碎片起个名字..."
          />
        </div>

        <!-- 文字内容 -->
        <div v-if="formData.type === 'text'" class="form-group">
          <label class="form-label">内容</label>
          <textarea
            v-model="formData.content"
            class="form-textarea"
            placeholder="写下你的想法、灵感、笔记..."
            rows="5"
          ></textarea>
        </div>

        <!-- 链接内容 -->
        <div v-if="formData.type === 'link'" class="form-group">
          <label class="form-label">链接地址</label>
          <input
            v-model="formData.url"
            type="url"
            class="form-input"
            placeholder="https://..."
          />
          <label class="form-label" style="margin-top: 12px;">描述（可选）</label>
          <textarea
            v-model="formData.content"
            class="form-textarea"
            placeholder="这个链接有什么值得记录的..."
            rows="3"
          ></textarea>
        </div>

        <!-- 图片内容 -->
        <div v-if="formData.type === 'image'" class="form-group">
          <label class="form-label">图片</label>
          <div class="image-upload-area">
            <input
              type="file"
              ref="fileInput"
              accept="image/*"
              @change="handleImageUpload"
              class="file-input"
            />
            <div v-if="!formData.imageUrl" class="upload-placeholder" @click="$refs.fileInput.click()">
              <span class="upload-icon">📷</span>
              <p>点击上传图片</p>
              <span class="upload-hint">支持 JPG、PNG、GIF、WebP</span>
            </div>
            <div v-else class="image-preview">
              <img :src="formData.imageUrl" alt="预览" />
              <button type="button" class="remove-image" @click="removeImage">✕</button>
            </div>
          </div>
          <label class="form-label" style="margin-top: 12px;">图片说明（可选）</label>
          <textarea
            v-model="formData.content"
            class="form-textarea"
            placeholder="为这张图片添加说明..."
            rows="2"
          ></textarea>
        </div>

        <!-- 颜色选择 -->
        <div class="form-group">
          <label class="form-label">标记颜色</label>
          <div class="color-picker">
            <button
              v-for="color in presetColors"
              :key="color"
              type="button"
              class="color-option"
              :class="{ active: formData.color === color }"
              :style="{ backgroundColor: color }"
              @click="formData.color = color"
            ></button>
            <input
              type="color"
              v-model="formData.color"
              class="custom-color-input"
              title="自定义颜色"
            />
          </div>
        </div>

        <!-- 标签输入 -->
        <div class="form-group">
          <label class="form-label">标签</label>
          <div class="tags-input-container">
            <span v-for="(tag, index) in formData.tags" :key="index" class="tag-item">
              #{{ tag }}
              <button type="button" class="tag-remove" @click="removeTag(index)">✕</button>
            </span>
            <input
              v-model="newTag"
              type="text"
              class="tag-input"
              placeholder="输入标签后按回车..."
              @keydown.enter.prevent="addTag"
              @keydown="handleTagKeydown"
            />
          </div>
        </div>

        <!-- 提交按钮 -->
        <div class="form-actions">
          <button type="button" class="btn-cancel" @click="$emit('close')">取消</button>
          <button type="submit" class="btn-submit" :disabled="isSubmitting">
            {{ isSubmitting ? '保存中...' : (isEditing ? '保存修改' : '添加碎片') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue';
import { createFragment, updateFragment, uploadImage } from '../api/fragmentApi';

/**
 * 添加/编辑碎片弹窗组件
 * 支持新增和编辑两种模式，根据传入的 fragment prop 自动判断
 * 包含类型选择、内容编辑、颜色标记、标签管理、图片上传等功能
 */
export default {
  name: 'FragmentModal',
  props: {
    /** 要编辑的碎片对象，为 null 时表示新增模式 */
    fragment: {
      type: Object,
      default: null
    }
  },
  emits: ['close', 'save'],
  setup(props, { emit }) {
    /** 文件输入框引用 */
    const fileInput = ref(null);
    /** 提交状态标记 */
    const isSubmitting = ref(false);
    /** 新标签输入值 */
    const newTag = ref('');

    /** 预设颜色选项（8种马卡龙色系） */
    const presetColors = [
      '#ffffff', '#ff6b6b', '#ffa94d', '#ffd43b',
      '#69db7c', '#4dabf7', '#9775fa', '#f783ac'
    ];

    /** 是否为编辑模式（根据是否传入 fragment 判断） */
    const isEditing = computed(() => !!props.fragment);

    /** 表单响应式数据 */
    const formData = reactive({
      type: 'text',
      title: '',
      content: '',
      url: '',
      imageUrl: '',
      color: '#ffffff',
      tags: []
    });

    /**
     * 组件挂载时初始化表单数据
     * 编辑模式下回填原有数据
     */
    onMounted(() => {
      if (props.fragment) {
        formData.type = props.fragment.type || 'text';
        formData.title = props.fragment.title || '';
        formData.content = props.fragment.content || '';
        formData.url = props.fragment.url || '';
        formData.imageUrl = props.fragment.imageUrl || '';
        formData.color = props.fragment.color || '#ffffff';
        formData.tags = [...(props.fragment.tags || [])];
      }
    });

    /**
     * 添加新标签
     * 去除前后空格和 # 前缀，避免重复标签
     */
    function addTag() {
      const tag = newTag.value.trim().replace(/^#/, '');
      if (tag && !formData.tags.includes(tag)) {
        formData.tags.push(tag);
      }
      newTag.value = '';
    }

    /**
     * 删除指定索引的标签
     * @param {number} index - 标签索引
     */
    function removeTag(index) {
      formData.tags.splice(index, 1);
    }

    /**
     * 标签输入框键盘事件处理
     * Backspace 键且输入框为空时删除最后一个标签
     * @param {KeyboardEvent} event - 键盘事件对象
     */
    function handleTagKeydown(event) {
      if (event.key === 'Backspace' && !newTag.value && formData.tags.length > 0) {
        formData.tags.pop();
      }
    }

    /**
     * 处理图片文件上传
     * @param {Event} event - 文件选择事件对象
     */
    async function handleImageUpload(event) {
      const selectedFile = event.target.files[0];
      if (!selectedFile) return;

      try {
        isSubmitting.value = true;
        const response = await uploadImage(selectedFile);
        if (response.success) {
          formData.imageUrl = response.data.imageUrl;
        }
      } catch (error) {
        console.error('图片上传失败:', error);
        alert('图片上传失败，请重试');
      } finally {
        isSubmitting.value = false;
      }
    }

    /**
     * 移除已选择的图片
     */
    function removeImage() {
      formData.imageUrl = '';
      if (fileInput.value) {
        fileInput.value.value = '';
      }
    }

    /**
     * 提交表单数据到后端
     * 根据 isEditing 决定调用创建或更新接口
     */
    async function handleSubmit() {
      // 表单校验
      if (formData.type === 'text' && !formData.content.trim()) {
        alert('请输入文字内容');
        return;
      }
      if (formData.type === 'link' && !formData.url.trim()) {
        alert('请输入链接地址');
        return;
      }
      if (formData.type === 'image' && !formData.imageUrl) {
        alert('请上传图片');
        return;
      }

      isSubmitting.value = true;

      try {
        // 构造提交数据对象
        const fragmentData = {
          type: formData.type,
          title: formData.title.trim(),
          content: formData.content.trim(),
          url: formData.url.trim(),
          imageUrl: formData.imageUrl,
          color: formData.color,
          tags: formData.tags
        };

        // 根据模式调用对应 API
        if (isEditing.value) {
          await updateFragment(props.fragment.id, fragmentData);
        } else {
          await createFragment(fragmentData);
        }

        emit('save');
      } catch (error) {
        console.error('保存碎片失败:', error);
        alert('保存失败，请重试');
      } finally {
        isSubmitting.value = false;
      }
    }

    return {
      formData,
      fileInput,
      isSubmitting,
      isEditing,
      newTag,
      presetColors,
      addTag,
      removeTag,
      handleTagKeydown,
      handleImageUpload,
      removeImage,
      handleSubmit
    };
  }
};
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(4px);
}

.modal-container {
  background: white;
  border-radius: 20px;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #eee;
}

.modal-header h2 {
  font-size: 20px;
  font-weight: 600;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #999;
  padding: 4px 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #f5f5f5;
  color: #333;
}

.modal-form {
  padding: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #555;
  margin-bottom: 8px;
}

.type-selector {
  display: flex;
  gap: 10px;
}

.type-option {
  flex: 1;
  padding: 12px;
  border: 2px solid #e0e0e0;
  background: white;
  border-radius: 12px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-option:hover {
  border-color: #667eea;
}

.type-option.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: transparent;
  color: white;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  font-size: 14px;
  transition: border-color 0.2s ease;
  font-family: inherit;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #667eea;
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
}

.image-upload-area {
  border: 2px dashed #e0e0e0;
  border-radius: 12px;
  overflow: hidden;
  transition: border-color 0.2s ease;
}

.image-upload-area:hover {
  border-color: #667eea;
}

.file-input {
  display: none;
}

.upload-placeholder {
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
}

.upload-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 12px;
}

.upload-placeholder p {
  color: #666;
  font-size: 14px;
  margin-bottom: 4px;
}

.upload-hint {
  font-size: 12px;
  color: #999;
}

.image-preview {
  position: relative;
}

.image-preview img {
  width: 100%;
  height: auto;
  display: block;
}

.remove-image {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  border: none;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.color-picker {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.color-option {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 3px solid #e0e0e0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.color-option:hover {
  transform: scale(1.1);
}

.color-option.active {
  border-color: #333;
  transform: scale(1.15);
  box-shadow: 0 0 0 2px white, 0 0 0 4px #667eea;
}

.custom-color-input {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  padding: 0;
  overflow: hidden;
}

.tags-input-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  min-height: 48px;
  align-items: center;
}

.tag-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
  color: #667eea;
  border-radius: 20px;
  font-size: 13px;
}

.tag-remove {
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  font-size: 12px;
  padding: 0 2px;
  opacity: 0.7;
}

.tag-remove:hover {
  opacity: 1;
}

.tag-input {
  flex: 1;
  min-width: 100px;
  border: none;
  outline: none;
  font-size: 14px;
  padding: 4px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.btn-cancel,
.btn-submit {
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-cancel {
  background: #f5f5f5;
  border: none;
  color: #666;
}

.btn-cancel:hover {
  background: #e0e0e0;
}

.btn-submit {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
}

.btn-submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
