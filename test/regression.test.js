/**
 * 回归测试脚本
 * 覆盖：数据校验（必填/格式/边界）、正常增删改查、图片上传类型限制。
 * 直接对运行中的后端（localhost:3000）发起真实 HTTP 请求。
 */

const BASE = 'http://localhost:3000';
let passed = 0;
let failed = 0;
const createdIds = [];

/**
 * 单条断言
 */
function assert(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ✅ ${name}`);
  } else {
    failed++;
    console.log(`  ❌ ${name} ${detail}`);
  }
}

/**
 * 发送 JSON 请求
 */
async function req(method, url, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${url}`, options);
  let json = null;
  try {
    json = await res.json();
  } catch {
    // 非 JSON 响应
  }
  return { status: res.status, json };
}

async function run() {
  console.log('\n=== 1. 新建校验（应全部被拒 400）===');
  assert('缺少 type 被拒', (await req('POST', '/api/fragments', { content: 'x' })).status === 400);
  assert('非法 type 被拒', (await req('POST', '/api/fragments', { type: 'video', content: 'x' })).status === 400);
  assert('文字内容为空被拒', (await req('POST', '/api/fragments', { type: 'text', content: '   ' })).status === 400);
  assert('文字缺少 content 被拒', (await req('POST', '/api/fragments', { type: 'text' })).status === 400);
  assert('链接非法 URL 被拒', (await req('POST', '/api/fragments', { type: 'link', content: 'not-a-url' })).status === 400);
  assert('链接 javascript 协议被拒', (await req('POST', '/api/fragments', { type: 'link', content: 'javascript:alert(1)' })).status === 400);
  assert('图片缺少 imageUrl 被拒', (await req('POST', '/api/fragments', { type: 'image' })).status === 400);
  assert('非法颜色被拒', (await req('POST', '/api/fragments', { type: 'text', content: 'x', color: 'red' })).status === 400);
  assert('tags 非数组被拒', (await req('POST', '/api/fragments', { type: 'text', content: 'x', tags: 'a,b' })).status === 400);
  assert('tags 含非字符串被拒', (await req('POST', '/api/fragments', { type: 'text', content: 'x', tags: [1, 2] })).status === 400);
  assert('超长内容被拒', (await req('POST', '/api/fragments', { type: 'text', content: 'a'.repeat(5001) })).status === 400);
  assert('标签数量超限被拒', (await req('POST', '/api/fragments', { type: 'text', content: 'x', tags: Array.from({ length: 21 }, (_, i) => 't' + i) })).status === 400);

  console.log('\n=== 2. 合法新建（应 201）===');
  const r1 = await req('POST', '/api/fragments', { type: 'text', content: '  文字碎片  ', color: '#abc', tags: ['a', 'a', ' b '] });
  assert('文字碎片创建成功', r1.status === 201, `status=${r1.status}`);
  assert('content 已 trim', r1.json?.content === '文字碎片', `content=${r1.json?.content}`);
  assert('tags 去重并 trim', JSON.stringify(r1.json?.tags) === JSON.stringify(['a', 'b']), JSON.stringify(r1.json?.tags));
  if (r1.json?.id) createdIds.push(r1.json.id);

  const r2 = await req('POST', '/api/fragments', { type: 'link', content: 'https://vuejs.org' });
  assert('合法链接创建成功', r2.status === 201);
  if (r2.json?.id) createdIds.push(r2.json.id);

  const r3 = await req('POST', '/api/fragments', { type: 'image', imageUrl: '/uploads/x.png' });
  assert('图片碎片创建成功', r3.status === 201);
  if (r3.json?.id) createdIds.push(r3.json.id);

  console.log('\n=== 3. 更新校验 ===');
  const editId = createdIds[0];
  assert('更新非法颜色被拒', (await req('PUT', `/api/fragments/${editId}`, { color: 'blue' })).status === 400);
  assert('更新为空文字被拒', (await req('PUT', `/api/fragments/${editId}`, { content: '  ' })).status === 400);
  assert('更新非法 type 被拒', (await req('PUT', `/api/fragments/${editId}`, { type: 'xxx' })).status === 400);
  assert('更新不存在 ID 返回 404', (await req('PUT', '/api/fragments/nonexistent', { content: 'x' })).status === 404);
  const upd = await req('PUT', `/api/fragments/${editId}`, { content: '已更新内容' });
  assert('合法更新成功', upd.status === 200 && upd.json?.content === '已更新内容');
  assert('更新记录 updatedAt', typeof upd.json?.updatedAt === 'number');

  console.log('\n=== 4. 查询与筛选 ===');
  const list = await req('GET', '/api/fragments');
  assert('列表返回数组', Array.isArray(list.json));
  const byType = await req('GET', '/api/fragments?type=link');
  assert('按类型筛选生效', byType.json.every((f) => f.type === 'link'));
  const meta = await req('GET', '/api/meta');
  assert('meta 返回 colors/tags', Array.isArray(meta.json?.colors) && Array.isArray(meta.json?.tags));

  console.log('\n=== 5. 图片上传类型限制 ===');
  // 上传一个伪装成图片的文本文件（mimetype text/plain），应被拒
  const badForm = new FormData();
  badForm.append('image', new Blob(['hello'], { type: 'text/plain' }), 'evil.txt');
  const badUpload = await fetch(`${BASE}/api/upload`, { method: 'POST', body: badForm });
  assert('非图片类型上传被拒 400', badUpload.status === 400, `status=${badUpload.status}`);

  // 上传合法 png
  const okForm = new FormData();
  okForm.append('image', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'ok.png');
  const okUpload = await fetch(`${BASE}/api/upload`, { method: 'POST', body: okForm });
  const okJson = await okUpload.json();
  assert('合法 png 上传成功', okUpload.status === 200 && okJson.imageUrl?.startsWith('/uploads/'));

  console.log('\n=== 6. 删除（清理测试数据）===');
  for (const id of createdIds) {
    const del = await req('DELETE', `/api/fragments/${id}`);
    assert(`删除 ${id}`, del.status === 200);
  }
  assert('删除不存在 ID 返回 404', (await req('DELETE', '/api/fragments/nope')).status === 404);

  console.log(`\n=== 结果：通过 ${passed}，失败 ${failed} ===`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('测试脚本异常：', err);
  process.exit(1);
});
