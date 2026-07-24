/**
 * 碎片记录应用 - 后端服务
 * 基于 Express 实现，使用本地 JSON 文件作为持久化存储（无需数据库）。
 * 提供碎片的增删改查、图片上传，以及按颜色/标签/时间线的多维度筛选能力。
 */

import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// 由于使用 ES Module，需要手动还原 __dirname
const currentFilePath = fileURLToPath(import.meta.url);
const currentDirName = path.dirname(currentFilePath);

// 关键路径定义
const dataDir = path.join(currentDirName, 'data');          // 数据目录
const dataFile = path.join(dataDir, 'fragments.json');       // 碎片数据文件
const uploadDir = path.join(currentDirName, 'uploads');      // 图片上传目录
const publicDir = path.join(currentDirName, 'client', 'dist'); // 前端构建产物目录（Vite 打包输出）

// 确保必要的目录与数据文件存在
function ensureStorageReady() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify([], null, 2), 'utf-8');
  }
}

/**
 * 读取全部碎片数据
 * @returns {Array} 碎片数组
 */
function readFragments() {
  try {
    const rawContent = fs.readFileSync(dataFile, 'utf-8');
    return JSON.parse(rawContent || '[]');
  } catch (readError) {
    // 数据文件损坏时降级为空数组，避免服务崩溃
    console.error('读取碎片数据失败：', readError);
    return [];
  }
}

/**
 * 将碎片数据写回磁盘
 * @param {Array} fragmentList 需要保存的碎片数组
 */
function writeFragments(fragmentList) {
  fs.writeFileSync(dataFile, JSON.stringify(fragmentList, null, 2), 'utf-8');
}

/**
 * 生成简单唯一 ID（时间戳 + 随机串），无需额外依赖
 * @returns {string} 唯一标识
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

ensureStorageReady();

const app = express();
const serverPort = 3000;

// 解析 JSON 请求体
app.use(express.json({ limit: '5mb' }));

// 托管前端静态资源与已上传的图片
app.use(express.static(publicDir));
app.use('/uploads', express.static(uploadDir));

// 配置 multer 用于图片上传，保留原始扩展名并使用唯一文件名
const uploadStorage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, uploadDir);
  },
  filename(req, file, callback) {
    const fileExtension = path.extname(file.originalname);
    callback(null, `${generateId()}${fileExtension}`);
  }
});
const uploadHandler = multer({ storage: uploadStorage });

/**
 * 获取碎片列表，支持多维度筛选
 * 查询参数：
 *   color   - 按颜色筛选
 *   tag     - 按标签筛选
 *   type    - 按类型筛选（text/link/image）
 *   keyword - 按内容关键字模糊搜索
 *   startTime / endTime - 按时间线范围筛选（毫秒时间戳）
 */
app.get('/api/fragments', (req, res) => {
  const { color, tag, type, keyword, startTime, endTime } = req.query;
  let resultList = readFragments();

  // 颜色维度筛选
  if (color) {
    resultList = resultList.filter((item) => item.color === color);
  }

  // 标签维度筛选
  if (tag) {
    resultList = resultList.filter((item) => Array.isArray(item.tags) && item.tags.includes(tag));
  }

  // 类型维度筛选
  if (type) {
    resultList = resultList.filter((item) => item.type === type);
  }

  // 关键字模糊搜索（匹配正文内容）
  if (keyword) {
    const lowerKeyword = String(keyword).toLowerCase();
    resultList = resultList.filter((item) =>
      String(item.content || '').toLowerCase().includes(lowerKeyword)
    );
  }

  // 时间线范围筛选
  if (startTime) {
    resultList = resultList.filter((item) => item.createdAt >= Number(startTime));
  }
  if (endTime) {
    resultList = resultList.filter((item) => item.createdAt <= Number(endTime));
  }

  // 默认按创建时间倒序返回，最新的碎片排在前面
  resultList.sort((a, b) => b.createdAt - a.createdAt);
  res.json(resultList);
});

/**
 * 新建一条碎片
 * 请求体字段：type、content、color、tags、imageUrl
 */
app.post('/api/fragments', (req, res) => {
  const { type, content, color, tags, imageUrl } = req.body;
  const fragmentList = readFragments();

  const newFragment = {
    id: generateId(),
    type: type || 'text',                                   // 碎片类型：text / link / image
    content: content || '',                                 // 文字或链接内容
    imageUrl: imageUrl || '',                               // 图片地址（图片类型时使用）
    color: color || '#ffd54f',                              // 卡片颜色，用于颜色维度筛选
    tags: Array.isArray(tags) ? tags : [],                  // 标签数组
    createdAt: Date.now()                                   // 创建时间戳
  };

  fragmentList.push(newFragment);
  writeFragments(fragmentList);
  res.status(201).json(newFragment);
});

/**
 * 编辑 / 更新指定碎片
 * 仅更新请求体中提供的字段，保留 id 与 createdAt，并记录 updatedAt
 * 请求体字段：type、content、color、tags、imageUrl（均可选）
 */
app.put('/api/fragments/:id', (req, res) => {
  const targetId = req.params.id;
  const { type, content, color, tags, imageUrl } = req.body;
  const fragmentList = readFragments();

  const targetIndex = fragmentList.findIndex((item) => item.id === targetId);
  if (targetIndex === -1) {
    return res.status(404).json({ message: '未找到对应碎片' });
  }

  const existingFragment = fragmentList[targetIndex];
  const updatedFragment = {
    ...existingFragment,
    // 使用 ?? 保证仅在字段确实传入时才覆盖，避免误清空
    type: type ?? existingFragment.type,
    content: content ?? existingFragment.content,
    imageUrl: imageUrl ?? existingFragment.imageUrl,
    color: color ?? existingFragment.color,
    tags: Array.isArray(tags) ? tags : existingFragment.tags,
    updatedAt: Date.now()                                   // 更新时间戳
  };

  fragmentList[targetIndex] = updatedFragment;
  writeFragments(fragmentList);
  res.json(updatedFragment);
});

/**
 * 删除指定碎片
 */
app.delete('/api/fragments/:id', (req, res) => {
  const targetId = req.params.id;
  const fragmentList = readFragments();
  const remainingList = fragmentList.filter((item) => item.id !== targetId);

  if (remainingList.length === fragmentList.length) {
    return res.status(404).json({ message: '未找到对应碎片' });
  }

  writeFragments(remainingList);
  res.json({ message: '删除成功' });
});

/**
 * 图片上传接口，返回可访问的图片 URL
 */
app.post('/api/upload', uploadHandler.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '未接收到图片文件' });
  }
  // 返回相对 URL，前端可直接用于展示
  res.json({ imageUrl: `/uploads/${req.file.filename}` });
});

/**
 * 汇总所有已使用的颜色与标签，供前端筛选器动态渲染
 */
app.get('/api/meta', (req, res) => {
  const fragmentList = readFragments();
  const colorSet = new Set();
  const tagSet = new Set();

  fragmentList.forEach((item) => {
    if (item.color) {
      colorSet.add(item.color);
    }
    (item.tags || []).forEach((tag) => tagSet.add(tag));
  });

  res.json({
    colors: Array.from(colorSet),
    tags: Array.from(tagSet)
  });
});

app.listen(serverPort, () => {
  console.log(`碎片记录服务已启动：http://localhost:${serverPort}`);
});
