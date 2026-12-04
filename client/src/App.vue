<template>
  <div class="app-container">
    <!-- 头部导航区 -->
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">✨ 碎片集</h1>
        <p class="app-subtitle">收集每一个灵感瞬间，让创意在碰撞中生长</p>
      </div>
      <div class="header-actions">
        <button class="history-btn" @click="showCombinationsModal = true">
          📚 历史记录
        </button>
        <button class="inspire-btn" @click="triggerInspiration">
          🎲 灵感碰撞
        </button>
        <button class="add-btn" @click="showAddModal = true">
          + 添加碎片
        </button>
      </div>
    </header>

    <!-- 视图切换标签栏 -->
    <div class="view-tabs">
      <button
        class="tab-btn"
        :class="{ active: currentView === 'waterfall' }"
        @click="currentView = 'waterfall'"
      >
        🌊 瀑布流
      </button>
      <button
        class="tab-btn"
        :class="{ active: currentView === 'timeline' }"
        @click="currentView = 'timeline'"
      >
        📅 时间线
      </button>
    </div>

    <!-- 筛选栏（仅瀑布流视图显示） -->
    <FilterBar
      v-if="currentView === 'waterfall'"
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

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 瀑布流视图 -->
      <WaterfallGrid
        v-if="currentView === 'waterfall'"
        :fragments="filteredFragments"
        @delete="handleDelete"
        @edit="handleEdit"
      />
      
      <!-- 时间线视图 -->
      <TimelineView
        v-else
        :refreshKey="timelineRefreshKey"
        @delete="handleDelete"
        @edit="handleEdit"
      />

      <!-- 空状态提示 -->
      <div
        v-if="currentView === 'waterfall' && filteredFragments.length === 0"
        class="empty-state"
      >
        <div class="empty-icon">📝</div>
        <p v-if="hasActiveFilters">没有符合筛选条件的碎片</p>
        <p v-else>还没有碎片，点击右上角添加你的第一个灵感吧！</p>
        <button v-if="hasActiveFilters" class="clear-filter-btn" @click="clearFilters">
          清除筛选条件
        </button>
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
      :prompt="inspirationPrompt"
      @close="showInspireModal = false"
      @refresh="triggerInspiration"
    />

    <!-- 组合历史弹窗 -->
    <CombinationsModal
      v-if="showCombinationsModal"
      @close="showCombinationsModal = false"
    />
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import {
  getFragments,
  getTags,
  getColors,
  deleteFragment,
  getInspiration
} from './api/fragmentApi';
import WaterfallGrid from './components/WaterfallGrid.vue';
import TimelineView from './components/TimelineView.vue';
import FilterBar from './components/FilterBar.vue';
import FragmentModal from './components/FragmentModal.vue';
import InspirationModal from './components/InspirationModal.vue';
import CombinationsModal from './components/CombinationsModal.vue';

/**
 * 应用根组件
 * 负责全局状态管理、数据加载、视图切换和事件分发
 */
