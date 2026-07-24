/**
 * 碎片灵感板 - 前端逻辑
 * 使用 Vue 3 组合式/选项式混合，通过 CDN 全局变量 Vue 引入。
 * 负责碎片的加载、筛选、创建、删除，以及灵感碰撞与瀑布流展示。
 */

const { createApp } = Vue;

createApp({
  data() {
    return {
      // 碎片列表（已根据筛选与排序处理）
      fragments: [],

      // 颜色 / 标签元数据，用于渲染筛选器
      meta: { colors: [], tags: [] },

      // 多维度筛选条件
      filters: {
        keyword: '',
        type: '',
        color: '',
        tag: ''
      },

      // 时间线排序方向：desc 最新优先，asc 最早优先
      timelineOrder: 'desc',

      // 新建弹窗显隐
      showCreatePanel: false,

      // 新建碎片的草稿数据
      draft: this.createEmptyDraft(),

      // 类型可选项
      typeOptions: [
        { value: 'text', label: '文字' },
        { value: 'link', label: '链接' },
        { value: 'image', label: '图片' }
      ],

      // 预设颜色，兼顾美观与区分度
      presetColors: ['#ffd54f', '#ff8a65', '#4fc3f7', '#81c784', '#ba68c8', '#f06292'],

      // 灵感碰撞出的碎片组合
      collisionPair: []
    };
  },

  // 页面加载后拉取数据
  mounted() {
    this.loadFragments();
    this.loadMeta();
  },

  methods: {
    /**
     * 生成一份空的草稿对象
     */
    createEmptyDraft() {
      return {
        type: 'text',
        content: '',
        imageUrl: '',
        color: '#ffd54f',
        tagsText: ''
      };
    },

    /**
     * 根据当前筛选条件从后端加载碎片
     */
    async loadFragments() {
      const query = new URLSearchParams();
      if (this.filters.keyword) query.append('keyword', this.filters.keyword);
      if (this.filters.type) query.append('type', this.filters.type);
      if (this.filters.color) query.append('color', this.filters.color);
      if (this.filters.tag) query.append('tag', this.filters.tag);

      const response = await fetch(`/api/fragments?${query.toString()}`);
      const dataList = await response.json();
      this.fragments = dataList;
      this.applyTimelineOrder();
    },

    /**
     * 加载颜色 / 标签元数据
     */
    async loadMeta() {
      const response = await fetch('/api/meta');
      this.meta = await response.json();
    },

    /**
     * 应用时间线排序
     */
    applyTimelineOrder() {
      this.fragments.sort((a, b) =>
        this.timelineOrder === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt
      );
    },

    /**
     * 设置颜色筛选并重新加载
     */
    setColorFilter(colorValue) {
      this.filters.color = colorValue;
      this.loadFragments();
    },

    /**
     * 设置标签筛选并重新加载
     */
    setTagFilter(tagValue) {
      this.filters.tag = tagValue;
      this.loadFragments();
    },

    /**
     * 打开新建面板
     */
    openCreatePanel() {
      this.draft = this.createEmptyDraft();
      this.showCreatePanel = true;
    },

    /**
     * 处理图片选择并上传，成功后回填 imageUrl
     */
    async handleImageSelect(event) {
      const selectedFile = event.target.files[0];
      if (!selectedFile) return;

      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      const result = await response.json();
      this.draft.imageUrl = result.imageUrl;
    },

    /**
     * 保存新建的碎片
     */
    async saveFragment() {
      // 将逗号分隔的标签文本解析为数组
      const tagList = this.draft.tagsText
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      const payload = {
        type: this.draft.type,
        content: this.draft.content,
        imageUrl: this.draft.imageUrl,
        color: this.draft.color,
        tags: tagList
      };

      await fetch('/api/fragments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      this.showCreatePanel = false;
      // 重新加载列表与元数据，保证筛选器同步更新
      await this.loadFragments();
      await this.loadMeta();
    },

    /**
     * 删除指定碎片
     */
    async deleteFragment(fragmentId) {
      await fetch(`/api/fragments/${fragmentId}`, { method: 'DELETE' });
      await this.loadFragments();
      await this.loadMeta();
    },

    /**
     * 灵感碰撞：从当前碎片中随机挑选两条组合展示，激发新想法
     */
    collideFragments() {
      if (this.fragments.length < 2) {
        this.collisionPair = this.fragments.slice();
        return;
      }
      // 随机洗牌后取前两条，保证两条不同
      const shuffled = this.fragments.slice().sort(() => Math.random() - 0.5);
      this.collisionPair = shuffled.slice(0, 2);
    },

    /**
     * 生成碎片的预览文本，用于碰撞卡片展示
     */
    renderPreview(fragmentItem) {
      if (fragmentItem.type === 'image') {
        return '[图片碎片]';
      }
      return fragmentItem.content || '(空内容)';
    },

    /**
     * 将时间戳格式化为易读字符串
     */
    formatTime(timestamp) {
      const dateObj = new Date(timestamp);
      const pad = (num) => String(num).padStart(2, '0');
      return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
    }
  }
}).mount('#app');
