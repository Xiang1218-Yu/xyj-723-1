/**
 * 碎片记录应用后端服务
 * 使用 Express 框架 + JSON 文件存储（无数据库）
 * 提供碎片的 CRUD、图片上传、多维度筛选、灵感碰撞等 API
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

// 创建 Express 应用实例
const app = express();
// 服务端口配置
const PORT = 3000;

// ==================== 路径配置 ====================
/** 数据存储目录 */
const DATA_DIR = path.join(__dirname, 'data');
/** 碎片数据 JSON 文件路径 */
const FRAGMENTS_FILE = path.join(DATA_DIR, 'fragments.json');
/** 灵感组合历史记录 JSON 文件路径 */
const COMBINATIONS_FILE = path.join(DATA_DIR, 'combinations.json');
/** 图片上传存储目录 */
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// ==================== 目录初始化 ====================
/**
 * 确保必要的存储目录存在
 * 如果目录不存在则递归创建
 */
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
/** 初始化碎片数据文件，如果不存在则创建空数组 */
if (!fs.existsSync(FRAGMENTS_FILE)) {
  fs.writeFileSync(FRAGMENTS_FILE, JSON.stringify([], null, 2));
}
/** 初始化组合记录文件，如果不存在则创建空数组 */
if (!fs.existsSync(COMBINATIONS_FILE)) {
  fs.writeFileSync(COMBINATIONS_FILE, JSON.stringify([], null, 2));
}

// ==================== 中间件配置 ====================
/** 启用 CORS 跨域支持 */
app.use(cors());
/** 解析 JSON 请求体，限制最大 10MB */
app.use(express.json({ limit: '10mb' }));
/** 静态文件服务：提供上传的图片访问 */
app.use('/uploads', express.static(UPLOADS_DIR));

