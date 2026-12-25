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
  // 4) 课时讲解：回忆模式必须把讲解内容全部收起
  const { ExplainPanel } = await server.ssrLoadModule('/src/LessonExplain.tsx')
  const sampleLesson = {
    id: 'm99', subject: 'math', order: 0, unitNo: 1, unit: '测试单元', no: '1', title: '测试课',
    intro: 'INTRO_UNIQUE_密文', story: ['STORY_UNIQUE_密文'],
    explain: [{ kind: 'why', title: 'WHY_UNIQUE_密文', text: 'EXPLAIN_UNIQUE_密文' }],
    hands: { type: 'pick', prompt: 'x', options: ['a'], answer: 0 },
    quiz: [], tip: 'TIP_UNIQUE_密文',
  }
  const noop = () => {}
  const recallHtml = renderToStaticMarkup(
    React.createElement(ExplainPanel, { lesson: sampleLesson, recallMode: true, onStartRecall: noop, onReopen: noop, onNext: noop, onOpenLab: noop }),
  )
  assert.ok(recallHtml.includes('讲解先收起来啦'), '回忆模式显示提示')
  assert.ok(recallHtml.includes('重新打开讲解'), '回忆模式有重新打开讲解')
  assert.ok(recallHtml.includes('我试着讲过了，去动手'), '回忆模式有去动手按钮')
  assert.ok(recallHtml.includes('写几个关键词'), '回忆模式提供可选关键词记录')
  for (const hidden of ['INTRO_UNIQUE_密文', 'STORY_UNIQUE_密文', 'WHY_UNIQUE_密文', 'EXPLAIN_UNIQUE_密文', 'TIP_UNIQUE_密文', 'eblock', 'intro-card', 'panel explain']) {
    assert.ok(!recallHtml.includes(hidden), '回忆模式不得渲染讲解内容: ' + hidden)
  }
  const explainHtml = renderToStaticMarkup(
    React.createElement(ExplainPanel, { lesson: sampleLesson, recallMode: false, onStartRecall: noop, onReopen: noop, onNext: noop, onOpenLab: noop }),
  )
  assert.ok(explainHtml.includes('INTRO_UNIQUE_密文') && explainHtml.includes('TIP_UNIQUE_密文'), '正常模式仍显示讲解')
  assert.ok(explainHtml.includes('合上讲解，试着说给自己听'), '正常模式有回忆入口')
  assert.ok(!explainHtml.includes('讲解先收起来啦'), '正常模式不显示回忆面板')

  console.log('V1.5 渲染校验通过 ✓')
} finally {
  await server.close()
}
