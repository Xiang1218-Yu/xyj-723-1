/**
 * 碎片相关路由：CRUD、聚合 meta、灵感碰撞
 */
import { Router, type Request, type Response } from 'express'
import {
  listFragments,
  getFragmentById,
  createFragment,
  updateFragment,
  deleteFragment,
  getMeta,
  pickRandomPair,
} from '../services/fragmentService.js'
import { generateHint } from '../services/hintGenerator.js'
import type {
  FragmentQuery,
  ColorName,
  TimeRange,
  FragmentInput,
  ApiResponse,
  Fragment,
  CollideResult,
  MetaInfo,
} from '../types.js'

const router = Router()

// 合法颜色集合，用于查询参数校验
const VALID_COLORS: ColorName[] = [
  'red',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'cyan',
  'gray',
]
const VALID_RANGES: TimeRange[] = ['all', 'today', 'week', 'month']

/**
 * 从请求中解析查询条件
 */
function parseQuery(req: Request): FragmentQuery {
  // 颜色：支持 ?color=red&color=blue 或 ?colors=red,blue
  let colors: ColorName[] = []
  const colorParam = req.query.color
  if (Array.isArray(colorParam)) {
    colors = colorParam.filter((c): c is ColorName =>
      VALID_COLORS.includes(c as ColorName),
    )
  } else if (typeof colorParam === 'string') {
    colors = colorParam
      .split(',')
      .map((c) => c.trim())
      .filter((c): c is ColorName => VALID_COLORS.includes(c as ColorName))
  }

  const tag =
    typeof req.query.tag === 'string' ? req.query.tag.trim() : undefined
  const rangeInput =
    typeof req.query.range === 'string' ? req.query.range.trim() : 'all'
  const range: TimeRange = VALID_RANGES.includes(rangeInput as TimeRange)
    ? (rangeInput as TimeRange)
    : 'all'
  const keyword =
    typeof req.query.keyword === 'string'
      ? req.query.keyword.trim()
      : undefined

  return { colors, tag, range, keyword }
}

/**
 * 统一返回成功
 */
function ok<T>(res: Response, data: T, status = 200): void {
  const body: ApiResponse<T> = { ok: true, data }
  res.status(status).json(body)
}

/**
 * 统一返回失败
 */
function fail(res: Response, error: string, status = 400): void {
  const body: ApiResponse = { ok: false, error }
  res.status(status).json(body)
}

/**
 * GET /api/fragments
 * 列出碎片，支持多维筛选
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const query = parseQuery(req)
    const { list, total } = await listFragments(query)
    ok(res, { list, total, query })
  } catch (err) {
    fail(res, (err as Error).message, 500)
  }
})

/**
 * GET /api/fragments/meta
 * 聚合元信息（标签云、颜色统计、时间分布）
 * 注意：要放在 /:id 之前，避免被当成 id 解析
 */
router.get('/meta', async (_req: Request, res: Response) => {
  try {
    const meta: MetaInfo = await getMeta()
    ok(res, meta)
  } catch (err) {
    fail(res, (err as Error).message, 500)
  }
})

/**
 * POST /api/fragments/collide
 * 灵感碰撞：随机抽取两张并生成提示语
 * Body 可传筛选条件
 */
router.post('/collide', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Partial<FragmentQuery>
    const query: FragmentQuery = {
      colors: Array.isArray(body.colors)
        ? body.colors.filter((c): c is ColorName =>
            VALID_COLORS.includes(c as ColorName),
          )
        : undefined,
      tag: typeof body.tag === 'string' ? body.tag.trim() : undefined,
      range:
        body.range && VALID_RANGES.includes(body.range as TimeRange)
          ? (body.range as TimeRange)
          : 'all',
      keyword:
        typeof body.keyword === 'string' ? body.keyword.trim() : undefined,
    }
    const pair = await pickRandomPair(query)
    if (!pair) {
      return fail(res, '碎片数量不足 2 张，无法碰撞。先多记录一些灵感吧！', 400)
    }
    const hint = generateHint(pair[0], pair[1])
    const result: CollideResult = { pair, hint }
    ok(res, result)
  } catch (err) {
    fail(res, (err as Error).message, 500)
  }
})

/**
 * GET /api/fragments/:id
 * 获取单个碎片
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const fragment = await getFragmentById(req.params.id)
    if (!fragment) return fail(res, '碎片不存在', 404)
    ok(res, fragment)
  } catch (err) {
    fail(res, (err as Error).message, 500)
  }
})

/**
 * POST /api/fragments
 * 创建碎片
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const input = req.body as FragmentInput
    const fragment: Fragment = await createFragment(input)
    ok(res, fragment, 201)
  } catch (err) {
    fail(res, (err as Error).message, 400)
  }
})

/**
 * PUT /api/fragments/:id
 * 更新碎片
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const updated = await updateFragment(req.params.id, req.body ?? {})
    if (!updated) return fail(res, '碎片不存在', 404)
    ok(res, updated)
  } catch (err) {
    fail(res, (err as Error).message, 400)
  }
})

/**
 * DELETE /api/fragments/:id
 * 删除碎片
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const success = await deleteFragment(req.params.id)
    if (!success) return fail(res, '碎片不存在', 404)
    ok(res, { id: req.params.id, deleted: true })
  } catch (err) {
    fail(res, (err as Error).message, 500)
  }
})

export default router
