<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <div class="header-title">
          <h2>🎲 灵感碰撞</h2>
          <p class="subtitle">拖拽卡片到组合区，发现碎片之间的奇妙联系</p>
        </div>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="inspiration-content">
        <!-- 碰撞卡片区域（可拖拽） -->
        <div class="collision-zone">
          <p class="zone-hint">👇 拖拽下方卡片到组合区进行灵感连接</p>
          <div class="cards-container">
            <div
              v-for="(fragment, index) in fragments"
              :key="fragment.id"
              class="inspiration-card"
              :class="{
                'in-combine': combinedIds.includes(fragment.id),
                'dragging': draggingId === fragment.id
              }"
              :style="{
                borderLeftColor: fragment.color,
                '--delay': `${index * 0.1}s`
              }"
              :draggable="!combinedIds.includes(fragment.id)"
              @dragstart="handleDragStart($event, fragment)"
              @dragend="handleDragEnd"
              @click="toggleFragmentSelection(fragment)"
            >
              <div class="card-drag-handle">⋮⋮</div>
              <div class="card-type-badge">{{ getTypeIcon(fragment.type) }}</div>
              <div v-if="fragment.title" class="card-title">{{ fragment.title }}</div>
              <div v-if="fragment.type === 'text'" class="card-preview text-preview">
                {{ truncateText(fragment.content, 80) }}
              </div>
              <div v-else-if="fragment.type === 'link'" class="card-preview link-preview">
                <span class="link-icon">🔗</span>
                <span class="link-text">{{ truncateText(fragment.url, 40) }}</span>
              </div>
              <div v-else-if="fragment.type === 'image'" class="card-preview image-preview">
                <img :src="fragment.imageUrl" alt="灵感图片" />
              </div>
              <div v-if="fragment.tags && fragment.tags.length > 0" class="card-tags">
                <span v-for="tag in fragment.tags.slice(0, 2)" :key="tag" class="mini-tag">
                  #{{ tag }}
                </span>
              </div>
              <div v-if="combinedIds.includes(fragment.id)" class="selected-check">✓</div>
            </div>
          </div>
        </div>

        <!-- 灵感组合区（放置目标） -->
        <div
          class="combine-zone"
          :class="{ 'drag-over': isDragOver, 'has-items': combinedFragments.length > 0 }"
          @dragover.prevent="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
        >
          <div v-if="combinedFragments.length === 0 && !isDragOver" class="combine-placeholder">
            <span class="combine-icon">✨</span>
            <p>将卡片拖拽或点击添加到这里</p>
            <span class="combine-hint">选择2个以上碎片进行组合</span>
          </div>
          <div v-else class="combined-cards">
            <TransitionGroup name="combine-item">
              <div
                v-for="fragment in combinedFragments"
                :key="fragment.id"
                class="combined-card"
                :style="{ borderLeftColor: fragment.color }"
              >
                <div class="combined-type">{{ getTypeIcon(fragment.type) }}</div>
                <div class="combined-content">
                  <div v-if="fragment.title" class="combined-title">{{ fragment.title }}</div>
                  <div class="combined-text">{{ truncateText(fragment.content || fragment.url, 40) }}</div>
                </div>
                <button class="remove-combined" @click="removeFromCombine(fragment.id)">✕</button>
              </div>
            </TransitionGroup>
          </div>
        </div>

        <!-- 连接符号动画 -->
        <div v-if="combinedFragments.length >= 2" class="connection-effect">
          <div class="connection-line"></div>
          <div class="connection-sparkles">
            <span v-for="i in 8" :key="i" class="sparkle-dot" :style="{ '--i': i }"></span>
          </div>
        </div>

        <!-- 灵感提示 -->
        <div v-if="combinedFragments.length >= 2" class="inspiration-prompt">
          <div class="prompt-icon">💡</div>
          <p>{{ inspirationPrompt }}</p>
        </div>

        <!-- 组合备注输入 -->
        <div v-if="combinedFragments.length >= 2" class="note-section">
          <label class="note-label">记录你的创意想法（可选）</label>
          <textarea
            v-model="inspirationNote"
            class="note-textarea"
            placeholder="这些碎片碰撞出了怎样的火花？把你的创意记录下来..."
            rows="2"
          ></textarea>
        </div>

        <!-- 操作按钮 -->
        <div class="inspiration-actions">
          <button class="refresh-btn" @click="$emit('refresh')">
            🔄 重新抽取
          </button>
          <button
            class="combine-btn"
            :disabled="combinedFragments.length < 2"
            @click="handleSaveCombine"
          >
            💾 保存组合
          </button>
          <button class="close-action-btn" @click="$emit('close')">
            完成
          </button>
        </div>
      </div>

      <!-- 保存成功提示 -->
      <Transition name="toast">
        <div v-if="saveSuccess" class="save-toast">
          ✅ 灵感组合已保存到历史记录！
        </div>
      </Transition>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue';
