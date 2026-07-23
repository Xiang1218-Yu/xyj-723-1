<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <div class="header-title">
          <h2>🎲 灵感碰撞</h2>
          <p class="subtitle">随机组合碎片，激发新的创意火花</p>
        </div>
        <button class="close-btn" @click="$emit('close')">✕</button>
      </div>

      <div class="inspiration-content">
        <div class="collision-zone" ref="collisionZone">
          <TransitionGroup name="card-collision">
            <div
              v-for="(fragment, index) in fragments"
              :key="fragment.id"
              class="inspiration-card"
              :class="`card-${index}`"
              :style="{ '--delay': `${index * 0.15}s`, borderLeftColor: fragment.color }"
            >
              <div class="card-type-badge">
                {{ getTypeIcon(fragment.type) }}
              </div>
              <div v-if="fragment.title" class="card-title">{{ fragment.title }}</div>
              <div v-if="fragment.type === 'text'" class="card-preview text-preview">
                {{ truncateText(fragment.content, 100) }}
              </div>
              <div v-else-if="fragment.type === 'link'" class="card-preview link-preview">
                <span class="link-icon">🔗</span>
                <span class="link-text">{{ truncateText(fragment.url, 50) }}</span>
              </div>
              <div v-else-if="fragment.type === 'image'" class="card-preview image-preview">
                <img :src="fragment.imageUrl" alt="灵感图片" />
              </div>
              <div v-if="fragment.tags && fragment.tags.length > 0" class="card-tags">
                <span v-for="tag in fragment.tags.slice(0, 3)" :key="tag" class="mini-tag">
                  #{{ tag }}
                </span>
              </div>
            </div>
          </TransitionGroup>

          <!-- 碰撞效果装饰 -->
          <div class="sparkles">
            <span v-for="i in 6" :key="i" class="sparkle" :style="{ '--i': i }"></span>
          </div>
        </div>

        <!-- 灵感连接提示 -->
        <div class="connection-prompt">
          <div class="prompt-icon">💡</div>
          <p>这些看似无关的碎片之间，会产生怎样奇妙的联系？</p>
          <p class="sub-prompt">试着想想它们的共同点，或者如何将它们组合在一起...</p>
        </div>

        <!-- 操作按钮 -->
        <div class="inspiration-actions">
          <button class="refresh-btn" @click="$emit('refresh')">
            🔄 重新碰撞
          </button>
          <button class="close-action-btn" @click="$emit('close')">
            收集灵感
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'InspirationModal',
  props: {
    fragments: {
      type: Array,
      default: () => []
    }
  },
  emits: ['close', 'refresh'],
  setup() {
    // 获取类型图标
    function getTypeIcon(type) {
      const iconMap = {
        text: '📝',
        link: '🔗',
        image: '🖼️'
      };
      return iconMap[type] || '📦';
    }

    // 截断文本
    function truncateText(text, maxLength) {
      if (!text) return '';
      if (text.length <= maxLength) return text;
      return text.slice(0, maxLength) + '...';
    }

    return {
      getTypeIcon,
      truncateText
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
  max-width: 800px;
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
  padding: 28px;
}

.collision-zone {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: stretch;
  gap: 20px;
  min-height: 280px;
  padding: 20px;
}

.inspiration-card {
  flex: 1;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 16px;
  border-left: 4px solid;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  opacity: 0;
  transform: scale(0.5) rotate(-10deg);
  animation: cardBounce 0.6s ease forwards;
  animation-delay: var(--delay);
  position: relative;
  z-index: 1;
}

.inspiration-card.card-0 {
  transform-origin: left center;
}

.inspiration-card.card-1 {
  transform-origin: center;
  animation-delay: calc(var(--delay) + 0.1s);
}

.inspiration-card.card-2 {
  transform-origin: right center;
}

@keyframes cardBounce {
  0% {
    opacity: 0;
    transform: scale(0.5) rotate(-15deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.05) rotate(3deg);
  }
  70% {
    transform: scale(0.98) rotate(-1deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

.card-type-badge {
  font-size: 24px;
  margin-bottom: 10px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
  line-height: 1.3;
}

.card-preview {
  font-size: 13px;
  color: #555;
  line-height: 1.6;
}

.text-preview {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.link-preview {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #667eea;
  word-break: break-all;
}

.link-icon {
  flex-shrink: 0;
}

.image-preview {
  margin: -16px -16px 10px -16px;
  border-radius: 12px 12px 0 0;
  overflow: hidden;
}

.image-preview img {
  width: 100%;
  height: 120px;
  object-fit: cover;
  display: block;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 10px;
}

.mini-tag {
  font-size: 10px;
  padding: 2px 6px;
  background: #f0f0f0;
  color: #666;
  border-radius: 8px;
}

/* 粒子闪烁效果 */
.sparkles {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.sparkle {
  position: absolute;
  width: 8px;
  height: 8px;
  background: #ffd700;
  border-radius: 50%;
  opacity: 0;
  animation: sparkleAnim 1.5s ease-in-out infinite;
  animation-delay: calc(var(--i) * 0.2s);
}

.sparkle:nth-child(1) { top: -40px; left: -60px; }
.sparkle:nth-child(2) { top: -30px; left: 60px; }
.sparkle:nth-child(3) { top: 40px; left: -50px; }
.sparkle:nth-child(4) { top: 35px; left: 55px; }
.sparkle:nth-child(5) { top: -50px; left: 0; }
.sparkle:nth-child(6) { top: 50px; left: 5px; }

@keyframes sparkleAnim {
  0%, 100% {
    opacity: 0;
    transform: scale(0);
  }
  50% {
    opacity: 1;
    transform: scale(1);
    box-shadow: 0 0 10px #ffd700, 0 0 20px #ffd700;
  }
}

.connection-prompt {
  text-align: center;
  padding: 24px;
  margin-top: 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.prompt-icon {
  font-size: 36px;
  margin-bottom: 12px;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.connection-prompt p {
  color: rgba(255, 255, 255, 0.9);
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
}

.sub-prompt {
  color: rgba(255, 255, 255, 0.5) !important;
  font-size: 13px !important;
  font-weight: 400 !important;
}

.inspiration-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 24px;
}

.refresh-btn,
.close-action-btn {
  padding: 14px 28px;
  border-radius: 14px;
  font-size: 15px;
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
  transform: translateY(-2px);
}

.close-action-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.close-action-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
}

/* 卡片碰撞动画 */
.card-collision-enter-active {
  animation: cardBounce 0.6s ease forwards;
}

.card-collision-leave-active {
  animation: cardExit 0.4s ease forwards;
}

@keyframes cardExit {
  to {
    opacity: 0;
    transform: scale(0.8) translateY(20px);
  }
}

@media (max-width: 640px) {
  .collision-zone {
    flex-direction: column;
  }

  .inspiration-card {
    animation: cardBounceMobile 0.6s ease forwards;
  }

  @keyframes cardBounceMobile {
    0% {
      opacity: 0;
      transform: translateX(-30px);
    }
    50% {
      opacity: 1;
      transform: translateX(5px);
    }
    100% {
      opacity: 1;
      transform: translateX(0);
    }
  }
}
</style>
