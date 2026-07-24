# 碎片灵感板

一个用来快速记录 **文字 / 链接 / 图片** 碎片的全栈 Web 应用。前端 Vue 3 瀑布流展示，后端 Node（Express），**不使用数据库**，数据以本地 JSON 文件持久化。

## 功能特性

- 📝 三种碎片类型：文字、链接、图片（支持本地图片上传）
- 🧱 Vue 瀑布流展示，卡片按颜色描边区分
- 🔍 多维度筛选：颜色 / 标签 / 类型 / 关键字 / 时间线排序
- 🎲 灵感碰撞：随机抽取两条碎片组合，激发新想法
- 💾 无数据库：数据存于 `data/fragments.json`，图片存于 `uploads/`

## 技术栈

- 后端：Node.js + Express + Multer（图片上传），JSON 文件存储
- 前端：Vue 3（CDN 引入，零构建）+ 原生 CSS 多列瀑布流

## 快速开始

```bash
npm install
npm start
```

启动后访问 http://localhost:3000

开发模式（文件变更自动重启）：

```bash
npm run dev
```

## 目录结构

```
├── server.js            # 后端服务：API + 静态托管
├── package.json
├── data/
│   └── fragments.json   # 碎片数据（自动创建）
├── uploads/             # 上传的图片（自动创建）
└── public/              # 前端资源
    ├── index.html
    ├── app.js
    └── style.css
```

## API 说明

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/fragments` | 获取碎片列表，支持 `color`/`tag`/`type`/`keyword`/`startTime`/`endTime` 查询参数 |
| POST | `/api/fragments` | 新建碎片 |
| DELETE | `/api/fragments/:id` | 删除碎片 |
| POST | `/api/upload` | 上传图片，返回 `imageUrl` |
| GET | `/api/meta` | 获取所有已用的颜色与标签，供筛选器渲染 |