import { saveInspirationCombine } from '../api/fragmentApi';

/**
 * 灵感碰撞弹窗组件
 * 支持拖拽卡片进行手动组合
 * 提供视觉反馈和组合记录功能
 */
export default {
  name: 'InspirationModal',
  props: {
    /**
     * 随机抽取的碎片数组
     */
    fragments: {
      type: Array,
      default: () => []
    },
    /**
     * 后端返回的灵感提示词
     */
    prompt: {
      type: String,
      default: ''
    }
  },
  emits: ['close', 'refresh'],
  setup(props) {
    // 已选中进行组合的碎片 ID 列表
    const combinedIds = ref([]);
    // 当前正在拖拽的碎片 ID
    const draggingId = ref(null);
    // 拖拽是否在组合区上方
    const isDragOver = ref(false);
    // 用户输入的创意备注
    const inspirationNote = ref('');
    // 组合保存成功提示
    const saveSuccess = ref(false);

    /**
     * 已选择的碎片对象数组
     */
    const combinedFragments = computed(() => {
      return props.fragments.filter(f => combinedIds.value.includes(f.id));
    });

    /**
     * 灵感提示文本
     */
    const inspirationPrompt = computed(() => {
      if (props.prompt) return props.prompt;
      const prompts = [
        '这些碎片之间会产生怎样的化学反应？',
        '试着把不同类型的想法连接起来...',
        '看似无关的元素，也许能碰撞出新的创意！'
      ];
      return prompts[Math.floor(Math.random() * prompts.length)];
    });

    /**
     * 获取碎片类型对应的图标
     * @param {string} type - 碎片类型
     * @returns {string} 图标 emoji
     */
    function getTypeIcon(type) {
      const iconMap = {
        text: '📝',
        link: '🔗',
        image: '🖼️'
      };
      return iconMap[type] || '📦';
    }

    /**
     * 截断长文本
     * @param {string} text - 原始文本
     * @param {number} maxLength - 最大长度
     * @returns {string} 截断后的文本
     */
    function truncateText(text, maxLength) {
      if (!text) return '';
      if (text.length <= maxLength) return text;
      return text.slice(0, maxLength) + '...';
    }

    /**
     * 切换碎片选中状态（点击时使用）
     * @param {Object} fragment - 碎片对象
     */
    function toggleFragmentSelection(fragment) {
      const index = combinedIds.value.indexOf(fragment.id);
      if (index > -1) {
        combinedIds.value.splice(index, 1);
      } else {
        combinedIds.value.push(fragment.id);
      }
    }

    /**
     * 从组合区移除碎片
     * @param {string} fragmentId - 碎片 ID
     */
    function removeFromCombine(fragmentId) {
      const index = combinedIds.value.indexOf(fragmentId);
      if (index > -1) {
        combinedIds.value.splice(index, 1);
      }
    }

    /**
     * 拖拽开始
     * @param {DragEvent} event - 拖拽事件对象
     * @param {Object} fragment - 被拖拽的碎片
     */
    function handleDragStart(event, fragment) {
      draggingId.value = fragment.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', fragment.id);
    }

    /**
     * 拖拽结束
     */
    function handleDragEnd() {
      draggingId.value = null;
      isDragOver.value = false;
    }

    /**
     * 拖拽经过组合区
     * @param {DragEvent} event - 拖拽事件对象
     */
    function handleDragOver(event) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      isDragOver.value = true;
    }

    /**
     * 拖拽离开组合区
     */
    function handleDragLeave() {
      isDragOver.value = false;
    }

    /**
     * 放置到组合区
     * @param {DragEvent} event - 放置事件对象
     */
    function handleDrop(event) {
      event.preventDefault();
      isDragOver.value = false;
      
      const fragmentId = event.dataTransfer.getData('text/plain');
      if (fragmentId && !combinedIds.value.includes(fragmentId)) {
        combinedIds.value.push(fragmentId);
      }
      draggingId.value = null;
    }

    /**
     * 保存灵感组合到后端
     */
    async function handleSaveCombine() {
      if (combinedFragments.value.length < 2) return;

      try {
        const response = await saveInspirationCombine({
          fragmentIds: combinedIds.value,
          note: inspirationNote.value
        });

        if (response.success) {
          saveSuccess.value = true;
          setTimeout(() => {
            saveSuccess.value = false;
          }, 2000);
        }
      } catch (error) {
        console.error('保存组合失败:', error);
      }
    }

    // 碎片列表变化时重置选择
    watch(() => props.fragments, () => {
      combinedIds.value = [];
      inspirationNote.value = '';
    });

    return {
      combinedIds,
      combinedFragments,
      draggingId,
      isDragOver,
      inspirationNote,
      inspirationPrompt,
      saveSuccess,
      getTypeIcon,
      truncateText,
      toggleFragmentSelection,
      removeFromCombine,
      handleDragStart,
      handleDragEnd,
      handleDragOver,
      handleDragLeave,
      handleDrop,
      handleSaveCombine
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
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(8px);
}

.modal-container {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border-radius: 24px;
  width: 100%;
  max-width: 900px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 25px 80px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 28px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.header-title h2 {
  font-size: 24px;
  font-weight: 700;
  color: #fff;
  margin-bottom: 6px;
}

.subtitle {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
}

.close-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.8);
  padding: 8px 12px;
  border-radius: 10px;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.inspiration-content {
  padding: 24px 28px;
}

/* 碰撞区 */
.collision-zone {
  margin-bottom: 20px;
}

.zone-hint {
  text-align: center;
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  margin-bottom: 16px;
}

.cards-container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.inspiration-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 14px;
  padding: 14px;
  border-left: 4px solid;
  box-shadow: 0 6px 25px rgba(0, 0, 0, 0.2);
  cursor: grab;
  transition: all 0.3s ease;
  position: relative;
  animation: cardSlideIn 0.5s ease forwards;
  animation-delay: var(--delay);
  opacity: 0;
  user-select: none;
}

