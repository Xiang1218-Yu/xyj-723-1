<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <div class="header-title">
          <h2>📚 灵感组合历史</h2>
          <p class="subtitle">查看你保存的所有创意碰撞记录</p>
        </div>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="combinations-content">
        <!-- 加载状态 -->
        <div v-if="isLoading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>加载中...</p>
        </div>

        <!-- 组合列表 -->
        <div v-else-if="combinations.length > 0" class="combinations-list">
          <TransitionGroup name="list-item">
            <div
              v-for="combination in combinations"
              :key="combination.id"
              class="combination-card"
            >
              <!-- 组合头部：时间和删除按钮 -->
              <div class="combination-header">
                <span class="combination-time">
                  🕐 {{ formatTime(combination.createdAt) }}
                </span>
                <button
                  class="delete-combine-btn"
                  @click="handleDelete(combination.id)"
                  title="删除此组合"
                >
                  🗑️
                </button>
              </div>

              <!-- 组合中的碎片预览 -->
              <div class="combination-fragments">
                <div
                  v-for="(preview, idx) in combination.fragmentPreviews"
                  :key="preview.id"
                  class="preview-item"
                  :style="{ borderLeftColor: preview.color || '#667eea' }"
                >
                  <span class="preview-type">{{ getTypeIcon(preview.type) }}</span>
                  <div class="preview-content">
                    <div v-if="preview.title" class="preview-title">{{ preview.title }}</div>
                    <div v-if="preview.imageUrl" class="preview-image-wrapper">
                      <img :src="preview.imageUrl" alt="" class="preview-image" />
                    </div>
                    <div class="preview-text">{{ truncateText(preview.contentPreview, 60) }}</div>
                  </div>
                  <span v-if="idx < combination.fragmentPreviews.length - 1" class="connector">+</span>
                </div>
              </div>

              <!-- 组合备注 -->
              <div v-if="combination.note" class="combination-note">
                <span class="note-label">💡 创意记录：</span>
                <p>{{ combination.note }}</p>
              </div>
            </div>
          </TransitionGroup>
        </div>

        <!-- 空状态 -->
        <div v-else class="empty-state">
          <div class="empty-icon">📭</div>
          <p>还没有保存任何灵感组合</p>
          <p class="empty-hint">在灵感碰撞中点击"保存组合"来记录你的创意</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { getCombinations, deleteCombination } from '../api/fragmentApi';

/**
 * 灵感组合历史记录弹窗组件
 * 展示所有已保存的灵感组合记录，支持删除
 */
export default {
  name: 'CombinationsModal',
  emits: ['close'],
  setup() {
    /** 组合记录数组 */
    const combinations = ref([]);
    /** 加载状态 */
    const isLoading = ref(true);

    /**
     * 加载历史组合记录
     */
    async function loadCombinations() {
      isLoading.value = true;
      try {
        const response = await getCombinations(50);
        if (response.success) {
          combinations.value = response.data;
        }
      } catch (error) {
        console.error('加载组合历史失败:', error);
      } finally {
        isLoading.value = false;
      }
    }

    /**
     * 删除指定组合记录
     * @param {string} id - 组合记录 ID
     */
    async function handleDelete(id) {
      if (confirm('确定要删除这条灵感组合记录吗？')) {
        try {
          await deleteCombination(id);
          combinations.value = combinations.value.filter(c => c.id !== id);
        } catch (error) {
          console.error('删除组合失败:', error);
          alert('删除失败，请重试');
        }
      }
    }

    /**
     * 获取类型图标
     * @param {string} type - 碎片类型
     * @returns {string} emoji图标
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
     * 截断文本
     * @param {string} text - 原文本
     * @param {number} maxLen - 最大长度
     * @returns {string} 截断后文本
     */
    function truncateText(text, maxLen) {
      if (!text) return '';
      return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
    }

    /**
     * 格式化时间为可读格式
     * @param {string} dateString - ISO日期字符串
     * @returns {string} 格式化后的时间
     */
    function formatTime(dateString) {
      const date = new Date(dateString);
      const now = new Date();
      const diff = now - date;
      const days = Math.floor(diff / 86400000);

      if (days === 0) {
        return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
      }
      if (days === 1) {
        return `昨天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
      }
      if (days < 7) {
        return `${days}天前`;
      }
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }

    onMounted(() => {
      loadCombinations();
    });

    return {
      combinations,
      isLoading,
      handleDelete,
      getTypeIcon,
      truncateText,
      formatTime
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
  max-width: 700px;
  max-height: 85vh;
  overflow-y: auto;
  box-shadow: 0 25px 80px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 28px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  position: sticky;
  top: 0;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  z-index: 10;
}

.header-title h2 {
  font-size: 22px;
  font-weight: 700;
  color: #fff;
  margin-bottom: 6px;
}

.subtitle {
  font-size: 13px;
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

.combinations-content {
  padding: 24px 28px;
}

/* 加载状态 */
.loading-state {
  text-align: center;
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.6);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 组合列表 */
.combinations-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.combination-card {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  padding: 18px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: all 0.3s ease;
}

.combination-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
}

.combination-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.combination-time {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.delete-combine-btn {
  background: rgba(255, 107, 107, 0.1);
  border: none;
  font-size: 14px;
  cursor: pointer;
  padding: 6px 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
  opacity: 0.6;
}

.delete-combine-btn:hover {
  opacity: 1;
  background: rgba(255, 107, 107, 0.2);
}

/* 碎片预览 */
.combination-fragments {
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
}

.preview-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 12px;
  border-left: 3px solid;
  position: relative;
}

.preview-type {
  font-size: 20px;
  flex-shrink: 0;
}

.preview-content {
  flex: 1;
  min-width: 0;
}

.preview-title {
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.preview-image-wrapper {
  margin-bottom: 6px;
  border-radius: 6px;
  overflow: hidden;
  max-width: 120px;
}

.preview-image {
  width: 100%;
  height: 80px;
  object-fit: cover;
  display: block;
}

.preview-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
  word-break: break-word;
}

.connector {
  position: absolute;
  left: 22px;
  bottom: -14px;
  width: 20px;
  height: 20px;
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: bold;
  z-index: 1;
}

.preview-item:last-child .connector {
  display: none;
}

/* 组合备注 */
.combination-note {
  margin-top: 14px;
  padding: 12px;
  background: rgba(255, 215, 0, 0.08);
  border-radius: 10px;
  border: 1px solid rgba(255, 215, 0, 0.15);
}

.note-label {
  font-size: 12px;
  color: #ffd700;
  font-weight: 600;
}

.combination-note p {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 6px;
  line-height: 1.6;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 56px;
  margin-bottom: 16px;
}

.empty-state p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 15px;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 13px !important;
  color: rgba(255, 255, 255, 0.4) !important;
}

/* 列表动画 */
.list-item-enter-active,
.list-item-leave-active {
  transition: all 0.3s ease;
}

.list-item-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.list-item-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

@media (max-width: 640px) {
  .combinations-content {
    padding: 16px;
  }
  
  .modal-header {
    padding: 16px;
  }
}
</style>
