// Real-click interaction tests for MathLabView (Eq/SortDemo/ReviewDemo independent-detection gates).
// Plain Node + dom-shim + React 19 createRoot. Run: node test-mathlab-interaction.mjs
import assert from 'node:assert/strict'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installDOM, click } from './dom-shim.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
process.env.NODE_ENV = 'development'
const dom = installDOM()

const React = (await import('../node_modules/react/index.js')).default
const { act } = React
const { createRoot } = (await import('../node_modules/react-dom/client.js')).default
const { createServer } = await import('../node_modules/vite/dist/node/index.js')

const server = await createServer({
  root: HERE, configFile: false, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true },
  ssr: { external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
})

const { MathLabView } = await server.ssrLoadModule('/src/MathLab.tsx')
const { getMathLab, resetMathLab } = await server.ssrLoadModule('/src/progress.ts')

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
const q = (root, sel) => root.querySelector(sel)
const qa = (root, sel) => [...root.querySelectorAll(sel)]
const btnByText = (root, text, exact = true) => {
  const hits = qa(root, 'button').filter((b) => {
    const t = norm(b.textContent)
    return exact ? t === text : t.includes(text)
  })
  assert.equal(hits.length, 1, `expected one button "${text}", got ${hits.map((b) => norm(b.textContent)).join(' | ')}`)
  return hits[0]
}
const tap = async (el) => { await act(async () => { click(el) }); await act(async () => { await new Promise((r) => setTimeout(r, 0)) }) }

async function withMount(unit, fn) {
  globalThis.localStorage.clear()
  resetMathLab()
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => { root.render(React.createElement(MathLabView, { initialUnit: unit, onBack: () => {}, onChange: () => {} })) })
  try {
    await fn(container)
  } finally {
    await act(async () => { root.unmount() })
    container.remove()
    await new Promise((r) => setTimeout(r, 0))
  }
}

const RED = ['🍎', '🍅', '🔴', '🟥']
async function placeAll(container, mode) {
  while (q(container, '.ml-card')) {
    const card = q(container, '.ml-card')
    const label = norm(card.textContent)
    await tap(card)
    const bins = qa(container, '.ml-bin-drop')
    const wantRed = mode === 'wrong' ? true : RED.includes(label)
    const bin = bins.find((b) => (wantRed ? norm(b.textContent).startsWith('红') : norm(b.textContent).startsWith('蓝')))
    assert.ok(bin, `bin not found for ${label}`)
    await tap(bin)
  }
}

async function answerEq(container, value, { clearFirst = false } = {}) {
  if (clearFirst) await tap(btnByText(container, '清空'))
  for (const ch of String(value)) {
    const key = qa(container, '.numpad-key').find((b) => norm(b.textContent) === ch)
    assert.ok(key, `numpad key ${ch} not found`)
    await tap(key)
  }
  await tap(btnByText(container, '检查算式'))
}

// 1) SortDemo: all cards placed into the wrong bin; solving 8 first try must NOT mark checked
await withMount(1, async (container) => {
  await placeAll(container, 'wrong')
  await answerEq(container, 8)
  assert.notEqual(getMathLab().units['1'], 'checked', '分类错误时答对方程不能算已检测')
})

// 2) Eq first-try correct after all-correct sort → checked
await withMount(1, async (container) => {
  await placeAll(container, 'right')
  assert.equal(getMathLab().units['1'], 'practiced')
  await answerEq(container, 8)
  assert.equal(getMathLab().units['1'], 'checked', '分类正确且首答方程正确才已检测')
})

// 3) Eq wrong first, hint then correct → remains practiced, never checked
await withMount(1, async (container) => {
  await placeAll(container, 'right')
  await answerEq(container, 7)
  await answerEq(container, 8, { clearFirst: true })
  assert.equal(getMathLab().units['1'], 'practiced', '提示后答对不能升级为已检测')
})

const reviewAns = [0, 1, 0, 0] // matches REVIEW_QS in MathLab.tsx
async function pickReview(container, picks) {
  for (let i = 0; i < picks.length; i++) {
    const opts = qa(container, '.ml-option')
    assert.equal(opts.length, 3)
    await tap(opts[picks[i]])
    if (i < picks.length - 1) await tap(btnByText(container, '下一题 →'))
  }
}

// 4) ReviewDemo: first answer wrong, then loop correct → only practiced, not checked
await withMount(8, async (container) => {
  await pickReview(container, [1, 1, 0, 0])
  assert.equal(getMathLab().units['8'], 'practiced', '首答有一题错误只能算已体验')
  await tap(btnByText(container, '下一题 →'))
  // 回到第 1 题：首答记录已锁定，不能重新选择来补成 checked
  const opts = qa(container, '.ml-option')
  await tap(opts[0])
  await tap(btnByText(container, '下一题 →'))
  await tap(btnByText(container, '下一题 →'))
  await tap(btnByText(container, '下一题 →'))
  assert.equal(getMathLab().units['8'], 'practiced', '循环重答不能补成已检测')
})

// 5) ReviewDemo: all four first picks correct → checked
await withMount(8, async (container) => {
  await pickReview(container, reviewAns)
  assert.equal(getMathLab().units['8'], 'checked', '4 题首答全对才已检测')
})

console.log('test-mathlab-interaction: 全部通过')
process.exit(0)
