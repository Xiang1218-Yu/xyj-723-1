/**
 * 碎片相关的 API 服务封装
 * 统一管理与后端 /api/fragments 的交互，屏蔽 fetch 细节。
 */

const BASE_URL = '/api';

/**
 * 统一的响应处理：非 2xx 抛出错误，2xx 返回 JSON
 * @param {Response} response fetch 响应对象
 */
async function handleResponse(response) {
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `请求失败：${response.status}`);
  }
  return response.json();
}

/**
 * 获取碎片列表，支持多维度筛选
 * @param {Object} filters 筛选条件 { keyword, type, color, tag }
 * @returns {Promise<Array>} 碎片数组
 */
export async function fetchFragments(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      query.append(key, value);
    }
  });
  const response = await fetch(`${BASE_URL}/fragments?${query.toString()}`);
  return handleResponse(response);
}

/**
 * 新建碎片
 * @param {Object} fragmentData 碎片数据
 * @returns {Promise<Object>} 新建后的碎片
 */
export async function createFragment(fragmentData) {
  const response = await fetch(`${BASE_URL}/fragments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fragmentData)
  });
  return handleResponse(response);
}

/**
 * 更新已有碎片
 * @param {string} fragmentId 碎片 ID
 * @param {Object} fragmentData 待更新的字段
 * @returns {Promise<Object>} 更新后的碎片
 */
export async function updateFragment(fragmentId, fragmentData) {
  const response = await fetch(`${BASE_URL}/fragments/${fragmentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fragmentData)
  });
  return handleResponse(response);
}

/**
 * 删除碎片
 * @param {string} fragmentId 碎片 ID
 */
export async function deleteFragment(fragmentId) {
  const response = await fetch(`${BASE_URL}/fragments/${fragmentId}`, {
    method: 'DELETE'
  });
  return handleResponse(response);
}

/**
 * 上传图片，返回可访问的 URL
 * @param {File} imageFile 图片文件
 * @returns {Promise<{imageUrl: string}>}
 */
export async function uploadImage(imageFile) {
  const formData = new FormData();
  formData.append('image', imageFile);
  const response = await fetch(`${BASE_URL}/upload`, {
    method: 'POST',
    body: formData
  });
  return handleResponse(response);
}

/**
 * 获取颜色 / 标签元数据
 * @returns {Promise<{colors: string[], tags: string[]}>}
 */
export async function fetchMeta() {
  const response = await fetch(`${BASE_URL}/meta`);
  return handleResponse(response);
}
