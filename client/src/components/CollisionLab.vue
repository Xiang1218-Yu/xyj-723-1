<script setup>
/**
 * 灵感碰撞组件（深度组合）
 * 不再只是随机展示两张卡片，而是：
 *   1. 随机抽取 2~3 张碎片；
 *   2. 将它们的文字内容按连接词拼接，合成一条全新的灵感文案；
 *   3. 汇总参与碎片的标签，供一键沿用；
 *   4. 支持“再碰一次”重新组合，以及“保存为新碎片”将合成结果落库。
 */
import { ref } from 'vue';

const props = defineProps({
  // 全部可参与碰撞的碎片
  fragments: {
    type: Array,
    required: true
  }
});

// 向父组件抛出“保存合成碎片”事件
const emit = defineEmits(['save']);

// 参与本轮碰撞的源碎片
const sourceFragments = ref([]);
// 合成后的新灵感文本
const mergedContent = ref('');
// 合成后建议的标签集合
const mergedTags = ref([]);

// 用于拼接的连接词，随机挑选让组合更有“化学反应”
const connectors = ['遇见', '碰撞出', '融合', '× 交叉出', '结合', '碰撞 →'];

/**
 * 从数组中随机抽取指定数量的不重复元素
 */
function pickRandom(list, count) {
  const shuffled = list.slice().sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * 提取碎片的可读文本（图片碎片用占位描述）
 */
function extractText(fragment) {
  if (fragment.type === 'image') {
    return '一张图片';
  }
  return fragment.content || '（空白灵感）';
}

/**
 * 执行一次灵感碰撞
 */
function collide() {
  const available = props.fragments;
  if (available.length < 2) {
    sourceFragments.value = available.slice();
    mergedContent.value = available.length
      ? extractText(available[0])
      : '';
    mergedTags.value = available[0]?.tags?.slice() || [];
    return;
  }

  // 随机决定抽取 2 或 3 张（数量足够时才取 3）
  const pickCount = available.length >= 3 && Math.random() > 0.5 ? 3 : 2;
  const picked = pickRandom(available, pickCount);
  sourceFragments.value = picked;

  // 用随机连接词把各碎片文本拼接成一句新灵感
  const connector = connectors[Math.floor(Math.random() * connectors.length)];
  mergedContent.value = picked.map(extractText).join(` ${connector} `);

  // 汇总去重所有源碎片的标签
  const tagSet = new Set();
  picked.forEach((fragment) => {
    (fragment.tags || []).forEach((tag) => tagSet.add(tag));
  });
  // 追加一个“灵感碰撞”标签，标记该碎片来源
  tagSet.add('灵感碰撞');
  mergedTags.value = Array.from(tagSet);
}

/**
 * 将合成结果保存为一条新的文字碎片
 */
function saveMerged() {
  if (!mergedContent.value) return;
  emit('save', {
    type: 'text',
    content: mergedContent.value,
    imageUrl: '',
    color: '#ba68c8',            // 用紫色统一标记碰撞生成的碎片
    tags: mergedTags.value
  });
}

// 组件暴露 collide，父组件点击按钮时触发
defineExpose({ collide });
</script>

<template>
  <section v-if="sourceFragments.length" class="collision-zone">
    <div class="collision-header">
      <h3 class="collision-title">✨ 灵感碰撞实验室</h3>
      <button class="btn-close" @click="sourceFragments = []">收起</button>
    </div>

    <!-- 源碎片一览 -->
    <div class="source-cards">
      <div
        v-for="fragment in sourceFragments"
        :key="fragment.id"
        class="source-card"
        :style="{ borderColor: fragment.color }"
      >
        {{ extractText(fragment) }}
      </div>
    </div>

    <!-- 合成的新灵感（可编辑） -->
    <div class="merged-box">
      <label class="merged-label">碰撞合成的新灵感：</label>
      <textarea class="merged-textarea" v-model="mergedContent"></textarea>
      <div class="merged-tags">
        <span v-for="tagValue in mergedTags" :key="tagValue" class="merged-tag"># {{ tagValue }}</span>
      </div>
    </div>

    <div class="collision-actions">
      <button class="btn btn-again" @click="collide">🎲 再碰一次</button>
      <button class="btn btn-save" @click="saveMerged">💾 保存为新碎片</button>
    </div>
  </section>
</template>

<style scoped>
.collision-zone {
  background: linear-gradient(135deg, #fff7e6, #ffe8d6);
  border-radius: 12px;
  padding: 18px;
  margin-bottom: 20px;
}

.collision-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.collision-title {
  color: #d2691e;
}

.btn-close {
  background: transparent;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 13px;
}

.source-cards {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.source-card {
  flex: 1;
  min-width: 140px;
  background: #fff;
  border-left: 4px solid #ffd54f;
  border-radius: 8px;
  padding: 12px;
  font-size: 13px;
  color: #555;
}

.merged-box {
  background: #fff;
  border-radius: 8px;
  padding: 14px;
}

.merged-label {
  display: block;
  font-size: 13px;
  color: #d2691e;
  margin-bottom: 8px;
  font-weight: 600;
}

.merged-textarea {
  width: 100%;
  min-height: 60px;
  border: 1px dashed #ffb74d;
  border-radius: 8px;
  padding: 10px;
  font-size: 14px;
  resize: vertical;
  box-sizing: border-box;
  outline: none;
}

.merged-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.merged-tag {
  font-size: 12px;
  color: #ba68c8;
  background: #f3e5f5;
  padding: 2px 8px;
  border-radius: 10px;
}

.collision-actions {
  display: flex;
  gap: 12px;
  margin-top: 14px;
}

.btn {
  border: none;
  border-radius: 8px;
  padding: 9px 16px;
  font-size: 14px;
  cursor: pointer;
}

.btn-again {
  background: #ff8a65;
  color: #fff;
}

.btn-save {
  background: #ba68c8;
  color: #fff;
}
</style>
