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

// 允许的碎片类型枚举
const ALLOWED_TYPES = ['text', 'link', 'image'];
// 颜色格式校验：仅接受 #RGB 或 #RRGGBB 十六进制
const COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
// 单条文本内容与单个标签的长度上限，防止超长数据
const MAX_CONTENT_LENGTH = 5000;
const MAX_TAG_LENGTH = 30;
const MAX_TAG_COUNT = 20;

/**
 * 校验并归一化碎片数据
 * @param {Object} payload 请求体
 * @param {boolean} isPartial 是否为部分更新（PUT）——为 true 时仅校验传入字段
 * @param {string} [existingType] 部分更新时，已有碎片的类型，用于在未传 type 时确定内容校验规则
 * @returns {{ valid: boolean, message?: string, data?: Object }}
 */
function validateFragment(payload, isPartial = false, existingType = undefined) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, message: '请求体必须为 JSON 对象' };
  }

  const { type, content, color, tags, imageUrl } = payload;
  const result = {};

  // 类型校验：新建必填，更新可选；传入时必须是合法枚举
  if (type !== undefined) {
    if (!ALLOWED_TYPES.includes(type)) {
      return { valid: false, message: `type 必须是 ${ALLOWED_TYPES.join(' / ')} 之一` };
    }
    result.type = type;
  } else if (!isPartial) {
    return { valid: false, message: 'type 为必填项' };
  }

  // 计算本次生效的类型：优先本次传入，其次沿用已有类型（部分更新），最后新建默认 text
  const effectiveType = result.type || existingType || (isPartial ? undefined : 'text');

  // 内容 / 图片校验
  if (effectiveType === 'image') {
    // 图片类型必须提供 imageUrl（更新时若未改类型也未传 imageUrl 则跳过）
    if (imageUrl !== undefined) {
      if (typeof imageUrl !== 'string' || imageUrl.trim() === '') {
        return { valid: false, message: '图片碎片的 imageUrl 不能为空' };
      }
      result.imageUrl = imageUrl.trim();
    } else if (!isPartial) {
      return { valid: false, message: '图片碎片必须提供 imageUrl' };
    }
  } else if (effectiveType === 'link') {
    // 链接类型：content 必填且必须是合法 http(s) URL
    if (content !== undefined) {
      if (typeof content !== 'string' || !isValidHttpUrl(content.trim())) {
        return { valid: false, message: '链接碎片的 content 必须是合法的 http(s) 链接' };
      }
      result.content = content.trim();
    } else if (!isPartial) {
      return { valid: false, message: '链接碎片必须提供 content' };
    }
  } else if (effectiveType === 'text') {
    // 文字类型：content 必填、非空、不超长
    if (content !== undefined) {
      if (typeof content !== 'string' || content.trim() === '') {
        return { valid: false, message: '文字碎片的 content 不能为空' };
      }
      if (content.length > MAX_CONTENT_LENGTH) {
        return { valid: false, message: `content 长度不能超过 ${MAX_CONTENT_LENGTH} 字` };
      }
      result.content = content.trim();
    } else if (!isPartial) {
      return { valid: false, message: '文字碎片必须提供 content' };
    }
  }

  // 颜色校验：传入时必须符合十六进制格式
  if (color !== undefined) {
    if (typeof color !== 'string' || !COLOR_PATTERN.test(color)) {
      return { valid: false, message: 'color 必须是合法的十六进制颜色值（如 #ffd54f）' };
    }
    result.color = color;
  }

  // 标签校验：必须是字符串数组，数量与单个长度受限
  if (tags !== undefined) {
    if (!Array.isArray(tags)) {
      return { valid: false, message: 'tags 必须是数组' };
    }
    if (tags.length > MAX_TAG_COUNT) {
      return { valid: false, message: `标签数量不能超过 ${MAX_TAG_COUNT} 个` };
    }
    const normalizedTags = [];
    for (const tag of tags) {
      if (typeof tag !== 'string') {
        return { valid: false, message: 'tags 中的每一项都必须是字符串' };
      }
      const trimmedTag = tag.trim();
      if (trimmedTag === '') {
        continue;
      }
      if (trimmedTag.length > MAX_TAG_LENGTH) {
        return { valid: false, message: `单个标签长度不能超过 ${MAX_TAG_LENGTH} 字` };
      }
      normalizedTags.push(trimmedTag);
    }
    // 去重
    result.tags = Array.from(new Set(normalizedTags));
  }

  return { valid: true, data: result };
}

/**
 * 校验字符串是否为合法的 http/https URL
 * @param {string} value 待校验字符串
 * @returns {boolean}
 */
function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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

// 仅允许常见位图格式，排除 svg（可含脚本，存在 XSS 风险）等类型
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const uploadHandler = multer({
  storage: uploadStorage,
  // 限制单文件最大 5MB，防止超大文件耗尽磁盘
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (ALLOWED_IMAGE_MIME.includes(file.mimetype)) {
      callback(null, true);
    } else {
      // 拒绝非白名单类型，交由错误处理返回 400
      callback(new Error('仅支持 JPEG / PNG / GIF / WebP 图片'));
    }
  }
});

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
  // 校验请求体：新建时执行完整校验（type 与内容必填）
  const validation = validateFragment(req.body, false);
  if (!validation.valid) {
    return res.status(400).json({ message: validation.message });
  }

  const { type, content, color, tags, imageUrl } = validation.data;
  const fragmentList = readFragments();

  const newFragment = {
    id: generateId(),
    type,                                                   // 已校验的碎片类型
    content: content || '',                                 // 文字或链接内容
    imageUrl: imageUrl || '',                               // 图片地址（图片类型时使用）
    color: color || '#ffd54f',                              // 卡片颜色，用于颜色维度筛选
    tags: tags || [],                                       // 标签数组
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
  const fragmentList = readFragments();

  // 先定位目标碎片，以便按其现有类型校验内容
  const targetIndex = fragmentList.findIndex((item) => item.id === targetId);
  if (targetIndex === -1) {
    return res.status(404).json({ message: '未找到对应碎片' });
  }
  const existingFragment = fragmentList[targetIndex];

  // 校验请求体：更新时执行部分校验（仅校验传入的字段），并传入现有类型
  const validation = validateFragment(req.body, true, existingFragment.type);
  if (!validation.valid) {
    return res.status(400).json({ message: validation.message });
  }

  const { type, content, color, tags, imageUrl } = validation.data;
  const updatedFragment = {
    ...existingFragment,
    // 使用 ?? 保证仅在字段确实传入时才覆盖，避免误清空
    type: type ?? existingFragment.type,
    content: content ?? existingFragment.content,
    imageUrl: imageUrl ?? existingFragment.imageUrl,
    color: color ?? existingFragment.color,
    tags: tags ?? existingFragment.tags,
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
 * 通过回调形式调用 multer，以便捕获类型/大小校验错误并返回 400
 */
app.post('/api/upload', (req, res) => {
  uploadHandler.single('image')(req, res, (uploadError) => {
    if (uploadError) {
      // multer 抛出的错误（类型不符 / 超过大小限制）统一返回 400
      const message =
        uploadError.code === 'LIMIT_FILE_SIZE'
          ? '图片大小不能超过 5MB'
          : uploadError.message;
      return res.status(400).json({ message });
    }
    if (!req.file) {
      return res.status(400).json({ message: '未接收到图片文件' });
    }
    // 返回相对 URL，前端可直接用于展示
    res.json({ imageUrl: `/uploads/${req.file.filename}` });
  });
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
