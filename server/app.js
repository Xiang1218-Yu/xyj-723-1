const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const app = express();
const PORT = 3000;

// 数据存储路径
const DATA_DIR = path.join(__dirname, 'data');
const FRAGMENTS_FILE = path.join(DATA_DIR, 'fragments.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// 确保目录存在
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(FRAGMENTS_FILE)) {
  fs.writeFileSync(FRAGMENTS_FILE, JSON.stringify([], null, 2));
}

// 中间件配置
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// 图片上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 限制10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('只支持图片文件'));
  }
});

// 读取碎片数据
function readFragments() {
  try {
    const data = fs.readFileSync(FRAGMENTS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

// 写入碎片数据
function writeFragments(fragments) {
  fs.writeFileSync(FRAGMENTS_FILE, JSON.stringify(fragments, null, 2), 'utf8');
}

// 获取所有碎片（支持筛选）
app.get('/api/fragments', (req, res) => {
  let fragments = readFragments();
  const { color, tag, startDate, endDate, type } = req.query;

  // 按颜色筛选
  if (color) {
    fragments = fragments.filter(f => f.color === color);
  }

  // 按标签筛选
  if (tag) {
    fragments = fragments.filter(f => f.tags && f.tags.includes(tag));
  }

  // 按类型筛选
  if (type) {
    fragments = fragments.filter(f => f.type === type);
  }

  // 按时间范围筛选
  if (startDate) {
    fragments = fragments.filter(f => new Date(f.createdAt) >= new Date(startDate));
  }
  if (endDate) {
    fragments = fragments.filter(f => new Date(f.createdAt) <= new Date(endDate));
  }

  // 按创建时间倒序排列
  fragments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ success: true, data: fragments });
});

// 获取所有标签
app.get('/api/tags', (req, res) => {
  const fragments = readFragments();
  const tagSet = new Set();
  fragments.forEach(f => {
    if (f.tags && Array.isArray(f.tags)) {
      f.tags.forEach(tag => tagSet.add(tag));
    }
  });
  res.json({ success: true, data: Array.from(tagSet) });
});

// 获取所有颜色
app.get('/api/colors', (req, res) => {
  const fragments = readFragments();
  const colorSet = new Set();
  fragments.forEach(f => {
    if (f.color) colorSet.add(f.color);
  });
  res.json({ success: true, data: Array.from(colorSet) });
});

// 创建新碎片
app.post('/api/fragments', (req, res) => {
  const { type, content, url, imageUrl, tags, color, title } = req.body;

  if (!type || !['text', 'link', 'image'].includes(type)) {
    return res.status(400).json({ success: false, message: '无效的碎片类型' });
  }

  const newFragment = {
    id: uuidv4(),
    type,
    title: title || '',
    content: content || '',
    url: url || '',
    imageUrl: imageUrl || '',
    tags: tags || [],
    color: color || '#ffffff',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const fragments = readFragments();
  fragments.push(newFragment);
  writeFragments(fragments);

  res.json({ success: true, data: newFragment });
});

// 上传图片
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: '请选择图片文件' });
  }
  const imageUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  res.json({ success: true, data: { imageUrl } });
});

// 更新碎片
app.put('/api/fragments/:id', (req, res) => {
  const { id } = req.params;
  const fragments = readFragments();
  const index = fragments.findIndex(f => f.id === id);

  if (index === -1) {
    return res.status(404).json({ success: false, message: '碎片不存在' });
  }

  const updateData = req.body;
  fragments[index] = {
    ...fragments[index],
    ...updateData,
    updatedAt: new Date().toISOString()
  };

  writeFragments(fragments);
  res.json({ success: true, data: fragments[index] });
});

// 删除碎片
app.delete('/api/fragments/:id', (req, res) => {
  const { id } = req.params;
  let fragments = readFragments();
  const fragment = fragments.find(f => f.id === id);

  if (!fragment) {
    return res.status(404).json({ success: false, message: '碎片不存在' });
  }

  // 如果有本地图片，删除图片文件
  if (fragment.imageUrl && fragment.imageUrl.includes('/uploads/')) {
    const imagePath = path.join(UPLOADS_DIR, path.basename(fragment.imageUrl));
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
  }

  fragments = fragments.filter(f => f.id !== id);
  writeFragments(fragments);

  res.json({ success: true, message: '删除成功' });
});

// 随机组合碎片（碰撞灵感）
app.get('/api/inspire', (req, res) => {
  const fragments = readFragments();
  const count = parseInt(req.query.count) || 3;

  if (fragments.length === 0) {
    return res.json({ success: true, data: [] });
  }

  // 随机打乱并选取指定数量的碎片
  const shuffled = [...fragments].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, fragments.length));

  res.json({ success: true, data: selected });
});

// 获取时间线数据（按日期分组）
app.get('/api/timeline', (req, res) => {
  const fragments = readFragments();
  const timeline = {};

  fragments.forEach(f => {
    const date = new Date(f.createdAt).toISOString().split('T')[0];
    if (!timeline[date]) {
      timeline[date] = [];
    }
    timeline[date].push(f);
  });

  const sortedDates = Object.keys(timeline).sort((a, b) => new Date(b) - new Date(a));
  const result = sortedDates.map(date => ({
    date,
    fragments: timeline[date]
  }));

  res.json({ success: true, data: result });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`碎片记录服务已启动: http://localhost:${PORT}`);
});