export default {
  name: 'App',
  components: {
    WaterfallGrid,
    TimelineView,
    FilterBar,
    FragmentModal,
    InspirationModal,
    CombinationsModal
  },
  setup() {
    // ==================== 数据状态 ====================
    /** 所有碎片数据 */
    const fragments = ref([]);
    /** 所有已使用的标签 */
    const allTags = ref([]);
    /** 所有已使用的颜色 */
    const allColors = ref([]);

    // ==================== 视图状态 ====================
    /** 当前视图模式：waterfall（瀑布流）/ timeline（时间线） */
    const currentView = ref('waterfall');
    /** 时间线刷新触发器，数据变化时递增以触发子组件刷新 */
    const timelineRefreshKey = ref(0);

    // ==================== 筛选状态 ====================
    /** 颜色筛选条件 */
    const filterColor = ref('');
    /** 标签筛选条件 */
    const filterTag = ref('');
    /** 类型筛选条件 */
    const filterType = ref('');
    /** 开始日期筛选 */
    const filterStartDate = ref('');
    /** 结束日期筛选 */
    const filterEndDate = ref('');

    // ==================== 弹窗状态 ====================
    /** 是否显示添加/编辑弹窗 */
    const showAddModal = ref(false);
    /** 是否显示灵感碰撞弹窗 */
    const showInspireModal = ref(false);
    /** 是否显示组合历史弹窗 */
    const showCombinationsModal = ref(false);
    /** 当前正在编辑的碎片（null 表示新增模式） */
    const editingFragment = ref(null);
    /** 灵感碰撞随机抽取的碎片 */
    const inspiredFragments = ref([]);
    /** 灵感提示词 */
    const inspirationPrompt = ref('');

    // ==================== 计算属性 ====================
    /**
     * 根据筛选条件过滤后的碎片列表
     * 支持颜色、标签、类型、时间范围、关键词多维度筛选
     */
    const filteredFragments = computed(() => {
      let result = [...fragments.value];

      // 按颜色精确匹配
      if (filterColor.value) {
        result = result.filter(f => f.color === filterColor.value);
      }

      // 按标签模糊匹配
      if (filterTag.value) {
        result = result.filter(f =>
          f.tags && f.tags.some(t => t.includes(filterTag.value))
        );
      }

      // 按类型精确匹配
      if (filterType.value) {
        result = result.filter(f => f.type === filterType.value);
      }

      // 按开始日期筛选
      if (filterStartDate.value) {
        const start = new Date(filterStartDate.value);
        start.setHours(0, 0, 0, 0);
        result = result.filter(f => new Date(f.createdAt) >= start);
      }

      // 按结束日期筛选
      if (filterEndDate.value) {
        const end = new Date(filterEndDate.value);
        end.setHours(23, 59, 59, 999);
        result = result.filter(f => new Date(f.createdAt) <= end);
      }

      return result;
    });

    /**
     * 是否有激活的筛选条件
     */
    const hasActiveFilters = computed(() => {
      return !!(
        filterColor.value ||
        filterTag.value ||
        filterType.value ||
        filterStartDate.value ||
        filterEndDate.value
      );
    });

    // ==================== 数据加载方法 ====================
    /**
     * 从后端加载所有碎片数据
     */
    async function loadFragments() {
      try {
        const response = await getFragments();
        if (response.success) {
          fragments.value = response.data;
        }
      } catch (error) {
        console.error('加载碎片数据失败:', error);
      }
    }

    /**
     * 加载所有已使用的标签列表
     */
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

    /**
     * 加载所有已使用的颜色列表
     */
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

    /**
     * 刷新所有数据（碎片、标签、颜色）
     */
    async function refreshAllData() {
      await Promise.all([loadFragments(), loadTags(), loadColors()]);
      // 同时刷新时间线视图
      timelineRefreshKey.value++;
    }

    // ==================== 筛选操作 ====================
    /**
     * 清除所有筛选条件
     */
    function clearFilters() {
      filterColor.value = '';
      filterTag.value = '';
      filterType.value = '';
      filterStartDate.value = '';
      filterEndDate.value = '';
    }

    // ==================== 碎片 CRUD 操作 ====================
    /**
     * 删除指定碎片
     * @param {string} id - 要删除的碎片 ID
     */
    async function handleDelete(id) {
      if (confirm('确定要删除这个碎片吗？此操作不可撤销。')) {
        try {
          await deleteFragment(id);
          await refreshAllData();
        } catch (error) {
          console.error('删除碎片失败:', error);
          alert('删除失败，请稍后重试');
        }
      }
    }

    /**
     * 进入编辑模式
     * @param {Object} fragment - 要编辑的碎片对象
     */
    function handleEdit(fragment) {
      editingFragment.value = { ...fragment };
      showAddModal.value = true;
    }

    /**
     * 保存碎片后刷新数据并关闭弹窗
     */
    async function handleSave() {
      closeModal();
      await refreshAllData();
    }

    /**
     * 关闭添加/编辑弹窗
     */
    function closeModal() {
      showAddModal.value = false;
      editingFragment.value = null;
    }

    // ==================== 灵感碰撞功能 ====================
    /**
     * 触发灵感碰撞：随机抽取碎片并打开弹窗
     */
    async function triggerInspiration() {
      try {
        const response = await getInspiration(4);
        if (response.success && response.data.length > 0) {
          inspiredFragments.value = response.data;
          inspirationPrompt.value = response.prompt || '';
          showInspireModal.value = true;
        } else {
          alert('碎片数量太少了，请先添加一些碎片再使用灵感碰撞功能！');
        }
      } catch (error) {
        console.error('获取灵感失败:', error);
        alert('获取灵感失败，请稍后重试');
      }
    }

    // ==================== 生命周期 ====================
    /**
     * 组件挂载时初始化数据
     */
    onMounted(() => {
      refreshAllData();
    });

    return {
      // 数据
      fragments,
      allTags,
      allColors,
      // 视图
      currentView,
      timelineRefreshKey,
      // 筛选
      filterColor,
      filterTag,
      filterType,
      filterStartDate,
      filterEndDate,
      filteredFragments,
      hasActiveFilters,
      // 弹窗
      showAddModal,
      showInspireModal,
      showCombinationsModal,
      editingFragment,
      inspiredFragments,
      inspirationPrompt,
      // 方法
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
  max-width: 1800px;
  margin: 0 auto;
}

/* 头部样式 */
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 24px 32px;
  margin-bottom: 20px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.header-content {
  flex: 1;
}

.app-title {
  font-size: 36px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 6px;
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
.inspire-btn,
.history-btn {
  padding: 14px 24px;
  border: none;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.add-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.add-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(102, 126, 234, 0.4);
}

.inspire-btn {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.inspire-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(245, 87, 108, 0.4);
}

.history-btn {
  background: rgba(255, 255, 255, 0.9);
  color: #667eea;
  border: 2px solid #667eea;
}

.history-btn:hover {
  background: #667eea;
  color: white;
  transform: translateY(-3px);
  box-shadow: 0 10px 25px rgba(102, 126, 234, 0.3);
}

/* 视图切换标签 */
.view-tabs {
  display: flex;
  gap: 8px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 8px;
  margin-bottom: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  width: fit-content;
}

.tab-btn {
  padding: 10px 24px;
  border: none;
  background: transparent;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tab-btn:hover {
  color: #333;
  background: #f5f5f5;
}

.tab-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* 主内容区 */
.main-content {
  min-height: 400px;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80px 20px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 20px;
  margin-top: 20px;
}

.empty-icon {
  font-size: 72px;
  margin-bottom: 20px;
}

.empty-state p {
  color: #666;
  font-size: 16px;
  margin-bottom: 16px;
}

.clear-filter-btn {
  padding: 10px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-filter-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 15px rgba(102, 126, 234, 0.3);
}

/* 响应式适配 */
@media (max-width: 768px) {
  .app-container {
    padding: 12px;
  }

  .app-header {
    flex-direction: column;
    gap: 16px;
    text-align: center;
    padding: 20px;
  }

  .app-title {
    font-size: 28px;
  }

  .header-actions {
    width: 100%;
  }

  .add-btn,
  .inspire-btn {
    flex: 1;
    padding: 12px 16px;
    font-size: 14px;
  }

  .view-tabs {
    width: 100%;
    justify-content: center;
  }

  .tab-btn {
    flex: 1;
  }
}
</style>
