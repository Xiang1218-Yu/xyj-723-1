<template>
  <div class="app-container">
    <!-- 头部导航 -->
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">✨ 碎片集</h1>
        <p class="app-subtitle">收集每一个灵感瞬间</p>
      </div>
      <div class="header-actions">
        <button class="inspire-btn" @click="triggerInspiration">
          🎲 灵感碰撞
        </button>
        <button class="add-btn" @click="showAddModal = true">
          + 添加碎片
        </button>
      </div>
    </header>

    <!-- 筛选栏 -->
    <FilterBar
      :tags="allTags"
      :colors="allColors"
      :selectedColor="filterColor"
      :selectedTag="filterTag"
      :selectedType="filterType"
      :startDate="filterStartDate"
      :endDate="filterEndDate"
      @update:color="filterColor = $event"
      @update:tag="filterTag = $event"
      @update:type="filterType = $event"
      @update:startDate="filterStartDate = $event"
      @update:endDate="filterEndDate = $event"
      @clear="clearFilters"
    />

    <!-- 瀑布流展示区 -->
    <main class="main-content">
      <WaterfallGrid :fragments="filteredFragments" @delete="handleDelete" @edit="handleEdit" />
      <div v-if="filteredFragments.length === 0" class="empty-state">
        <div class="empty-icon">📝</div>
        <p>还没有碎片，点击右上角添加你的第一个灵感吧！</p>
      </div>
    </main>

    <!-- 添加/编辑碎片弹窗 -->
    <FragmentModal
      v-if="showAddModal"
      :fragment="editingFragment"
      @close="closeModal"
      @save="handleSave"
    />

    <!-- 灵感碰撞弹窗 -->
    <InspirationModal
      v-if="showInspireModal"
      :fragments="inspiredFragments"
      @close="showInspireModal = false"
      @refresh="triggerInspiration"
    />
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { getFragments, getTags, getColors, deleteFragment, getInspiration } from './api/fragmentApi';
import WaterfallGrid from './components/WaterfallGrid.vue';
import FilterBar from './components/FilterBar.vue';
import FragmentModal from './components/FragmentModal.vue';
import InspirationModal from './components/InspirationModal.vue';

export default {
  name: 'App',
  components: {
    WaterfallGrid,
    FilterBar,
    FragmentModal,
    InspirationModal
  },
  setup() {
    // 数据状态
    const fragments = ref([]);
    const allTags = ref([]);
    const allColors = ref([]);

    // 筛选状态
    const filterColor = ref('');
    const filterTag = ref('');
    const filterType = ref('');
    const filterStartDate = ref('');
    const filterEndDate = ref('');

    // 弹窗状态
    const showAddModal = ref(false);
    const showInspireModal = ref(false);
    const editingFragment = ref(null);
    const inspiredFragments = ref([]);

    // 计算筛选后的碎片列表
    const filteredFragments = computed(() => {
      let result = [...fragments.value];

      if (filterColor.value) {
        result = result.filter(f => f.color === filterColor.value);
      }
      if (filterTag.value) {
        result = result.filter(f => f.tags && f.tags.includes(filterTag.value));
      }
      if (filterType.value) {
        result = result.filter(f => f.type === filterType.value);
      }
      if (filterStartDate.value) {
        result = result.filter(f => new Date(f.createdAt) >= new Date(filterStartDate.value));
      }
      if (filterEndDate.value) {
        const endDate = new Date(filterEndDate.value);
        endDate.setHours(23, 59, 59, 999);
        result = result.filter(f => new Date(f.createdAt) <= endDate);
      }

      return result;
    });

    // 加载碎片数据
    async function loadFragments() {
      try {
        const response = await getFragments();
        if (response.success) {
          fragments.value = response.data;
        }
      } catch (error) {
        console.error('加载碎片失败:', error);
      }
    }

    // 加载标签
    async function loadTags() {
      try {
        const response = await getTags();
        if (response.success) {
          allTags.value = response.data;
        }
      } catch (error) {
        console.error('加载标签失败:', error);
      }
    }

    // 加载颜色
    async function loadColors() {
      try {
        const response = await getColors();
        if (response.success) {
          allColors.value = response.data;
        }
      } catch (error) {
        console.error('加载颜色失败:', error);
      }
    }

    // 清除筛选条件
    function clearFilters() {
      filterColor.value = '';
      filterTag.value = '';
      filterType.value = '';
      filterStartDate.value = '';
      filterEndDate.value = '';
    }

    // 删除碎片
    async function handleDelete(id) {
      if (confirm('确定要删除这个碎片吗？')) {
        try {
          await deleteFragment(id);
          await loadFragments();
          await loadTags();
          await loadColors();
        } catch (error) {
          console.error('删除失败:', error);
        }
      }
    }

    // 编辑碎片
    function handleEdit(fragment) {
      editingFragment.value = { ...fragment };
      showAddModal.value = true;
    }

    // 保存碎片后刷新
    async function handleSave() {
      closeModal();
      await loadFragments();
      await loadTags();
      await loadColors();
    }

    // 关闭弹窗
    function closeModal() {
      showAddModal.value = false;
      editingFragment.value = null;
    }

    // 触发灵感碰撞
    async function triggerInspiration() {
      try {
        const response = await getInspiration(3);
        if (response.success) {
          inspiredFragments.value = response.data;
          showInspireModal.value = true;
        }
      } catch (error) {
        console.error('获取灵感失败:', error);
        alert('碎片太少了，先添加一些吧！');
      }
    }

    // 组件挂载时加载数据
    onMounted(() => {
      loadFragments();
      loadTags();
      loadColors();
    });

    return {
      fragments,
      allTags,
      allColors,
      filterColor,
      filterTag,
      filterType,
      filterStartDate,
      filterEndDate,
      filteredFragments,
      showAddModal,
      showInspireModal,
      editingFragment,
      inspiredFragments,
      clearFilters,
      handleDelete,
      handleEdit,
      handleSave,
      closeModal,
      triggerInspiration
    };
  }
};
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  padding: 20px;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 20px 30px;
  margin-bottom: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.header-content {
  flex: 1;
}

.app-title {
  font-size: 32px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 5px;
}

.app-subtitle {
  color: #666;
  font-size: 14px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.add-btn,
.inspire-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.add-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.add-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

.inspire-btn {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.inspire-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(245, 87, 108, 0.4);
}

.main-content {
  min-height: 400px;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 20px;
  margin-top: 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
}
</style>
