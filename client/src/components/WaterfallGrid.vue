<template>
  <div class="waterfall-container">
    <div class="waterfall-grid" ref="gridRef">
      <div
        v-for="fragment in fragments"
        :key="fragment.id"
        class="waterfall-column"
      >
        <FragmentCard
          :fragment="fragment"
          @delete="$emit('delete', fragment.id)"
          @edit="$emit('edit', fragment)"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import FragmentCard from './FragmentCard.vue';

export default {
  name: 'WaterfallGrid',
  components: {
    FragmentCard
  },
  props: {
    fragments: {
      type: Array,
      default: () => []
    }
  },
  emits: ['delete', 'edit'],
  setup(props) {
    const gridRef = ref(null);
    const columnCount = ref(4);

    // 计算列数（响应式）
    function calculateColumns() {
      const width = window.innerWidth;
      if (width < 640) {
        columnCount.value = 1;
      } else if (width < 900) {
        columnCount.value = 2;
      } else if (width < 1200) {
        columnCount.value = 3;
      } else if (width < 1600) {
        columnCount.value = 4;
      } else {
        columnCount.value = 5;
      }
    }

    // 分配碎片到各列（平衡高度）
    function distributeFragments() {
      if (!gridRef.value) return;

      const columns = Array.from({ length: columnCount.value }, () => []);
      const columnHeights = new Array(columnCount.value).fill(0);

      props.fragments.forEach((fragment) => {
        // 找到最短的列
        const minHeightIndex = columnHeights.indexOf(Math.min(...columnHeights));
        columns[minHeightIndex].push(fragment);
        // 估算高度（不同类型卡片高度不同）
        let estimatedHeight = 150;
        if (fragment.type === 'image') {
          estimatedHeight = 280;
        } else if (fragment.type === 'link') {
          estimatedHeight = 180;
        } else {
          estimatedHeight = Math.max(100, Math.min(300, (fragment.content?.length || 50) * 0.8 + 80));
        }
        columnHeights[minHeightIndex] += estimatedHeight + 20;
      });

      // 重新渲染列
      const columnElements = gridRef.value.querySelectorAll('.waterfall-column');
      const flatFragments = columns.flat();

      // 使用简单的CSS多列布局，Vue自动处理
    }

    onMounted(() => {
      calculateColumns();
      window.addEventListener('resize', calculateColumns);
    });

    onUnmounted(() => {
      window.removeEventListener('resize', calculateColumns);
    });

    watch(() => props.fragments, async () => {
      await nextTick();
      distributeFragments();
    }, { deep: true });

    watch(columnCount, async () => {
      await nextTick();
      distributeFragments();
    });

    return {
      gridRef,
      columnCount
    };
  }
};
</script>

<style scoped>
.waterfall-container {
  width: 100%;
}

.waterfall-grid {
  column-gap: 20px;
  column-count: 4;
}

@media (max-width: 1599px) {
  .waterfall-grid {
    column-count: 4;
  }
}

@media (max-width: 1199px) {
  .waterfall-grid {
    column-count: 3;
  }
}

@media (max-width: 899px) {
  .waterfall-grid {
    column-count: 2;
  }
}

@media (max-width: 639px) {
  .waterfall-grid {
    column-count: 1;
  }
}

.waterfall-column {
  break-inside: avoid;
  margin-bottom: 20px;
}
</style>
