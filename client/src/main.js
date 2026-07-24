/**
 * 前端应用入口
 * 创建 Vue 应用实例并挂载根组件
 */
import { createApp } from 'vue';
import App from './App.vue';
import './styles/global.css';

createApp(App).mount('#app');
