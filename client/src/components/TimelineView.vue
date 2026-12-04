<template>
  <div class="timeline-container">
    <!-- 视图模式切换 -->
    <div class="timeline-toolbar">
      <div class="view-mode-switch">
        <button
          class="mode-btn"
          :class="{ active: viewMode === 'day' }"
          @click="changeViewMode('day')"
        >
          📅 按日
        </button>
        <button
          class="mode-btn"
          :class="{ active: viewMode === 'week' }"
          @click="changeViewMode('week')"
        >
          📆 按周
        </button>
        <button
          class="mode-btn"
          :class="{ active: viewMode === 'month' }"
          @click="changeViewMode('month')"
        >
          🗓️ 按月
        </button>
      </div>
      <div class="timeline-stats">
        共 <strong>{{ totalCount }}</strong> 个碎片 · <strong>{{ timelineData.length }}</strong> 个时间分组
      </div>
    </div>

    <!-- 时间线主体 -->
    <div class="timeline-content" v-if="timelineData.length > 0">
      <div
        v-for="group in timelineData"
        :key="group.dateKey"
        class="timeline-group"
      >
        <!-- 时间节点 -->
        <div class="timeline-node">
          <div class="node-dot"></div>
          <div class="node-line"></div>
        </div>

        <!-- 时间分组内容 -->
        <div class="timeline-group-content">
          <!-- 日期标题 -->
          <div class="date-header">
            <h3 class="date-title">{{ formatDateKey(group.dateKey) }}</h3>
            <span class="fragment-count-badge">{{ group.fragmentCount }} 个碎片</span>
          </div>

          <!-- 该日期下的碎片卡片网格 -->
          <div class="fragments-grid">
            <div
              v-for="fragment in group.fragments"
              :key="fragment.id"
              class="timeline-card-wrapper"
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
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-timeline">
      <div class="empty-icon">📭</div>
      <p>暂无碎片记录</p>
      <p class="empty-hint">添加一些碎片后，时间线将自动记录你的灵感轨迹</p>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue';
import FragmentCard from './FragmentCard.vue';
import { getTimeline } from '../api/fragmentApi';

/**
 * 时间线视图组件
 * 按时间维度（日/周/月）分组展示碎片
 * 提供清晰的时间轨迹视图，帮助回顾灵感历程
 */
export default {
  name: 'TimelineView',
  components: {
    FragmentCard
  },
  props: {
    /**
     * 刷新触发器，当外部数据变化时递增此值触发重新加载
     */
    refreshKey: {
      type: Number,
      default: 0
    }
  },
  emits: ['delete', 'edit'],
  setup(props) {
    // 当前视图模式：day/week/month
    const viewMode = ref('day');
    // 时间线分组数据
    const timelineData = ref([]);
    // 加载状态
    const isLoading = ref(false);

    // 计算碎片总数
    const totalCount = computed(() => {
      return timelineData.value.reduce((sum, group) => sum + group.fragmentCount, 0);
    });

    /**
     * 加载时间线数据
     * 根据当前视图模式从后端获取分组数据
     */
    async function loadTimelineData() {
      isLoading.value = true;
      try {
        const response = await getTimeline(viewMode.value);
        if (response.success) {
          timelineData.value = response.data;
        }
      } catch (error) {
        console.error('加载时间线失败:', error);
      } finally {
        isLoading.value = false;
      }
    }

    /**
     * 切换视图模式并重新加载数据
     * @param {string} mode - 目标视图模式（day/week/month）
     */
    function changeViewMode(mode) {
      viewMode.value = mode;
      loadTimelineData();
    }

    /**
     * 格式化日期键为可读文本
     * @param {string} dateKey - 日期键（YYYY-MM-DD 或 YYYY-MM）
     * @returns {string} 格式化后的日期文本
     */
    function formatDateKey(dateKey) {
      if (viewMode.value === 'month') {
        // 月视图：YYYY-MM 转为 "YYYY年M月"
        const [year, month] = dateKey.split('-');
        return `${year}年${parseInt(month)}月`;
      }
      
      if (viewMode.value === 'week') {
        // 周视图：显示该周起始日期
        const date = new Date(dateKey);
        const weekEnd = new Date(date);
        weekEnd.setDate(date.getDate() + 6);
        return `${formatDate(date)} - ${formatDate(weekEnd)}`;
      }

      // 日视图
      const date = new Date(dateKey);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);

      // 今天/昨天特殊显示
      if (date.toDateString() === today.toDateString()) {
        return `今天 · ${formatDate(date)}`;
      }
      if (date.toDateString() === yesterday.toDateString()) {
        return `昨天 · ${formatDate(date)}`;
      }

      // 计算星期几
      const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const weekDay = weekDays[date.getDay()];
      return `${formatDate(date)} ${weekDay}`;
    }

    /**
     * 格式化日期为 M月D日
     * @param {Date} date - 日期对象
     * @returns {string} 格式化后日期
     */
    function formatDate(date) {
      return `${date.getMonth() + 1}月${date.getDate()}日`;
    }

    // 监听 refreshKey 变化，自动刷新数据
    watch(() => props.refreshKey, () => {
      loadTimelineData();
    });

    // 组件挂载时加载数据
    onMounted(() => {
      loadTimelineData();
    });

    return {
      viewMode,
      timelineData,
      isLoading,
      totalCount,
      changeViewMode,
      formatDateKey
    };
  }
};
</script>

<style scoped>
.timeline-container {
  width: 100%;
}

.timeline-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 16px 20px;
  margin-bottom: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.view-mode-switch {
  display: flex;
  gap: 8px;
  background: #f5f5f5;
  padding: 4px;
  border-radius: 12px;
}

.mode-btn {
  padding: 8px 16px;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
}

.mode-btn:hover {
  color: #333;
}

.mode-btn.active {
  background: white;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.timeline-stats {
  font-size: 13px;
  color: #666;
}

.timeline-stats strong {
  color: #667eea;
}

/* 时间线主体 */
.timeline-content {
  position: relative;
  padding-left: 40px;
}

.timeline-group {
  display: flex;
  position: relative;
  margin-bottom: 32px;
}

.timeline-group:last-child .node-line {
  display: none;
}

/* 时间节点 */
.timeline-node {
  position: absolute;
  left: -40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 40px;
}

.node-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: 3px solid white;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
  z-index: 1;
  flex-shrink: 0;
}

.node-line {
  width: 2px;
  flex: 1;
  background: linear-gradient(to bottom, #667eea40, transparent);
  margin-top: 4px;
  min-height: 50px;
}

/* 分组内容 */
.timeline-group-content {
  flex: 1;
  min-width: 0;
}

.date-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.date-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.fragment-count-badge {
  font-size: 12px;
  padding: 4px 10px;
  background: linear-gradient(135deg, #667eea20 0%, #764ba220 100%);
  color: #667eea;
  border-radius: 20px;
  font-weight: 500;
}

/* 碎片网格（时间线内使用自适应网格） */
.fragments-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.timeline-card-wrapper {
  break-inside: avoid;
}

/* 空状态 */
.empty-timeline {
  text-align: center;
  padding: 80px 20px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.empty-timeline p {
  color: #666;
  font-size: 16px;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 13px !important;
  color: #999 !important;
}

@media (max-width: 768px) {
  .timeline-toolbar {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .view-mode-switch {
    justify-content: center;
  }

  .timeline-stats {
    text-align: center;
  }

  .fragments-grid {
    grid-template-columns: 1fr;
  }
}
</style>