// ==================== 图片上传配置 ====================
/** Multer 磁盘存储引擎配置 */
const storage = multer.diskStorage({
  /**
   * 设置文件存储目标目录
   * @param {Object} req - 请求对象
   * @param {Object} file - 上传文件对象
   * @param {Function} cb - 回调函数
   */
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  /**
   * 设置文件名（使用 UUID 避免重名）
   * @param {Object} req - 请求对象
   * @param {Object} file - 上传文件对象
   * @param {Function} cb - 回调函数
   */
  filename: (req, file, cb) => {
    const uniqueSuffix = uuidv4();
    const fileExtension = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${fileExtension}`);
  }
});

/** Multer 上传实例配置 */
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 限制单文件大小为 10MB
  /**
   * 文件类型过滤器（仅允许图片格式）
   * @param {Object} req - 请求对象
   * @param {Object} file - 上传文件对象
   * @param {Function} cb - 回调函数
   */
  fileFilter: (req, file, cb) => {
    // 允许的图片扩展名正则
    const allowedExtensions = /jpeg|jpg|png|gif|webp/;
    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedExtensions.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('仅支持 JPG、PNG、GIF、WebP 格式的图片文件'));
  }
});

// ==================== 数据操作工具函数 ====================

/**
 * 从 JSON 文件读取所有碎片数据
 * @returns {Array} 碎片数据数组，读取失败返回空数组
 */
function readFragments() {
  try {
    const fileData = fs.readFileSync(FRAGMENTS_FILE, 'utf8');
    return JSON.parse(fileData);
  } catch (error) {
    console.error('读取碎片数据失败:', error.message);
    return [];
  }
}

/**
 * 将碎片数据写入 JSON 文件
 * @param {Array} fragments - 碎片数据数组
 */
function writeFragments(fragments) {
  try {
    fs.writeFileSync(FRAGMENTS_FILE, JSON.stringify(fragments, null, 2), 'utf8');
  } catch (error) {
    console.error('写入碎片数据失败:', error.message);
  }
}

/**
 * 从 JSON 文件读取所有灵感组合记录
 * @returns {Array} 组合记录数组，读取失败返回空数组
 */
function readCombinations() {
  try {
    const fileData = fs.readFileSync(COMBINATIONS_FILE, 'utf8');
    return JSON.parse(fileData);
  } catch (error) {
    console.error('读取组合记录失败:', error.message);
    return [];
  }
}

/**
 * 将灵感组合记录写入 JSON 文件
 * @param {Array} combinations - 组合记录数组
 */
function writeCombinations(combinations) {
  try {
    fs.writeFileSync(COMBINATIONS_FILE, JSON.stringify(combinations, null, 2), 'utf8');
  } catch (error) {
    console.error('写入组合记录失败:', error.message);
  }
}

/**
 * 生成灵感组合的关联提示词
 * @param {Array} fragments - 选中的碎片数组
 * @returns {string} 组合提示文本
 */
function generateInspirationPrompt(fragments) {
  const typeCounts = { text: 0, link: 0, image: 0 };
  const allTags = [];
  
  fragments.forEach(f => {
    typeCounts[f.type]++;
    if (f.tags) {
      allTags.push(...f.tags);
    }
  });

  const prompts = [
    '这些碎片之间可能存在某种隐藏的联系，试着发现它们的共同点...',
    '如果把这些想法融合在一起，会诞生怎样的创意？',
    '从不同的视角重新组合这些元素，也许能发现新的可能。',
    '看似无关的碎片，或许能在某个维度上产生奇妙的化学反应。',
    '让这些灵感相互碰撞，看看会激发出什么样的火花？'
  ];

  return prompts[Math.floor(Math.random() * prompts.length)];
}

// ==================== API 路由 ====================

/**
 * GET /api/fragments
 * 获取碎片列表，支持多维度筛选
 * @query {string} color - 按颜色筛选
 * @query {string} tag - 按标签筛选
 * @query {string} type - 按类型筛选（text/link/image）
 * @query {string} start_date - 开始日期（ISO格式）
 * @query {string} end_date - 结束日期（ISO格式）
 */
app.get('/api/fragments', (req, res) => {
  let fragments = readFragments();
  const { color, tag, start_date, end_date, type, search_text } = req.query;

  // 按颜色筛选
  if (color) {
    fragments = fragments.filter(fragment => fragment.color === color);
  }

  // 按标签筛选（模糊匹配）
  if (tag) {
    fragments = fragments.filter(fragment => 
      fragment.tags && fragment.tags.some(t => t.includes(tag))
    );
  }

  // 按碎片类型筛选
  if (type) {
    fragments = fragments.filter(fragment => fragment.type === type);
  }

  // 按关键词搜索（标题和内容）
  if (search_text) {
    const keyword = search_text.toLowerCase();
    fragments = fragments.filter(fragment =>
      (fragment.title && fragment.title.toLowerCase().includes(keyword)) ||
      (fragment.content && fragment.content.toLowerCase().includes(keyword))
    );
  }

  // 按时间范围筛选（开始日期）
  if (start_date) {
    const start = new Date(start_date);
    start.setHours(0, 0, 0, 0);
    fragments = fragments.filter(fragment => new Date(fragment.createdAt) >= start);
  }

  // 按时间范围筛选（结束日期）
  if (end_date) {
    const end = new Date(end_date);
    end.setHours(23, 59, 59, 999);
    fragments = fragments.filter(fragment => new Date(fragment.createdAt) <= end);
  }

  // 按创建时间倒序排列（最新的在前）
  fragments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ success: true, data: fragments });
});

/**
 * GET /api/tags
 * 获取所有已使用的标签列表（去重）
 */
app.get('/api/tags', (req, res) => {
  const fragments = readFragments();
  const tagSet = new Set();
  
  fragments.forEach(fragment => {
    if (Array.isArray(fragment.tags)) {
      fragment.tags.forEach(tag => tagSet.add(tag));
    }
  });

  // 标签按使用频率排序
  const tagCounts = {};
  fragments.forEach(fragment => {
    if (Array.isArray(fragment.tags)) {
      fragment.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    }
  });
  
  const sortedTags = Array.from(tagSet).sort((a, b) => tagCounts[b] - tagCounts[a]);
  res.json({ success: true, data: sortedTags });
});

/**
 * GET /api/colors
 * 获取所有已使用的颜色列表（去重）
 */
app.get('/api/colors', (req, res) => {
  const fragments = readFragments();
  const colorSet = new Set();
  
  fragments.forEach(fragment => {
    if (fragment.color) colorSet.add(fragment.color);
  });
  
  res.json({ success: true, data: Array.from(colorSet) });
});

/**
 * POST /api/fragments
 * 创建新的碎片记录
 * @body {string} type - 碎片类型（text/link/image）
 * @body {string} title - 标题（可选）
 * @body {string} content - 内容
 * @body {string} url - 链接地址（link类型）
 * @body {string} imageUrl - 图片地址（image类型）
 * @body {Array<string>} tags - 标签数组
 * @body {string} color - 标记颜色
 */
app.post('/api/fragments', (req, res) => {
  const { type, content, url, imageUrl, tags, color, title } = req.body;

  // 参数校验：碎片类型必须合法
  if (!type || !['text', 'link', 'image'].includes(type)) {
    return res.status(400).json({ 
      success: false, 
      message: '无效的碎片类型，仅支持 text、link、image' 
    });
  }

  // 参数校验：必填字段检查
  if (type === 'text' && !content) {
    return res.status(400).json({ success: false, message: '文字碎片内容不能为空' });
  }
  if (type === 'link' && !url) {
    return res.status(400).json({ success: false, message: '链接碎片必须提供 URL' });
  }
  if (type === 'image' && !imageUrl) {
    return res.status(400).json({ success: false, message: '图片碎片必须提供图片地址' });
  }

  // 构造新碎片对象
  const newFragment = {
    id: uuidv4(),
    type,
    title: (title || '').trim(),
    content: (content || '').trim(),
    url: (url || '').trim(),
    imageUrl: imageUrl || '',
    tags: Array.isArray(tags) ? tags.filter(t => t.trim()) : [],
    color: color || '#ffffff',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // 保存到文件
  const fragments = readFragments();
  fragments.push(newFragment);
  writeFragments(fragments);

  res.json({ success: true, data: newFragment });
});

/**
 * POST /api/upload-image
 * 上传图片文件
 * @file {File} image - 图片文件（multipart/form-data）
 */
app.post('/api/upload-image', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: '请选择要上传的图片文件' });
  }
  
  // 构造可访问的图片 URL
  const imageUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  res.json({ 
    success: true, 
    data: { 
      imageUrl,
      fileName: req.file.filename,
      fileSize: req.file.size
    } 
  });
});

/**
 * PUT /api/fragments/:id
 * 更新指定碎片
 * @param {string} id - 碎片 ID
 */
app.put('/api/fragments/:id', (req, res) => {
  const { id } = req.params;
  const fragments = readFragments();
  const fragmentIndex = fragments.findIndex(f => f.id === id);

  if (fragmentIndex === -1) {
    return res.status(404).json({ success: false, message: '碎片不存在或已被删除' });
  }

  // 允许更新的字段列表
  const allowedFields = ['title', 'content', 'url', 'imageUrl', 'tags', 'color', 'type'];
  const updateData = {};
  
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  });

  // 合并更新数据，自动更新时间戳
  fragments[fragmentIndex] = {
    ...fragments[fragmentIndex],
    ...updateData,
    updatedAt: new Date().toISOString()
  };

  writeFragments(fragments);
  res.json({ success: true, data: fragments[fragmentIndex] });
});

/**
 * DELETE /api/fragments/:id
 * 删除指定碎片（同时清理关联的本地图片）
 * @param {string} id - 碎片 ID
 */
app.delete('/api/fragments/:id', (req, res) => {
  const { id } = req.params;
  let fragments = readFragments();
  const targetFragment = fragments.find(f => f.id === id);

  if (!targetFragment) {
    return res.status(404).json({ success: false, message: '碎片不存在或已被删除' });
  }

  // 清理本地存储的图片文件
  if (targetFragment.imageUrl && targetFragment.imageUrl.includes('/uploads/')) {
    const imageFileName = path.basename(targetFragment.imageUrl);
    const imagePath = path.join(UPLOADS_DIR, imageFileName);
    try {
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    } catch (error) {
      console.warn('清理图片文件失败:', error.message);
    }
  }

  // 从数组中移除碎片
  fragments = fragments.filter(f => f.id !== id);
  writeFragments(fragments);

  res.json({ success: true, message: '碎片已成功删除' });
});

/**
 * GET /api/inspire
 * 随机抽取碎片进行灵感碰撞
 * @query {number} count - 抽取数量，默认 3
 */
app.get('/api/inspire', (req, res) => {
  const fragments = readFragments();
  const count = Math.min(parseInt(req.query.count) || 3, 6); // 最多 6 个

  if (fragments.length === 0) {
    return res.json({ success: true, data: [], prompt: '还没有碎片记录，先添加一些吧！' });
  }

  if (fragments.length < count) {
    return res.json({ success: true, data: fragments, prompt: '碎片数量较少，已展示全部内容' });
  }

  // Fisher-Yates 洗牌算法随机抽取
  const shuffled = [...fragments];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const selectedFragments = shuffled.slice(0, count);
  const inspirationPrompt = generateInspirationPrompt(selectedFragments);

  res.json({ 
    success: true, 
    data: selectedFragments,
    prompt: inspirationPrompt
  });
});

/**
 * POST /api/combine-inspiration
 * 保存灵感组合（持久化到文件）
 * @body {Array<string>} fragmentIds - 参与组合的碎片 ID 列表
 * @body {string} note - 组合备注/创意描述
 */
app.post('/api/combine-inspiration', (req, res) => {
  const { fragmentIds, note } = req.body;
  
  if (!Array.isArray(fragmentIds) || fragmentIds.length < 2) {
    return res.status(400).json({ success: false, message: '至少选择2个碎片进行组合' });
  }

  const fragments = readFragments();
  const selectedFragments = fragmentIds
    .map(id => fragments.find(f => f.id === id))
    .filter(f => f); // 过滤掉不存在的碎片

  if (selectedFragments.length < 2) {
    return res.status(400).json({ success: false, message: '部分碎片不存在，请重新选择' });
  }

  // 生成组合记录并持久化
  const combination = {
    id: uuidv4(),
    fragmentIds: selectedFragments.map(f => f.id),
    fragmentPreviews: selectedFragments.map(f => ({
      id: f.id,
      type: f.type,
      title: f.title || '',
      color: f.color,
      contentPreview: f.content ? f.content.slice(0, 80) : (f.url || ''),
      imageUrl: f.imageUrl || ''
    })),
    note: (note || '').trim(),
    createdAt: new Date().toISOString()
  };

  // 读取现有组合记录，追加新记录
  const combinations = readCombinations();
  combinations.unshift(combination); // 最新的在前
  writeCombinations(combinations);

  res.json({ 
    success: true, 
    data: combination,
    message: '灵感组合已保存到历史记录！'
  });
});

/**
 * GET /api/combinations
 * 获取所有历史灵感组合记录
 * @query {number} limit - 返回记录数量限制，默认 20
 */
app.get('/api/combinations', (req, res) => {
  const combinations = readCombinations();
  const limit = parseInt(req.query.limit) || 20;
  
  // 按时间倒序返回
  const sortedCombinations = combinations
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);

  res.json({ 
    success: true, 
    data: sortedCombinations,
    total: combinations.length
  });
});

/**
 * DELETE /api/combinations/:id
 * 删除指定的灵感组合记录
 * @param {string} id - 组合记录 ID
 */
app.delete('/api/combinations/:id', (req, res) => {
  const { id } = req.params;
  let combinations = readCombinations();
  const initialLength = combinations.length;
  
  combinations = combinations.filter(c => c.id !== id);
  
  if (combinations.length === initialLength) {
    return res.status(404).json({ success: false, message: '组合记录不存在' });
  }
  
  writeCombinations(combinations);
  res.json({ success: true, message: '组合记录已删除' });
});

/**
 * GET /api/timeline
 * 获取时间线数据（按日期分组）
 * @query {string} view_mode - 视图模式（month/week/day）
 */
app.get('/api/timeline', (req, res) => {
  const fragments = readFragments();
  const viewMode = req.query.view_mode || 'day';
  const groupedData = {};

  fragments.forEach(fragment => {
    const createdDate = new Date(fragment.createdAt);
    let groupKey;

    switch (viewMode) {
      case 'month':
        // 按月分组：YYYY-MM
        groupKey = `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}`;
        break;
      case 'week':
        // 按周分组：获取该周的周一日期
        const weekStart = new Date(createdDate);
        weekStart.setDate(createdDate.getDate() - createdDate.getDay() + 1);
        groupKey = weekStart.toISOString().split('T')[0];
        break;
      case 'day':
      default:
        // 按日分组：YYYY-MM-DD
        groupKey = createdDate.toISOString().split('T')[0];
    }

    if (!groupedData[groupKey]) {
      groupedData[groupKey] = [];
    }
    groupedData[groupKey].push(fragment);
  });

  // 按日期倒序排列
  const sortedKeys = Object.keys(groupedData).sort((a, b) => new Date(b) - new Date(a));
  const result = sortedKeys.map(key => ({
    dateKey: key,
    fragmentCount: groupedData[key].length,
    fragments: groupedData[key].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }));

  res.json({ success: true, data: result });
});

// ==================== 错误处理中间件 ====================
/**
 * 全局错误处理中间件
 * 捕获未处理的异常并返回统一格式的错误响应
 */
app.use((error, req, res, next) => {
  console.error('服务器错误:', error.stack);
  res.status(500).json({ 
    success: false, 
    message: error.message || '服务器内部错误，请稍后重试' 
  });
});

/**
 * 404 处理中间件
 */
app.use((req, res) => {
  res.status(404).json({ success: false, message: '请求的 API 端点不存在' });
});

// ==================== 启动服务 ====================
app.listen(PORT, () => {
  console.log(`\n🚀 碎片记录服务已启动`);
  console.log(`📍 服务地址: http://localhost:${PORT}`);
  console.log(`📁 数据存储: ${DATA_DIR}`);
  console.log(`🖼️  图片存储: ${UPLOADS_DIR}`);
  console.log(`💡 组合记录: ${COMBINATIONS_FILE}\n`);
});
