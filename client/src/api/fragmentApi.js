/**
 * 碎片记录应用前端 API 封装
 * 使用 axios 与后端 RESTful API 通信
 * 所有接口路径均使用全小写 kebab-case 命名风格
 */

import axios from 'axios';

/**
 * axios 实例配置
 * baseURL 指向后端 API 根路径
 * timeout 设置请求超时时间
 */
const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000
});

/**
 * 获取碎片列表，支持多维度筛选参数
 * @param {Object} params - 查询参数对象
 * @param {string} [params.color] - 按颜色筛选
 * @param {string} [params.tag] - 按标签模糊筛选
 * @param {string} [params.type] - 按类型筛选（text/link/image）
 * @param {string} [params.start_date] - 开始日期（ISO格式）
 * @param {string} [params.end_date] - 结束日期（ISO格式）
 * @param {string} [params.search_text] - 关键词搜索（标题/内容）
 * @returns {Promise<Object>} 包含碎片数组的响应对象
 */
export async function getFragments(params = {}) {
  const response = await apiClient.get('/fragments', { params });
  return response.data;
}

/**
 * 获取所有已使用的标签列表（按使用频率排序）
 * @returns {Promise<Object>} 包含标签数组的响应对象
 */
export async function getTags() {
  const response = await apiClient.get('/tags');
  return response.data;
}

/**
 * 获取所有已使用的颜色列表（去重）
 * @returns {Promise<Object>} 包含颜色数组的响应对象
 */
export async function getColors() {
  const response = await apiClient.get('/colors');
  return response.data;
}

/**
 * 创建新的碎片记录
 * @param {Object} fragmentData - 碎片数据对象
 * @param {string} fragmentData.type - 碎片类型（text/link/image）
 * @param {string} [fragmentData.title] - 标题
 * @param {string} [fragmentData.content] - 内容
 * @param {string} [fragmentData.url] - 链接地址
 * @param {string} [fragmentData.imageUrl] - 图片地址
 * @param {Array<string>} [fragmentData.tags] - 标签数组
 * @param {string} [fragmentData.color] - 标记颜色
 * @returns {Promise<Object>} 包含新创建碎片的响应对象
 */
export async function createFragment(fragmentData) {
  const response = await apiClient.post('/fragments', fragmentData);
  return response.data;
}

/**
 * 更新指定碎片
 * @param {string} id - 碎片 ID
 * @param {Object} fragmentData - 要更新的碎片字段
 * @returns {Promise<Object>} 包含更新后碎片的响应对象
 */
export async function updateFragment(id, fragmentData) {
  const response = await apiClient.put(`/fragments/${id}`, fragmentData);
  return response.data;
}

/**
 * 删除指定碎片
 * @param {string} id - 碎片 ID
 * @returns {Promise<Object>} 删除操作的响应对象
 */
export async function deleteFragment(id) {
  const response = await apiClient.delete(`/fragments/${id}`);
  return response.data;
}

/**
 * 上传图片文件到服务器
 * @param {File} file - 要上传的图片文件对象
 * @returns {Promise<Object>} 包含图片 URL 的响应对象
 */
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
}

/**
 * 获取随机碎片组合（灵感碰撞）
 * 使用 Fisher-Yates 洗牌算法保证随机性
 * @param {number} [count=3] - 抽取碎片数量，最多 6 个
 * @returns {Promise<Object>} 包含随机碎片和灵感提示词的响应对象
 */
export async function getInspiration(count = 3) {
  const response = await apiClient.get('/inspire', { params: { count } });
  return response.data;
}

/**
 * 保存用户手动组合的灵感（持久化到服务器）
 * @param {Object} combineData - 组合数据
 * @param {Array<string>} combineData.fragmentIds - 参与组合的碎片 ID 列表
 * @param {string} [combineData.note] - 组合备注/创意描述
 * @returns {Promise<Object>} 包含组合记录的响应对象
 */
export async function saveInspirationCombine(combineData) {
  const response = await apiClient.post('/combine-inspiration', combineData);
  return response.data;
}

/**
 * 获取历史灵感组合记录列表
 * @param {number} [limit=20] - 返回记录数量限制
 * @returns {Promise<Object>} 包含组合记录数组的响应对象
 */
export async function getCombinations(limit = 20) {
  const response = await apiClient.get('/combinations', { params: { limit } });
  return response.data;
}

/**
 * 删除指定的灵感组合记录
 * @param {string} id - 组合记录 ID
 * @returns {Promise<Object>} 删除操作的响应对象
 */
export async function deleteCombination(id) {
  const response = await apiClient.delete(`/combinations/${id}`);
  return response.data;
}

/**
 * 获取时间线数据（按日期分组）
 * @param {string} [viewMode='day'] - 视图模式（day/week/month）
 * @returns {Promise<Object>} 包含时间线分组数据的响应对象
 */
export async function getTimeline(viewMode = 'day') {
  const response = await apiClient.get('/timeline', { params: { view_mode: viewMode } });
  return response.data;
}
