<template>
  <div class="fragment-card" :style="{ borderLeftColor: fragment.color }">
    <!-- 卡片头部：类型标识和操作按钮 -->
    <div class="card-header">
      <span class="type-badge" :class="`type-${fragment.type}`">
        {{ typeIcon }} {{ typeLabel }}
      </span>
      <div class="card-actions">
        <button class="action-btn edit-btn" @click="$emit('edit')" title="编辑">✏️</button>
        <button class="action-btn delete-btn" @click="$emit('delete')" title="删除">🗑️</button>
      </div>
    </div>

    <!-- 卡片标题 -->
    <h3 v-if="fragment.title" class="card-title">{{ fragment.title }}</h3>

    <!-- 文字类型内容 -->
    <div v-if="fragment.type === 'text'" class="card-content text-content">
      {{ fragment.content }}
    </div>

    <!-- 链接类型内容 -->
    <div v-else-if="fragment.type === 'link'" class="card-content link-content">
      <a :href="fragment.url" target="_blank" rel="noopener noreferrer" class="link-url">
        🔗 {{ fragment.url }}
      </a>
      <p v-if="fragment.content" class="link-description">{{ fragment.content }}</p>
    </div>

    <!-- 图片类型内容 -->
    <div v-else-if="fragment.type === 'image'" class="card-content image-content">
      <img :src="fragment.imageUrl" :alt="fragment.title || '图片'" class="card-image" loading="lazy" />
      <p v-if="fragment.content" class="image-caption">{{ fragment.content }}</p>
    </div>

    <!-- 标签区域 -->
    <div v-if="fragment.tags && fragment.tags.length > 0" class="card-tags">
      <span v-for="tag in fragment.tags" :key="tag" class="tag">
        #{{ tag }}
      </span>
    </div>

    <!-- 卡片底部：时间 -->
    <div class="card-footer">
      <span class="card-time">{{ formatTime(fragment.createdAt) }}</span>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue';

/**
 * 碎片卡片组件
 * 根据碎片类型（文字/链接/图片）展示不同样式的卡片
 * 支持编辑、删除操作，带悬停动画效果
 */
export default {
  name: 'FragmentCard',
  props: {
    /** 碎片数据对象 */
    fragment: {
      type: Object,
      required: true
    }
  },
  emits: ['delete', 'edit'],
  setup(props) {
    /** 碎片类型与图标映射表 */
    const typeIconMap = {
      text: '📝',
      link: '🔗',
      image: '🖼️'
    };

    /** 碎片类型与中文名称映射表 */
    const typeLabelMap = {
      text: '文字',
      link: '链接',
      image: '图片'
    };

    /** 当前碎片类型图标 */
    const typeIcon = computed(() => typeIconMap[props.fragment.type] || '📦');
    /** 当前碎片类型名称 */
    const typeLabel = computed(() => typeLabelMap[props.fragment.type] || '其他');

    /**
     * 格式化时间为相对时间显示
     * @param {string} dateString - ISO 格式日期字符串
     * @returns {string} 相对时间文本（如"3分钟前"、"2天前"）
     */
    function formatTime(dateString) {
      const date = new Date(dateString);
      const now = new Date();
      const diffMilliseconds = now - date;
      const minutes = Math.floor(diffMilliseconds / 60000);
      const hours = Math.floor(diffMilliseconds / 3600000);
      const days = Math.floor(diffMilliseconds / 86400000);

      // 根据时间差返回友好的相对时间
      if (minutes < 1) return '刚刚';
      if (minutes < 60) return `${minutes}分钟前`;
      if (hours < 24) return `${hours}小时前`;
      if (days < 7) return `${days}天前`;

      // 超过7天显示具体日期
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric'
      });
    }

    return {
      typeIcon,
      typeLabel,
      formatTime
    };
  }
};
</script>

<style scoped>
.fragment-card {
  background: white;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  border-left: 4px solid #667eea;
  transition: all 0.3s ease;
  cursor: pointer;
}

.fragment-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.type-badge {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: 500;
}

.type-text {
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
  color: #667eea;
}

.type-link {
  background: linear-gradient(135deg, #f093fb20 0%, #f5576c20 100%);
  color: #f5576c;
}

.type-image {
  background: linear-gradient(135deg, #4facfe20 0%, #00f2fe20 100%);
  color: #4facfe;
}

.card-actions {
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.fragment-card:hover .card-actions {
  opacity: 1;
}

.action-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  padding: 4px;
  border-radius: 6px;
  transition: background 0.2s ease;
}

.action-btn:hover {
  background: #f0f0f0;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 10px;
  line-height: 1.4;
}

.card-content {
  margin-bottom: 12px;
}

.text-content {
  font-size: 14px;
  line-height: 1.7;
  color: #555;
  word-break: break-word;
}

.link-content .link-url {
  display: block;
  font-size: 13px;
  color: #667eea;
  text-decoration: none;
  word-break: break-all;
  margin-bottom: 8px;
  transition: color 0.2s ease;
}

.link-content .link-url:hover {
  color: #764ba2;
  text-decoration: underline;
}

.link-description {
  font-size: 13px;
  color: #666;
  line-height: 1.6;
}

.image-content {
  margin: -16px -16px 12px -16px;
}

.card-image {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 12px 12px 0 0;
}

.image-caption {
  font-size: 13px;
  color: #666;
  padding: 12px 16px 0 16px;
  line-height: 1.5;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.tag {
  font-size: 11px;
  padding: 3px 8px;
  background: #f5f5f5;
  color: #666;
  border-radius: 12px;
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.card-time {
  font-size: 11px;
  color: #999;
}
</style>
