<template>
  <div class="waterfall-container" ref="containerRef">
    <!-- 瀑布流列容器 -->
    <div class="waterfall-columns" :style="{ gap: `${columnGap}px` }">
      <div
        v-for="(column, colIndex) in columns"
        :key="colIndex"
        class="waterfall-column"
        :ref="el => setColumnRef(el, colIndex)"
        :style="{ width: `calc((100% - ${columnGap * (columnCount - 1)}px) / ${columnCount})` }"
      >
        <div
          v-for="fragment in column"
          :key="fragment.id"
          class="waterfall-item"
          :data-fragment-id="fragment.id"
          :style="{ marginBottom: `${columnGap}px` }"
        >
          <FragmentCard
            :fragment="fragment"
            @delete="$emit('delete', fragment.id)"
            @edit="$emit('edit', fragment)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import FragmentCard from './FragmentCard.vue';

/**
 * 真实瀑布流布局组件
 * 两阶段渲染策略：
 * 1. 初次渲染时使用估算高度分配列
 * 2. DOM 更新后读取真实元素高度，重新分配
 * 3. 使用 ResizeObserver 监听图片加载导致的高度变化
 */
export default {
  name: 'WaterfallGrid',
  components: {
    FragmentCard
  },
  props: {
    /**
     * 碎片数据数组
     */
    fragments: {
      type: Array,
      default: () => []
    }
  },
  emits: ['delete', 'edit'],
  setup(props) {
    /** 容器引用 */
    const containerRef = ref(null);
    /** 列DOM引用数组 */
    const columnRefs = ref([]);
    /** 当前列数 */
    const columnCount = ref(4);
    /** 列间距（像素） */
    const columnGap = ref(20);
    /** 各列数据数组（二维数组） */
    const columns = ref([]);
    /** 缓存已测量的卡片高度，避免重复测量 */
    const measuredHeights = ref({});
    /** ResizeObserver 实例 */
    let resizeObserver = null;
    /** 标记是否需要重新布局 */
    let needsRelayout = false;

    /**
     * 设置列DOM引用
     * @param {Element} el - DOM元素
     * @param {number} index - 列索引
     */
    function setColumnRef(el, index) {
      if (el) {
        columnRefs.value[index] = el;
      }
    }

    /**
     * 根据窗口宽度计算响应式列数
     * 断点设计：
     * - < 640px: 1列（移动端）
     * - 640-899px: 2列
     * - 900-1199px: 3列
     * - 1200-1599px: 4列
     * - >= 1600px: 5列（大屏）
     */
    function calculateColumnCount() {
      const windowWidth = window.innerWidth;
      if (windowWidth < 640) {
        columnCount.value = 1;
      } else if (windowWidth < 900) {
        columnCount.value = 2;
      } else if (windowWidth < 1200) {
        columnCount.value = 3;
      } else if (windowWidth < 1600) {
        columnCount.value = 4;
      } else {
        columnCount.value = 5;
      }
    }

    /**
     * 初始化空列数组
     */
    function initializeColumns() {
      columns.value = Array.from({ length: columnCount.value }, () => []);
    }

    /**
     * 估算碎片卡片的初始高度（初次渲染前使用）
     * 基于内容类型和长度进行估算
     * @param {Object} fragment - 碎片数据对象
     * @returns {number} 估算的高度（像素）
     */
    function estimateCardHeight(fragment) {
      // 卡片基础高度（padding + header + footer等）
      const baseHeight = 90;
      
      switch (fragment.type) {
        case 'image':
          // 图片卡片：图片区域约240px + 其他
          return baseHeight + 240 + (fragment.content ? 50 : 0);
        
        case 'link':
          // 链接卡片：链接行 + 描述
          let linkHeight = baseHeight + 45;
          if (fragment.content) {
            linkHeight += Math.ceil(fragment.content.length / 22) * 20;
          }
          return linkHeight;
        
        case 'text':
        default:
          // 文字卡片：根据内容长度计算
          const contentLength = fragment.content ? fragment.content.length : 0;
          const textLineCount = Math.max(1, Math.ceil(contentLength / 20));
          return baseHeight + textLineCount * 22 + (fragment.title ? 30 : 0);
      }
    }

    /**
     * 第一阶段：基于估算高度分配卡片到各列（贪心算法）
     * 每次将卡片放到当前最短的列
     */
    function distributeWithEstimatedHeights() {
      initializeColumns();
      
      // 初始化各列高度为0
      const colHeights = new Array(columnCount.value).fill(0);
      
      props.fragments.forEach(fragment => {
        // 找到当前最短的列
        const minHeight = Math.min(...colHeights);
        const shortestColIndex = colHeights.indexOf(minHeight);
        
        // 使用缓存的测量高度或估算高度
        const cachedHeight = measuredHeights.value[fragment.id];
        const cardHeight = cachedHeight !== undefined 
          ? cachedHeight 
          : estimateCardHeight(fragment);
        
        // 添加到最短列
        columns.value[shortestColIndex].push(fragment);
        colHeights[shortestColIndex] += cardHeight + columnGap.value;
      });
    }

    /**
     * 第二阶段：读取DOM真实高度后重新精确分配
     * 在nextTick后调用，确保DOM已渲染
     */
    function relayoutWithRealHeights() {
      if (!containerRef.value) return;

      // 收集所有卡片的真实DOM高度
      const allItems = containerRef.value.querySelectorAll('.waterfall-item');
      const newMeasuredHeights = {};
      
      allItems.forEach(item => {
        const fragmentId = item.dataset.fragmentId;
        if (fragmentId) {
          // offsetHeight 包含元素的实际高度
          newMeasuredHeights[fragmentId] = item.offsetHeight;
        }
      });

      // 检查高度是否有变化（图片加载可能导致高度变化）
      let hasChanges = false;
      Object.keys(newMeasuredHeights).forEach(id => {
        if (measuredHeights.value[id] !== newMeasuredHeights[id]) {
          hasChanges = true;
        }
      });

      // 如果有变化，更新缓存并重新分配
      if (hasChanges) {
        measuredHeights.value = { ...measuredHeights.value, ...newMeasuredHeights };
        redistributeWithMeasuredHeights();
      }
    }

    /**
     * 使用已测量的真实高度重新分配卡片到各列
     */
    function redistributeWithMeasuredHeights() {
      // 保存当前列分配结果用于比较
      const oldColumns = columns.value.map(col => col.map(f => f.id));
      
      // 重新初始化列
      initializeColumns();
      const colHeights = new Array(columnCount.value).fill(0);
      
      // 按照碎片在fragments数组中的原始顺序遍历
      props.fragments.forEach(fragment => {
        const minHeight = Math.min(...colHeights);
        const shortestColIndex = colHeights.indexOf(minHeight);
        
        // 使用缓存的真实高度
        const realHeight = measuredHeights.value[fragment.id] || estimateCardHeight(fragment);
        
        columns.value[shortestColIndex].push(fragment);
        colHeights[shortestColIndex] += realHeight + columnGap.value;
      });

      // 检查分配结果是否改变，如果没变就不需要触发DOM更新
      const newColumns = columns.value.map(col => col.map(f => f.id));
      const changed = JSON.stringify(oldColumns) !== JSON.stringify(newColumns);
      
      if (changed) {
        // 触发Vue响应式更新
        columns.value = [...columns.value];
      }
    }

    /**
     * 设置ResizeObserver监听卡片高度变化
     * 主要用于图片加载完成后的高度变化检测
     */
    function setupResizeObserver() {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      
      resizeObserver = new ResizeObserver(entries => {
        // 防抖处理，避免频繁重排
        if (!needsRelayout) {
          needsRelayout = true;
          requestAnimationFrame(() => {
            relayoutWithRealHeights();
            needsRelayout = false;
          });
        }
      });

      // 观察容器内所有卡片元素
      if (containerRef.value) {
        const items = containerRef.value.querySelectorAll('.waterfall-item');
        items.forEach(item => {
          resizeObserver.observe(item);
        });
      }
    }

    /**
     * 完整的布局流程
     * 1. 先基于估算高度渲染
     * 2. DOM更新后读取真实高度重排
     * 3. 设置监听器
     */
    async function performLayout() {
      // 第一阶段：估算分配
      distributeWithEstimatedHeights();
      
      // 等待DOM更新
      await nextTick();
      
      // 第二阶段：真实高度重排
      relayoutWithRealHeights();
      
      // 等待重排后的DOM更新
      await nextTick();
      
      // 设置ResizeObserver
      setupResizeObserver();
    }

    /**
     * 窗口大小变化处理函数
     */
    function handleResize() {
      const previousColCount = columnCount.value;
      calculateColumnCount();
      
      if (previousColCount !== columnCount.value) {
        // 列数改变时重新布局
        measuredHeights.value = {}; // 清除缓存，列宽变化会影响高度
        performLayout();
      }
    }

    /**
     * 组件挂载时初始化
     */
    onMounted(() => {
      calculateColumnCount();
      performLayout();
      window.addEventListener('resize', handleResize);
    });

    /**
     * 组件卸载时清理
     */
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    });

    /**
     * 监听碎片数据变化
     * 数据变化时先清除相关高度缓存，再重新布局
     */
    watch(
      () => props.fragments,
      async (newFragments, oldFragments) => {
        // 清除已删除碎片的高度缓存
        const newIds = new Set(newFragments.map(f => f.id));
        Object.keys(measuredHeights.value).forEach(id => {
          if (!newIds.has(id)) {
            delete measuredHeights.value[id];
          }
        });
        
        await performLayout();
      },
      { deep: true }
    );

    return {
      containerRef,
      columns,
      columnCount,
      columnGap,
      setColumnRef
    };
  }
};
</script>

<style scoped>
.waterfall-container {
  width: 100%;
}

.waterfall-columns {
  display: flex;
  width: 100%;
  align-items: flex-start;
}

.waterfall-column {
  display: flex;
  flex-direction: column;
}

.waterfall-item {
  break-inside: avoid;
}
</style>
