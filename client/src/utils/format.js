/**
 * 通用格式化工具函数
 */

/**
 * 将时间戳格式化为 YYYY-MM-DD HH:mm
 * @param {number} timestamp 毫秒时间戳
 * @returns {string} 格式化后的时间字符串
 */
export function formatDateTime(timestamp) {
  const dateObj = new Date(timestamp);
  const pad = (num) => String(num).padStart(2, '0');
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
}
