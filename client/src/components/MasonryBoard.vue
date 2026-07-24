<script setup>
/**
 * 真实瀑布流布局组件
 * 不使用 CSS column-count（其为纵向切分、顺序错乱），而是采用
 * “最短列优先”算法：将每张卡片依次放入当前高度最小的列中，
 * 通过绝对定位精确摆放，实现真正的横向填充与紧凑排布。
 */
import { ref, onMounted, onBeforeUnmount, nextTick, watch, useSlots } from 'vue';

const props = defineProps({
  // 参与布局的数据项列表（用于触发重排）
  items: {
    type: Array,
    required: true
  },
  // 列宽（像素）
  columnWidth: {
    type: Number,
    default: 260
  },
  // 卡片之间的间距（像素）
  gap: {
    type: Number,
    default: 16
  }
});

// 容器与内部卡片包裹元素引用
const containerRef = ref(null);
// 容器总高度（由布局算法计算得出）
const containerHeight = ref(0);

const slots = useSlots();

/**
 * 核心布局算法：最短列优先
 * 1. 根据容器宽度和列宽计算列数
 * 2. 维护每列当前累计高度
 * 3. 遍历卡片，逐个放入最短的列并更新该列高度
 */
function relayout() {
  const containerElement = containerRef.value;
  if (!containerElement) return;

  const cardElements = Array.from(containerElement.children);
  if (cardElements.length === 0) {
    containerHeight.value = 0;
    return;
  }

  const containerFullWidth = containerElement.clientWidth;
  // 至少一列，避免窄屏下计算出 0 列
  const columnCount = Math.max(
    1,
    Math.floor((containerFullWidth + props.gap) / (props.columnWidth + props.gap))
  );

  // 计算实际列宽，让卡片均匀铺满容器宽度
  const actualColumnWidth =
    (containerFullWidth - props.gap * (columnCount - 1)) / columnCount;

  // 记录每一列当前累计高度，初始均为 0
  const columnHeights = new Array(columnCount).fill(0);

  cardElements.forEach((cardElement) => {
    // 找到当前高度最小的列
    const shortestColumnIndex = columnHeights.indexOf(Math.min(...columnHeights));

    // 计算该卡片的 left / top 定位
    const leftPosition = shortestColumnIndex * (actualColumnWidth + props.gap);
    const topPosition = columnHeights[shortestColumnIndex];

    // 应用绝对定位样式
    cardElement.style.position = 'absolute';
    cardElement.style.width = `${actualColumnWidth}px`;
    cardElement.style.transform = `translate(${leftPosition}px, ${topPosition}px)`;

    // 累加该列高度（卡片自身高度 + 间距）
    columnHeights[shortestColumnIndex] += cardElement.offsetHeight + props.gap;
  });

  // 容器高度取最高列，减去多余的一个间距
  containerHeight.value = Math.max(...columnHeights) - props.gap;
}

// 使用 ResizeObserver 监听容器尺寸变化，自动重排
let resizeObserver = null;

onMounted(() => {
  relayout();
  resizeObserver = new ResizeObserver(() => relayout());
  resizeObserver.observe(containerRef.value);
});

onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});

// 数据变化时，等待 DOM 更新后重排
watch(
  () => props.items,
  async () => {
    await nextTick();
    // 图片加载会改变高度，因此在 relayout 后再对图片绑定 load 事件
    relayout();
    bindImageReflow();
  },
  { deep: true }
);

/**
 * 图片异步加载完成后高度会变化，需重新触发布局
 */
function bindImageReflow() {
  const containerElement = containerRef.value;
  if (!containerElement) return;
  const imageElements = containerElement.querySelectorAll('img');
  imageElements.forEach((imageElement) => {
    if (!imageElement.complete) {
      imageElement.addEventListener('load', relayout, { once: true });
    }
  });
}

onMounted(bindImageReflow);

// 暴露 relayout 供父组件在必要时手动触发
defineExpose({ relayout });
</script>

<template>
  <div class="masonry-container" ref="containerRef" :style="{ height: containerHeight + 'px' }">
    <slot />
  </div>
</template>

<style scoped>
.masonry-container {
  position: relative;
  width: 100%;
  transition: height 0.2s ease;
}

/* 卡片过渡动画，使重排更平滑 */
.masonry-container > :deep(*) {
  transition: transform 0.25s ease;
}
</style>
