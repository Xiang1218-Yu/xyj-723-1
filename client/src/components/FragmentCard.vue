<script setup>
/**
 * 单张碎片卡片组件
 * 负责根据类型渲染文字/链接/图片内容，并提供编辑、删除操作入口。
 */
import { formatDateTime } from '../utils/format.js';

defineProps({
  // 碎片数据对象
  fragment: {
    type: Object,
    required: true
  }
});

// 向父组件抛出编辑 / 删除事件
const emit = defineEmits(['edit', 'delete']);
</script>

<template>
  <div class="fragment-card" :style="{ borderTopColor: fragment.color }">
    <!-- 图片类型 -->
    <img
      v-if="fragment.type === 'image' && fragment.imageUrl"
      class="card-image"
      :src="fragment.imageUrl"
      alt="碎片图片"
    />

    <!-- 链接类型 -->
    <a
      v-else-if="fragment.type === 'link'"
      class="card-link"
      :href="fragment.content"
      target="_blank"
      rel="noopener"
    >{{ fragment.content }}</a>

    <!-- 文字类型 -->
    <p v-else class="card-text">{{ fragment.content }}</p>

    <!-- 标签 -->
    <div v-if="fragment.tags.length" class="card-tags">
      <span v-for="tagValue in fragment.tags" :key="tagValue" class="card-tag"># {{ tagValue }}</span>
    </div>

    <!-- 底部信息与操作 -->
    <div class="card-footer">
      <span class="card-time">
        {{ formatDateTime(fragment.createdAt) }}
        <em v-if="fragment.updatedAt" class="edited-flag">（已编辑）</em>
      </span>
      <div class="card-actions">
        <button class="btn-link" @click="emit('edit', fragment)">编辑</button>
        <button class="btn-link danger" @click="emit('delete', fragment.id)">删除</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fragment-card {
  background: #fff;
  border-radius: 10px;
  border-top: 4px solid #ffd54f;
  padding: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  box-sizing: border-box;
}

.fragment-card:hover {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}

.card-image {
  width: 100%;
  border-radius: 6px;
  display: block;
}

.card-link {
  color: #4f6cff;
  word-break: break-all;
  text-decoration: none;
}

.card-link:hover {
  text-decoration: underline;
}

.card-text {
  font-size: 15px;
  line-height: 1.6;
  word-break: break-word;
  white-space: pre-wrap;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.card-tag {
  font-size: 12px;
  color: #4f6cff;
  background: #eef1ff;
  padding: 2px 8px;
  border-radius: 10px;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.card-time {
  font-size: 12px;
  color: #999;
}

.edited-flag {
  font-style: normal;
  color: #bbb;
}

.card-actions {
  display: flex;
  gap: 10px;
}

.btn-link {
  background: transparent;
  border: none;
  color: #4f6cff;
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.btn-link.danger {
  color: #f06292;
}
</style>
