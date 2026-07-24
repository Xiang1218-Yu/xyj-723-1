<script setup>
/**
 * 多维度筛选栏组件
 * 通过 v-model 与父组件双向同步筛选条件，
 * 变更时抛出 change 事件触发父组件重新加载数据。
 */

const props = defineProps({
  // 当前筛选条件对象 { keyword, type, color, tag }
  filters: {
    type: Object,
    required: true
  },
  // 时间线排序方向
  timelineOrder: {
    type: String,
    required: true
  },
  // 可选颜色与标签元数据
  meta: {
    type: Object,
    required: true
  }
});

const emit = defineEmits(['update:filters', 'update:timelineOrder', 'change']);

/**
 * 更新某个筛选字段并通知父组件
 */
function updateFilter(key, value) {
  emit('update:filters', { ...props.filters, [key]: value });
  emit('change');
}

/**
 * 更新时间线排序
 */
function updateOrder(event) {
  emit('update:timelineOrder', event.target.value);
  emit('change');
}
</script>

<template>
  <section class="filter-bar">
    <!-- 关键字搜索 -->
    <input
      class="filter-input"
      type="text"
      :value="filters.keyword"
      placeholder="搜索内容关键字…"
      @input="updateFilter('keyword', $event.target.value)"
    />

    <!-- 类型筛选 -->
    <select
      class="filter-select"
      :value="filters.type"
      @change="updateFilter('type', $event.target.value)"
    >
      <option value="">全部类型</option>
      <option value="text">文字</option>
      <option value="link">链接</option>
      <option value="image">图片</option>
    </select>

    <!-- 颜色筛选 -->
    <div class="color-filter">
      <span
        class="color-dot all"
        :class="{ active: filters.color === '' }"
        title="全部颜色"
        @click="updateFilter('color', '')"
      ></span>
      <span
        v-for="colorValue in meta.colors"
        :key="colorValue"
        class="color-dot"
        :class="{ active: filters.color === colorValue }"
        :style="{ background: colorValue }"
        @click="updateFilter('color', colorValue)"
      ></span>
    </div>

    <!-- 标签筛选 -->
    <div class="tag-filter">
      <span
        class="tag-chip"
        :class="{ active: filters.tag === '' }"
        @click="updateFilter('tag', '')"
      >全部标签</span>
      <span
        v-for="tagValue in meta.tags"
        :key="tagValue"
        class="tag-chip"
        :class="{ active: filters.tag === tagValue }"
        @click="updateFilter('tag', tagValue)"
      ># {{ tagValue }}</span>
    </div>

    <!-- 时间线排序 -->
    <select class="filter-select" :value="timelineOrder" @change="updateOrder">
      <option value="desc">时间线：最新优先</option>
      <option value="asc">时间线：最早优先</option>
    </select>
  </section>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  background: #fff;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.filter-input,
.filter-select {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 14px;
  outline: none;
}

.filter-input:focus,
.filter-select:focus {
  border-color: #4f6cff;
}

.color-filter {
  display: flex;
  gap: 8px;
  align-items: center;
}

.color-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
}

.color-dot.all {
  background: linear-gradient(135deg, #eee, #ccc);
}

.color-dot:hover {
  transform: scale(1.15);
}

.color-dot.active {
  border-color: #333;
  box-shadow: 0 0 0 2px #fff, 0 0 0 4px #333;
}

.tag-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-chip {
  background: #eef1ff;
  color: #4f6cff;
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
}

.tag-chip:hover,
.tag-chip.active {
  background: #4f6cff;
  color: #fff;
}
</style>
