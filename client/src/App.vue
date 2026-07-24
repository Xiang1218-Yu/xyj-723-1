<script setup>
/**
 * 应用根组件
 * 负责编排各子组件、管理碎片数据与筛选状态，并对接后端 API。
 */
import { ref, reactive, onMounted, computed } from 'vue';
import FilterBar from './components/FilterBar.vue';
import MasonryBoard from './components/MasonryBoard.vue';
import FragmentCard from './components/FragmentCard.vue';
import FragmentEditor from './components/FragmentEditor.vue';
import CollisionLab from './components/CollisionLab.vue';
import {
  fetchFragments,
  createFragment,
  updateFragment,
  deleteFragment,
  fetchMeta
} from './services/fragmentApi.js';

// 碎片列表
const fragments = ref([]);
// 颜色 / 标签元数据
const meta = reactive({ colors: [], tags: [] });

// 筛选条件
const filters = ref({ keyword: '', type: '', color: '', tag: '' });
// 时间线排序方向
const timelineOrder = ref('desc');

// 编辑弹窗状态
const editorVisible = ref(false);
const editingFragment = ref(null);

// 灵感碰撞组件引用，用于触发碰撞
const collisionLabRef = ref(null);

/**
 * 根据当前筛选条件加载碎片，并按时间线排序
 */
async function loadFragments() {
  const list = await fetchFragments(filters.value);
  list.sort((a, b) =>
    timelineOrder.value === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt
  );
  fragments.value = list;
}

/**
 * 加载颜色 / 标签元数据
 */
async function loadMeta() {
  const result = await fetchMeta();
  meta.colors = result.colors;
  meta.tags = result.tags;
}

// 计算属性：供灵感碰撞使用的全部碎片（不受筛选影响，取当前列表）
const collidableFragments = computed(() => fragments.value);

onMounted(() => {
  loadFragments();
  loadMeta();
});

/**
 * 打开新建弹窗
 */
function openCreate() {
  editingFragment.value = null;
  editorVisible.value = true;
}

/**
 * 打开编辑弹窗
 */
function openEdit(fragment) {
  editingFragment.value = fragment;
  editorVisible.value = true;
}

/**
 * 处理编辑器提交：根据是否有编辑目标决定创建或更新
 */
async function handleEditorSubmit(fragmentData) {
  if (editingFragment.value) {
    await updateFragment(editingFragment.value.id, fragmentData);
  } else {
    await createFragment(fragmentData);
  }
  editorVisible.value = false;
  await loadFragments();
  await loadMeta();
}

/**
 * 删除碎片
 */
async function handleDelete(fragmentId) {
  await deleteFragment(fragmentId);
  await loadFragments();
  await loadMeta();
}

/**
 * 触发一次灵感碰撞
 */
function triggerCollision() {
  collisionLabRef.value?.collide();
}

/**
 * 保存灵感碰撞合成的新碎片
 */
async function handleCollisionSave(fragmentData) {
  await createFragment(fragmentData);
  await loadFragments();
  await loadMeta();
}
</script>

<template>
  <div class="app-wrapper">
    <!-- 顶部标题与操作 -->
    <header class="app-header">
      <h1 class="app-title">碎片灵感板</h1>
      <div class="header-actions">
        <button class="btn btn-primary" @click="openCreate">+ 记录碎片</button>
        <button class="btn btn-collide" @click="triggerCollision">🎲 灵感碰撞</button>
      </div>
    </header>

    <!-- 筛选栏 -->
    <FilterBar
      v-model:filters="filters"
      v-model:timelineOrder="timelineOrder"
      :meta="meta"
      @change="loadFragments"
    />

    <!-- 灵感碰撞实验室 -->
    <CollisionLab
      ref="collisionLabRef"
      :fragments="collidableFragments"
      @save="handleCollisionSave"
    />

    <!-- 真实瀑布流展示 -->
    <MasonryBoard :items="fragments" :column-width="260" :gap="16">
      <FragmentCard
        v-for="fragment in fragments"
        :key="fragment.id"
        :fragment="fragment"
        @edit="openEdit"
        @delete="handleDelete"
      />
    </MasonryBoard>

    <!-- 空状态 -->
    <p v-if="!fragments.length" class="empty-tip">还没有碎片，点击右上角开始记录吧～</p>

    <!-- 编辑 / 新建弹窗 -->
    <FragmentEditor
      :visible="editorVisible"
      :editing-fragment="editingFragment"
      @submit="handleEditorSubmit"
      @close="editorVisible = false"
    />
  </div>
</template>

<style scoped>
.app-wrapper {
  max-width: 1200px;
  margin: 0 auto;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.app-title {
  font-size: 26px;
  font-weight: 700;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn {
  border: none;
  border-radius: 8px;
  padding: 9px 16px;
  font-size: 14px;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.2s ease;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.btn-primary {
  background: #4f6cff;
  color: #fff;
}

.btn-collide {
  background: #ff8a65;
  color: #fff;
}

.empty-tip {
  color: #999;
  text-align: center;
  padding: 40px 0;
}
</style>
