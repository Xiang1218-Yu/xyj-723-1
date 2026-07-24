<template>
  <div class="filter-bar">
    <div class="filter-section">
      <!-- 类型筛选 -->
      <div class="filter-group">
        <label class="filter-label">类型</label>
        <div class="filter-options">
          <button
            class="filter-btn"
            :class="{ active: selectedType === '' }"
            @click="$emit('update:type', '')"
          >
            全部
          </button>
          <button
            class="filter-btn"
            :class="{ active: selectedType === 'text' }"
            @click="$emit('update:type', 'text')"
          >
            📝 文字
          </button>
          <button
            class="filter-btn"
            :class="{ active: selectedType === 'link' }"
            @click="$emit('update:type', 'link')"
          >
            🔗 链接
          </button>
          <button
            class="filter-btn"
            :class="{ active: selectedType === 'image' }"
            @click="$emit('update:type', 'image')"
          >
            🖼️ 图片
          </button>
        </div>
      </div>

      <!-- 颜色筛选 -->
      <div class="filter-group" v-if="colors.length > 0">
        <label class="filter-label">颜色</label>
        <div class="filter-options color-options">
          <button
            class="color-btn"
            :class="{ active: selectedColor === '' }"
            @click="$emit('update:color', '')"
            title="全部颜色"
          >
            🌈
          </button>
          <button
            v-for="color in colors"
            :key="color"
            class="color-btn"
            :class="{ active: selectedColor === color }"
            :style="{ backgroundColor: color }"
            @click="$emit('update:color', selectedColor === color ? '' : color)"
          ></button>
        </div>
      </div>

      <!-- 标签筛选 -->
      <div class="filter-group" v-if="tags.length > 0">
        <label class="filter-label">标签</label>
        <div class="filter-options tag-options">
          <button
            class="filter-btn"
            :class="{ active: selectedTag === '' }"
            @click="$emit('update:tag', '')"
          >
            全部
          </button>
          <button
            v-for="tag in tags"
            :key="tag"
            class="filter-btn tag-btn"
            :class="{ active: selectedTag === tag }"
            @click="$emit('update:tag', selectedTag === tag ? '' : tag)"
          >
            #{{ tag }}
          </button>
        </div>
      </div>

      <!-- 时间筛选 -->
      <div class="filter-group date-filter">
        <label class="filter-label">时间范围</label>
        <div class="date-inputs">
          <input
            type="date"
            class="date-input"
            :value="startDate"
            @input="$emit('update:startDate', $event.target.value)"
            placeholder="开始日期"
          />
          <span class="date-separator">至</span>
          <input
            type="date"
            class="date-input"
            :value="endDate"
            @input="$emit('update:endDate', $event.target.value)"
            placeholder="结束日期"
          />
        </div>
      </div>
    </div>

    <!-- 清除筛选按钮 -->
    <button class="clear-btn" @click="$emit('clear')" v-if="hasActiveFilters">
      ✕ 清除筛选
    </button>
  </div>
</template>

<script>
import { computed } from 'vue';

/**
 * 筛选栏组件
 * 提供多维度筛选功能：类型、颜色、标签、时间范围
 * 使用 v-model 模式与父组件双向绑定筛选条件
 */
export default {
  name: 'FilterBar',
  props: {
    /** 可选标签列表 */
    tags: {
      type: Array,
      default: () => []
    },
    /** 可选颜色列表 */
    colors: {
      type: Array,
      default: () => []
    },
    /** 当前选中的颜色筛选值 */
    selectedColor: {
      type: String,
      default: ''
    },
    /** 当前选中的标签筛选值 */
    selectedTag: {
      type: String,
      default: ''
    },
    /** 当前选中的类型筛选值 */
    selectedType: {
      type: String,
      default: ''
    },
    /** 时间范围开始日期 */
    startDate: {
      type: String,
      default: ''
    },
    /** 时间范围结束日期 */
    endDate: {
      type: String,
      default: ''
    }
  },
  emits: ['update:color', 'update:tag', 'update:type', 'update:startDate', 'update:endDate', 'clear'],
  setup(props) {
    /**
     * 计算是否有激活的筛选条件
     * 用于控制"清除筛选"按钮的显示
     */
    const hasActiveFilters = computed(() => {
      return !!(
        props.selectedColor ||
        props.selectedTag ||
        props.selectedType ||
        props.startDate ||
        props.endDate
      );
    });

    return {
      hasActiveFilters
    };
  }
};
</script>

<style scoped>
.filter-bar {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 16px 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.filter-section {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: flex-start;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-btn {
  padding: 6px 14px;
  border: 2px solid #e0e0e0;
  background: white;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #666;
}

.filter-btn:hover {
  border-color: #667eea;
  color: #667eea;
}

.filter-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-color: transparent;
  color: white;
}

.color-options {
  gap: 8px;
}

.color-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid #e0e0e0;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.color-btn:hover {
  transform: scale(1.1);
}

.color-btn.active {
  border-color: #333;
  transform: scale(1.15);
  box-shadow: 0 0 0 2px white, 0 0 0 4px #667eea;
}

.tag-btn {
  font-size: 12px;
}

.date-filter {
  margin-left: auto;
}

.date-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-input {
  padding: 6px 10px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 13px;
  color: #333;
  transition: border-color 0.2s ease;
}

.date-input:focus {
  outline: none;
  border-color: #667eea;
}

.date-separator {
  color: #999;
  font-size: 13px;
}

.clear-btn {
  margin-top: 12px;
  padding: 8px 16px;
  background: #fff5f5;
  border: 1px solid #feb2b2;
  color: #c53030;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-btn:hover {
  background: #fed7d7;
}

@media (max-width: 768px) {
  .filter-section {
    flex-direction: column;
    gap: 16px;
  }

  .date-filter {
    margin-left: 0;
  }

  .date-inputs {
    flex-wrap: wrap;
  }
}
</style>