@keyframes cardSlideIn {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.inspiration-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.3);
}

.inspiration-card:active {
  cursor: grabbing;
}

.inspiration-card.dragging {
  opacity: 0.5;
  transform: scale(0.95);
}

.inspiration-card.in-combine {
  opacity: 0.4;
  pointer-events: none;
}

.card-drag-handle {
  position: absolute;
  top: 8px;
  right: 8px;
  color: #ccc;
  font-size: 12px;
  cursor: grab;
}

.card-type-badge {
  font-size: 22px;
  margin-bottom: 8px;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 6px;
}

.card-preview {
  font-size: 12px;
  color: #555;
  line-height: 1.5;
}

.text-preview {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.link-preview {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #667eea;
  word-break: break-all;
}

.image-preview {
  margin: -14px -14px 8px -14px;
  border-radius: 10px 10px 0 0;
  overflow: hidden;
}

.image-preview img {
  width: 100%;
  height: 100px;
  object-fit: cover;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.mini-tag {
  font-size: 10px;
  padding: 2px 6px;
  background: #f0f0f0;
  color: #666;
  border-radius: 8px;
}

.selected-check {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 24px;
  height: 24px;
  background: #69db7c;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

/* 组合区 */
.combine-zone {
  min-height: 120px;
  border: 2px dashed rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  padding: 20px;
  transition: all 0.3s ease;
  background: rgba(255, 255, 255, 0.03);
}

.combine-zone.drag-over {
  border-color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  transform: scale(1.02);
}

.combine-zone.has-items {
  border-style: solid;
  border-color: rgba(102, 126, 234, 0.5);
}

.combine-placeholder {
  text-align: center;
  padding: 20px;
}

.combine-icon {
  font-size: 36px;
  display: block;
  margin-bottom: 10px;
}

.combine-placeholder p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin-bottom: 6px;
}

.combine-hint {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.combined-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.combined-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 12px;
  border-left: 3px solid;
  transition: all 0.3s ease;
}

.combined-card:hover {
  background: rgba(255, 255, 255, 0.15);
}

.combined-type {
  font-size: 20px;
}

.combined-content {
  flex: 1;
  min-width: 0;
}

.combined-title {
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 2px;
}

.combined-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.remove-combined {
  background: rgba(255, 107, 107, 0.2);
  border: none;
  color: #ff6b6b;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.remove-combined:hover {
  background: rgba(255, 107, 107, 0.4);
}

/* 连接动画效果 */
.connection-effect {
  position: relative;
  height: 40px;
  margin: 16px 0;
}

.connection-line {
  position: absolute;
  top: 50%;
  left: 10%;
  right: 10%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #667eea, #f093fb, transparent);
  animation: linePulse 2s ease-in-out infinite;
}

@keyframes linePulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.connection-sparkles {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.sparkle-dot {
  position: absolute;
  width: 6px;
  height: 6px;
  background: #ffd700;
  border-radius: 50%;
  animation: sparkleFloat 2s ease-in-out infinite;
  animation-delay: calc(var(--i) * 0.2s);
}

.sparkle-dot:nth-child(1) { top: -15px; left: -30px; }
.sparkle-dot:nth-child(2) { top: -10px; left: 30px; }
.sparkle-dot:nth-child(3) { top: 15px; left: -20px; }
.sparkle-dot:nth-child(4) { top: 10px; left: 25px; }
.sparkle-dot:nth-child(5) { top: -20px; left: 0; }
.sparkle-dot:nth-child(6) { top: 20px; left: 5px; }
.sparkle-dot:nth-child(7) { top: -5px; left: -40px; }
.sparkle-dot:nth-child(8) { top: 5px; left: 40px; }

@keyframes sparkleFloat {
  0%, 100% {
    opacity: 0;
    transform: scale(0);
  }
  50% {
    opacity: 1;
    transform: scale(1);
    box-shadow: 0 0 8px #ffd700;
  }
}

/* 组合动画 */
.combine-item-enter-active {
  animation: combineIn 0.4s ease;
}

.combine-item-leave-active {
  animation: combineOut 0.3s ease;
}

@keyframes combineIn {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes combineOut {
  to {
    opacity: 0;
    transform: translateX(20px);
  }
}

/* 灵感提示 */
.inspiration-prompt {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: rgba(255, 215, 0, 0.1);
  border-radius: 12px;
  border: 1px solid rgba(255, 215, 0, 0.2);
  margin-bottom: 16px;
}

.prompt-icon {
  font-size: 28px;
  animation: iconBounce 2s ease-in-out infinite;
}

@keyframes iconBounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

.inspiration-prompt p {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.5;
}

/* 备注区 */
.note-section {
  margin-bottom: 20px;
}

.note-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 8px;
}

.note-textarea {
  width: 100%;
  padding: 12px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: #fff;
  font-size: 13px;
  resize: vertical;
  font-family: inherit;
}

.note-textarea:focus {
  outline: none;
  border-color: #667eea;
}

.note-textarea::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

/* 操作按钮 */
.inspiration-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.refresh-btn,
.combine-btn,
.close-action-btn {
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
}

.refresh-btn {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.refresh-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.combine-btn {
  background: linear-gradient(135deg, #ffd700 0%, #ffb700 100%);
  color: #1a1a2e;
}

.combine-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(255, 215, 0, 0.4);
}

.combine-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.close-action-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.close-action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
}

/* 保存成功Toast提示 */
.save-toast {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #69db7c 0%, #51cf66 100%);
  color: white;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 8px 25px rgba(105, 219, 124, 0.4);
  z-index: 100;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

@media (max-width: 640px) {
  .cards-container {
    grid-template-columns: 1fr;
  }
  
  .inspiration-actions {
    flex-direction: column;
  }
}
</style>
