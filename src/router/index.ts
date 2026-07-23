import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'

// 路由配置：单页应用仅一个主页
const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage,
    },
    // 兜底：未匹配路由回到首页
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
