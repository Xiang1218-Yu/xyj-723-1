/**
 * Express 应用入口
 * - 注册全局中间件（CORS / JSON 解析 / 静态资源）
 * - 挂载 /api/fragments 路由
 * - 提供 /api/health 健康检查
 * - 统一错误处理与 404
 */
import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import fragmentRoutes from './routes/fragments.js'

// ESM 下获取 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 加载环境变量
dotenv.config()

const app: express.Application = express()

// 全局中间件
app.use(cors())
app.use(express.json({ limit: '20mb' })) // 图片 base64 可能较大
app.use(express.urlencoded({ extended: true, limit: '20mb' }))

// 静态资源：上传图片目录（如果以后支持磁盘上传）
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')))

/**
 * API 路由
 */
app.use('/api/fragments', fragmentRoutes)

/**
 * 健康检查
 */
app.use('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true, message: 'ok' })
})

/**
 * 错误处理中间件
 */
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[server error]', error)
  res.status(500).json({ ok: false, error: '服务器内部错误' })
})

/**
 * 404 处理
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'API not found' })
})

export default app
