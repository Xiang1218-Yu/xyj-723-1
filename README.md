# 碎片灵感板

一个用来快速记录 **文字 / 链接 / 图片** 碎片的全栈 Web 应用。前端 Vue 3（Vite 工程化 + 单文件组件）瀑布流展示，后端 Node（Express），**不使用数据库**，数据以本地 JSON 文件持久化。

## 功能特性

- 📝 三种碎片类型：文字、链接、图片（支持本地图片上传）
- ✏️ 完整增删改查：支持对已有碎片进行**编辑修改**
- 🧱 **真实瀑布流**：基于「最短列优先」算法 + 绝对定位实现横向填充，非 CSS column 纵向切分
- 🔍 多维度筛选：颜色 / 标签 / 类型 / 关键字 / 时间线排序
- 🎲 **灵感碰撞实验室**：随机抽取 2~3 条碎片，拼接合成一条全新灵感，可再次碰撞并一键保存为新碎片
- 💾 无数据库：数据存于 `data/fragments.json`，图片存于 `uploads/`

## 技术栈

- 后端：Node.js + Express + Multer（图片上传），JSON 文件存储
- 前端：Vite + Vue 3 单文件组件（SFC），组件化 + 服务层分离

## 快速开始

首次运行需先构建前端，再启动后端：

```bash
# 1. 安装后端依赖
npm install

# 2. 安装并构建前端（产物输出到 client/dist）
npm run build

# 3. 启动服务
npm start
```

启动后访问 http://localhost:3000

### 前后端分离开发

前端热更新开发（Vite 开发服务器，自动代理 API 到后端）：

```bash
# 终端 1：启动后端
npm run dev

# 终端 2：启动前端开发服务器（http://localhost:5173）
npm run client:dev
```

## 目录结构

```
├── server.js                    # 后端服务：REST API + 静态托管前端构建产物
├── package.json                 # 后端依赖与脚本
├── data/
│   └── fragments.json           # 碎片数据（自动创建）
├── uploads/                     # 上传的图片（自动创建）
└── client/                      # 前端工程（Vite + Vue SFC）
    ├── package.json
    ├── vite.config.js           # Vite 配置（含 API 代理）
    ├── index.html
    ├── dist/                    # 构建产物（由 npm run build 生成）
    └── src/
        ├── main.js              # 应用入口
        ├── App.vue              # 根组件：状态编排
        ├── components/
        │   ├── FilterBar.vue    # 多维度筛选栏
        │   ├── MasonryBoard.vue # 真实瀑布流布局（最短列算法）
        │   ├── FragmentCard.vue # 单张碎片卡片
        │   ├── FragmentEditor.vue # 新建/编辑弹窗
        │   └── CollisionLab.vue # 灵感碰撞实验室
        ├── services/
        │   └── fragmentApi.js   # API 服务封装
        ├── utils/
        │   └── format.js        # 格式化工具
        └── styles/
            └── global.css       # 全局样式
```

## API 说明

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/fragments` | 获取碎片列表，支持 `color`/`tag`/`type`/`keyword`/`startTime`/`endTime` 查询参数 |
| POST | `/api/fragments` | 新建碎片 |
| PUT | `/api/fragments/:id` | 编辑更新碎片（仅更新传入字段，记录 `updatedAt`） |
| DELETE | `/api/fragments/:id` | 删除碎片 |
| POST | `/api/upload` | 上传图片，返回 `imageUrl` |
| GET | `/api/meta` | 获取所有已用的颜色与标签，供筛选器渲染 |
