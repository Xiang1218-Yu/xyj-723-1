import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10000
});

// 获取所有碎片（支持筛选参数）
export async function getFragments(params = {}) {
  const response = await apiClient.get('/fragments', { params });
  return response.data;
}

// 获取所有标签
export async function getTags() {
  const response = await apiClient.get('/tags');
  return response.data;
}

// 获取所有颜色
export async function getColors() {
  const response = await apiClient.get('/colors');
  return response.data;
}

// 创建新碎片
export async function createFragment(fragmentData) {
  const response = await apiClient.post('/fragments', fragmentData);
  return response.data;
}

// 更新碎片
export async function updateFragment(id, fragmentData) {
  const response = await apiClient.put(`/fragments/${id}`, fragmentData);
  return response.data;
}

// 删除碎片
export async function deleteFragment(id) {
  const response = await apiClient.delete(`/fragments/${id}`);
  return response.data;
}

// 上传图片
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
}

// 获取随机碎片组合（灵感碰撞）
export async function getInspiration(count = 3) {
  const response = await apiClient.get('/inspire', { params: { count } });
  return response.data;
}

// 获取时间线数据
export async function getTimeline() {
  const response = await apiClient.get('/timeline');
  return response.data;
}
