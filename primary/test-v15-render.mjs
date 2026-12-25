// V1.5 作答区渲染校验：用 Vite SSR 渲染 Stem / TapAnswer，确认空位编号、答案着色类名与标签结构。
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from '../node_modules/vite/dist/node/index.js'
import React from '../node_modules/react/index.js'
import { renderToStaticMarkup } from '../node_modules/react-dom/server.node.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const server = await createServer({
  root: HERE,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
  ssr: { external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
})

try {
  const { Stem } = await server.ssrLoadModule('/src/Stem.tsx')

  // 1) 题干空位编号：只有「□」编号；「（　）里」「○里」是说明语，按原样输出
  const stem = renderToStaticMarkup(
    React.createElement(Stem, { text: '（　）里最大能填几？ 7×□=42，○里填几？' }),
  )
  assert.equal((stem.match(/blank-slot/g) || []).length, 1, '应渲染 1 个空位')
  assert.ok(stem.includes('blank-box'))
  assert.ok(stem.includes('blank-no">1<'))
  assert.ok(!stem.includes('blank-paren'), '括号后接「里」不编号')
  // 「○里」不编号
  const stem2 = renderToStaticMarkup(React.createElement(Stem, { text: '在○里填上合适的数' }))
  assert.equal((stem2.match(/blank-slot/g) || []).length, 0, '○里 是说明语不编号')
  // 独立的「○」或「□」编号
  const stem2b = renderToStaticMarkup(React.createElement(Stem, { text: '○ 里填数' }))
  assert.equal((stem2b.match(/blank-slot/g) || []).length, 1, '独立 ○ 是空位')
  const stem2c = renderToStaticMarkup(React.createElement(Stem, { text: '括号（　）填数' }))
  assert.equal((stem2c.match(/blank-slot/g) || []).length, 1, '括号后接「填」是空位')

  // 2) 题干无空位时原样输出
  const stem3 = renderToStaticMarkup(React.createElement(Stem, { text: '一共有多少只小蝌蚪？' }))
  assert.ok(stem3.includes('一共有多少只小蝌蚪？'), '无空位题干原样输出')
  assert.ok(!stem3.includes('blank-slot'), '无空位不编号')

  // 3) 多空作答区：答案/标签类名
  const { TapFill } = await server.ssrLoadModule('/src/TapAnswer.tsx')
  const html = renderToStaticMarkup(
    React.createElement(TapFill, {
      answers: [['3', '三'], ['12']],
      value: [],
      onChange: () => {},
    }),
  )
  assert.ok(html.includes('tap-blank-no'), '应输出空号标签')
  assert.ok(html.includes('unanswered'), '未作答应带 unanswered 类')
  assert.ok(html.includes('tap-display-label'), '数字键盘应有独立标签')
  console.log('V1.5 渲染校验通过 ✓')
} finally {
  await server.close()
}
