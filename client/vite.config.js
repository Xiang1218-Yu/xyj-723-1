import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

/**
 * Vite 构建配置
 * - 使用官方 Vue 插件以支持单文件组件（.vue）
 * - 开发服务器将 /api 与 /uploads 代理到后端 Express（3000 端口），
 *   避免前后端分离开发时的跨域问题
 */
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000'
    }
  },
  build: {
    // 构建产物输出到 client/dist，供后端 Express 静态托管
    outDir: 'dist'
  }
});
