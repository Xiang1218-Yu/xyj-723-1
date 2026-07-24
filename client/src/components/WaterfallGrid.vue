<template>
  <div class="waterfall-container" ref="containerRef">
    <!-- 瀑布流列容器 -->
    <div class="waterfall-columns" :style="{ gap: `${columnGap}px` }">
      <div
        v-for="(column, colIndex) in columns"
        :key="colIndex"
        class="waterfall-column"
        :style="{ width: `calc((100% - ${columnGap * (columnCount - 1)}px) / ${columnCount})` }"
      >
        <div
          v-for="fragment in column"
          :key="fragment.id"
          class="waterfall-item"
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
 * 使用基于高度平衡的列分配算法
 * 每次添加卡片时选择当前最短的列，保证布局美观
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
    // 容器引用
    const containerRef = ref(null);
    // 当前列数
    const columnCount = ref(4);
    // 列间距
    const columnGap = ref(20);
    // 各列数据数组（二维数组）
    const columns = ref([]);
    // 各列当前高度缓存
    const columnHeights = ref([]);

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
     * 根据当前列数重置 columns 和 columnHeights
     */
    function initializeColumns() {
      columns.value = Array.from({ length: columnCount.value }, () => []);
      columnHeights.value = new Array(columnCount.value).fill(0);
    }

    /**
     * 估算碎片卡片的高度
     * 不同类型卡片基础高度不同，再根据内容长度动态调整
     * @param {Object} fragment - 碎片数据对象
     * @returns {number} 估算的高度（像素）
     */
    function estimateCardHeight(fragment) {
      // 卡片基础高度（padding + header + footer等）
      const baseHeight = 80;
      
      // 根据类型叠加内容高度
      switch (fragment.type) {
        case 'image':
          // 图片卡片：图片高度约240px + 其他
          return baseHeight + 240 + (fragment.content ? 40 : 0);
        
        case 'link':
          // 链接卡片：链接高度 + 描述高度
          let linkHeight = baseHeight + 50;
          if (fragment.content) {
            linkHeight += Math.ceil(fragment.content.length / 25) * 22;
          }
          return linkHeight;
        
        case 'text':
        default:
          // 文字卡片：根据内容长度计算
          const contentLength = fragment.content ? fragment.content.length : 0;
          // 每行约25个字符，行高约22px
          const textLineCount = Math.max(1, Math.ceil(contentLength / 25));
          return baseHeight + textLineCount * 22 + (fragment.title ? 30 : 0);
      }
    }

    /**
     * 瀑布流布局核心算法：高度平衡分配
     * 遍历所有碎片，每次将碎片分配给当前高度最短的列
     * 这保证了各列高度尽可能接近，布局更美观
     */
    function distributeFragments() {
      // 重新初始化空列
      initializeColumns();

      // 遍历每个碎片，执行贪心分配
      props.fragments.forEach(fragment => {
        // 找到当前高度最短的列索引
        const minHeight = Math.min(...columnHeights.value);
        const shortestColumnIndex = columnHeights.value.indexOf(minHeight);

        // 将碎片添加到最短列
        columns.value[shortestColumnIndex].push(fragment);

        // 更新该列的累计高度（使用估算值 + 间距）
        const estimatedHeight = estimateCardHeight(fragment);
        columnHeights.value[shortestColumnIndex] += estimatedHeight + columnGap.value;
      });
    }

    /**
     * 窗口大小变化处理函数
     * 重新计算列数并重新布局
     */
    function handleResize() {
      const previousColumnCount = columnCount.value;
      calculateColumnCount();
      
      // 只有列数发生变化时才重新布局
      if (previousColumnCount !== columnCount.value) {
        nextTick(() => {
          distributeFragments();
        });
      }
    }

    /**
     * 组件挂载时初始化
     */
    onMounted(() => {
      calculateColumnCount();
      distributeFragments();
      window.addEventListener('resize', handleResize);
    });

    /**
     * 组件卸载时清理事件监听
     */
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize);
    });

    /**
     * 监听碎片数据变化，自动重新布局
     * 使用 deep: true 监听数组内部变化
     */
    watch(
      () => props.fragments,
      async () => {
        await nextTick();
        distributeFragments();
      },
      { deep: true, immediate: false }
    );

    return {
      containerRef,
      columns,
      columnCount,
      columnGap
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
}

.waterfall-column {
  display: flex;
  flex-direction: column;
}

.waterfall-item {
  break-inside: avoid;
}
</style>
