// Real-click interaction tests for src/ChinesePractice.tsx (Recite, WritingGrid,
// Expand, ReadAloud, CnPracticeView). Plain Node + minimal DOM shim + React 19
// createRoot; no browser, jsdom or happy-dom required.
//
// Run from primary/:
//   node test-practice-interaction.mjs

import assert from 'node:assert/strict'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installDOM, click, typeInto, textOf } from './dom-shim.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const STORAGE_KEY = 'zj-primary-diag-v1'

process.env.NODE_ENV = 'development'
const dom = installDOM()

const React = (await import('../node_modules/react/index.js')).default
const { act } = React
const ReactDOMClient = (await import('../node_modules/react-dom/client.js')).default
const { createRoot } = ReactDOMClient
const { createServer } = await import('../node_modules/vite/dist/node/index.js')

const server = await createServer({
  root: HERE,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true },
  ssr: {
    external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  },
})

const practiceMod = await server.ssrLoadModule('/src/ChinesePractice.tsx')
const v1Mod = await server.ssrLoadModule('/src/v1Diag.ts')
const diagMod = await server.ssrLoadModule('/src/diagnosis.ts')
const {
  Recite,
  WritingGrid,
  Expand,
  ReadAloud,
  CnPracticeView,
  READ_TEXT,
  RECITE_TEXT,
} = practiceMod
const { getV1 } = v1Mod
const { resetLayer } = diagMod

// ---------- helpers ----------

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
const q = (root, sel) => root.querySelector(sel)
const qa = (root, sel) => [...root.querySelectorAll(sel)]

function btnIn(scope, text, { exact = true } = {}) {
  const all = qa(scope, 'button')
  const hits = all.filter((b) => {
    const t = norm(b.textContent)
    return exact ? t === text : t.includes(text)
  })
  assert.equal(
    hits.length,
    1,
    `expected exactly one button ${exact ? '=' : 'includes'} "${text}", found ${hits.length}; buttons: ${all.map((b) => norm(b.textContent)).join(' | ')}`,
  )
  return hits[0]
}

function tab(root, label) {
  const tabs = qa(root, '[role="tab"]')
  const hits = tabs.filter((t) => norm(t.textContent).includes(label))
  assert.equal(hits.length, 1, `expected one tab including "${label}", found ${hits.length}`)
  return hits[0]
}

async function tap(el) {
  let fired = false
  await act(async () => {
    fired = click(el)
  })
  return fired
}

async function tapBtn(root, label, opts) {
  return tap(btnIn(root, label, opts))
}

async function tapAsync(el) {
  await act(async () => {
    click(el)
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
  })
}

async function setText(el, value) {
  await act(async () => {
    typeInto(el, value)
  })
}

async function setTextAsync(el, value) {
  await act(async () => {
    typeInto(el, value)
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
  })
}

async function withMount(Component, props, fn) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(React.createElement(Component, props))
  })
  try {
    await fn({ container, root })
  } finally {
    await act(async () => {
      root.unmount()
    })
    container.remove()
    await new Promise((r) => setTimeout(r, 0))
  }
}

function practiceRecords() {
  return getV1().practice ?? []
}

function lastRecord() {
  const list = practiceRecords()
  assert.ok(list.length > 0, 'expected at least one saved practice record')
  return list[list.length - 1]
}

function rawPractice() {
  const raw = localStorage.getItem(STORAGE_KEY)
  assert.ok(raw, `expected localStorage["${STORAGE_KEY}"] to exist`)
  const parsed = JSON.parse(raw)
  assert.ok(parsed && parsed.v1 && Array.isArray(parsed.v1.practice), 'expected raw layer.v1.practice array')
  return parsed.v1.practice
}

function assertStatus(container, expected) {
  const el = q(container, '[role="status"]')
  assert.ok(el, `expected status element, text: ${norm(container.textContent).slice(0, 200)}`)
  assert.ok(norm(el.textContent).includes(expected), `expected status to include "${expected}", got: ${norm(el.textContent)}`)
}

function stepBtn(container, label) {
  const group = q(container, '[aria-label="写字步骤"]')
  assert.ok(group, 'expected 写字步骤 group')
  return btnIn(group, label)
}

function reviewRow(container, dimLabel) {
  const rows = qa(container, '.cn-review-row')
  const row = rows.find((r) => norm(r.querySelector('.cn-review-label').textContent).startsWith(dimLabel))
  assert.ok(row, `expected review row for ${dimLabel}, rows: ${rows.map((r) => norm(r.textContent)).join(' | ')}`)
  return row
}

const results = []
async function test(name, fn) {
  resetLayer()
  assert.equal(localStorage.getItem(STORAGE_KEY), null, 'storage should be empty before each test')
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`  ok  ${name}`)
  } catch (err) {
    results.push({ name, ok: false, err })
    console.error(`FAIL  ${name}\n${err && err.stack ? err.stack : err}`)
  }
}

// ---------- 1. Recite ----------

await test('Recite: 遮住原文→关键词/首句提示→检查态独立背禁用→保存含提示记录', async () => {
  let saved = 0
  await withMount(Recite, { onSaved: () => { saved++ } }, async ({ container }) => {
    // learn stage shows the textarea with the full text
    const ta = q(container, 'textarea[aria-label="背诵原文"]')
    assert.ok(ta, 'learn stage should show 背诵原文 textarea')
    assert.equal(ta.value, RECITE_TEXT)

    await tapBtn(container, '我读好了，遮住原文开始背')

    // recall stage: no textarea, no full-text node, cover shown, no hint yet
    assert.equal(qa(container, 'textarea').length, 0, 'recall stage must not render a textarea')
    assert.equal(qa(container, '[aria-label="背诵原文"]').length, 0, 'recall stage must not render original text node')
    assert.equal(qa(container, '.cn-recite-hint').length, 0, 'no hint before clicking hint buttons')
    assert.equal(qa(container, '.cn-recite-cover').length, 1)
    const recallText = container.textContent
    for (const sentence of ['一片片黄叶从树上落下来', '一会儿排成个', '天气凉了']) {
      assert.ok(!recallText.includes(sentence), `recall stage leaked original text: ${sentence}`)
    }

    // keyword hint appears only on click and does not leak full sentences
    await tapBtn(container, '看关键词提示')
    const kwHint = q(container, '.cn-recite-hint')
    assert.ok(kwHint, 'keyword hint should appear after clicking')
    const kwText = kwHint.textContent
    assert.ok(kwText.includes('关键词提示'), `keyword hint text: ${kwText}`)
    assert.ok(kwText.includes('一片片黄…'), `keyword hint should contain truncated keyword: ${kwText}`)
    for (const sentence of ['一片片黄叶从树上落下来', '一会儿排成个']) {
      assert.ok(!kwText.includes(sentence), `keyword hint leaked full sentence: ${sentence}`)
    }
    assert.equal(btnIn(container, '看关键词提示').getAttribute('aria-pressed'), 'true')
    assert.ok(norm(q(container, '.cn-recite-used').textContent).includes('关键词提示'))

    // first-line hint
    await tapBtn(container, '看首句提示')
    const flText = q(container, '.cn-recite-hint').textContent
    assert.ok(flText.includes('秋天来了，天气凉了。'), `first-line hint should include first sentence: ${flText}`)
    assert.ok(!flText.includes('一片片黄叶'), 'first-line hint must not leak second sentence')
    assert.equal(btnIn(container, '看首句提示').getAttribute('aria-pressed'), 'true')
    assert.equal(btnIn(container, '看关键词提示').getAttribute('aria-pressed'), 'false')
    assert.ok(norm(q(container, '.cn-recite-used').textContent).includes('首句提示'))

    // collapse hint, used-hint marker remains
    await tapBtn(container, '收起提示')
    assert.equal(qa(container, '.cn-recite-hint').length, 0, 'hint should be collapsed')
    assert.ok(q(container, '.cn-recite-used'), 'used-hint marker should remain after collapsing')

    // check stage
    await tapBtn(container, '背完了，请家长检查')
    const original = q(container, '[aria-label="背诵原文"]')
    assert.ok(original, 'check stage should show original text')
    assert.ok(original.textContent.includes('一片片黄叶从树上落下来'))
    const verdictGroup = q(container, '[aria-label="家长背诵评价"]')
    const independent = btnIn(verdictGroup, '能独立背下来')
    const partial = btnIn(verdictGroup, '基本能背，有遗漏')
    const needHint = btnIn(verdictGroup, '需要提示再背')
    assert.equal(independent.disabled, true, '独立背 must be disabled after using hints')
    assert.ok(independent.getAttribute('title').includes('用了提示'))
    assert.equal(partial.disabled, false)
    assert.equal(needHint.disabled, false)

    // clicking the disabled button must not save
    const fired = await tap(independent)
    assert.equal(fired, false, 'click on disabled button should not dispatch')
    assert.equal(practiceRecords().length, 0, 'disabled verdict must not save')
    assert.equal(q(container, '[role="status"]'), null)

    // parent note + partial verdict
    const note = q(container, '#cn-recite-note')
    assert.ok(note, 'expected note input #cn-recite-note')
    await setText(note, '第二句漏了「一会儿」')
    await tap(partial)

    assert.equal(saved, 1)
    assert.equal(practiceRecords().length, 1)
    const rec = lastRecord()
    assert.equal(rec.type, 'recite')
    assert.equal(rec.result, 'again')
    assert.equal(rec.detailedResult, 'partial')
    assert.equal(rec.hintLevel, 'first-line')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, '第二句漏了「一会儿」')
    assert.equal(rec.text, RECITE_TEXT.slice(0, 300))
    assertStatus(container, '基本能背，有遗漏')
    for (const b of [independent, partial, needHint]) assert.equal(b.disabled, true, 'verdict buttons disabled after save')
    assert.ok(btnIn(container, '换一篇再练'), '换一篇再练 appears after save')

    // raw localStorage carries the V1 record
    const rawRecs = rawPractice()
    assert.equal(rawRecs.length, 1)
    assert.equal(rawRecs[0].type, 'recite')
    assert.equal(rawRecs[0].hintLevel, 'first-line')
    assert.equal(rawRecs[0].detailedResult, 'partial')
    assert.ok(localStorage.getItem(STORAGE_KEY).includes('"type":"recite"'))
  })

  // 换一篇再练 returns to learn stage with full text and cleared state
  // (re-open a fresh mounted instance to assert state reset through the real button)
  await withMount(Recite, {}, async ({ container }) => {
    await tapBtn(container, '我读好了，遮住原文开始背')
    await tapBtn(container, '背完了，请家长检查')
    await tapBtn(container, '能独立背下来')
    await tapBtn(container, '换一篇再练')
    const ta = q(container, 'textarea[aria-label="背诵原文"]')
    assert.ok(ta, '换一篇再练 should return to learn stage')
    assert.equal(ta.value, RECITE_TEXT)
    assert.equal(qa(container, '.cn-recite-cover').length, 0)
  })
})

await test('Recite: 未用提示可独立背；再背一次重置；保存 good/hintLevel=none', async () => {
  let saved = 0
  await withMount(Recite, { onSaved: () => { saved++ } }, async ({ container }) => {
    await tapBtn(container, '我读好了，遮住原文开始背')
    assert.equal(qa(container, '.cn-recite-hint').length, 0)
    assert.equal(qa(container, '.cn-recite-used').length, 0)

    await tapBtn(container, '背完了，请家长检查')
    const verdictGroup = q(container, '[aria-label="家长背诵评价"]')
    assert.equal(btnIn(verdictGroup, '能独立背下来').disabled, false, '独立背 should be enabled without hints')

    // 再背一次 goes back to recall with a clean hint state
    await tapBtn(container, '再背一次')
    assert.equal(qa(container, '.cn-recite-cover').length, 1)
    assert.equal(qa(container, '.cn-recite-hint').length, 0)
    assert.equal(practiceRecords().length, 0)

    await tapBtn(container, '背完了，请家长检查')
    await tapBtn(q(container, '[aria-label="家长背诵评价"]'), '能独立背下来')

    assert.equal(saved, 1)
    const rec = lastRecord()
    assert.equal(rec.type, 'recite')
    assert.equal(rec.result, 'good')
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.hintLevel, 'none')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, undefined)
    assertStatus(container, '能独立背下来')
    assert.equal(qa(container, '[aria-label="家长背诵评价"] button').filter((b) => !b.disabled).length, 0)
    assert.ok(btnIn(container, '再背一次').disabled)
    assert.ok(btnIn(container, '换一篇再练'))
  })
})

await test('Recite: 重新看原文→回到学习态；需要提示再背保存 again', async () => {
  await withMount(Recite, {}, async ({ container }) => {
    await tapBtn(container, '我读好了，遮住原文开始背')
    await tapBtn(container, '重新看原文')
    const ta = q(container, 'textarea[aria-label="背诵原文"]')
    assert.ok(ta, '重新看原文 should return to learn stage')
    assert.equal(ta.value, RECITE_TEXT)

    await tapBtn(container, '我读好了，遮住原文开始背')
    await tapBtn(container, '背完了，请家长检查')
    await tapBtn(q(container, '[aria-label="家长背诵评价"]'), '需要提示再背')

    const rec = lastRecord()
    assert.equal(rec.type, 'recite')
    assert.equal(rec.result, 'again')
    assert.equal(rec.detailedResult, 'again')
    assert.equal(rec.hintLevel, 'none')
    assertStatus(container, '需要提示再背')
  })
})

// ---------- 2. WritingGrid ----------

await test('WritingGrid: 选字/取消/清空；四步切换；三项评价后保存 writingReview/detailedResult', async () => {
  let saved = 0
  await withMount(WritingGrid, { onSaved: () => { saved++ } }, async ({ container }) => {
    const selected = () => qa(container, '.tap-tile.on').map((b) => norm(b.textContent))
    const tile = (c) => qa(container, '.tap-tile').find((b) => norm(b.textContent) === c)

    // initial selection: 秋, observe step
    assert.deepEqual(selected(), ['秋'])
    assert.equal(tile('秋').getAttribute('aria-pressed'), 'true')
    assert.equal(qa(container, '.cn-char-block').length, 1)
    assert.ok(q(container, '[aria-label="范字 秋"]'), 'observe step shows 范字 秋')
    assert.ok(q(container, '.cn-worksheet[aria-label="田字格练习纸"]'))
    assert.equal(norm(q(container, '.cn-step.active').textContent), '① 观察范字')

    // select 天, deselect 秋, clear
    await tap(tile('天'))
    assert.deepEqual(selected(), ['秋', '天'])
    assert.equal(qa(container, '.cn-char-block').length, 2)

    await tap(tile('秋'))
    assert.deepEqual(selected(), ['天'])
    assert.equal(tile('秋').getAttribute('aria-pressed'), 'false')
    assert.equal(qa(container, '.cn-char-block').length, 1)

    await tapBtn(container, '清空')
    assert.deepEqual(selected(), [])
    assert.equal(qa(container, '.cn-char-block').length, 0)
    assert.ok(norm(container.textContent).includes('还没有选字'))
    assert.equal(qa(container, 'button').some((b) => norm(b.textContent) === '清空'), false, '清空 hidden when no chars')
    assert.equal(q(container, '.cn-worksheet'), null, 'worksheet hidden when no chars')

    // pick three chars again
    await tap(tile('天'))
    await tap(tile('叶'))
    await tap(tile('树'))
    assert.deepEqual(selected(), ['天', '叶', '树'])
    assert.equal(qa(container, '.cn-char-block').length, 3)
    assert.equal(qa(q(container, '.cn-char-blocks'), '[aria-label^="范字 "]').length, 3)
    assert.equal(qa(q(container, '.cn-worksheet'), '[aria-label^="范字 "]').length, 3)

    // observe → trace
    await tap(stepBtn(container, '② 描一描'))
    assert.ok(q(container, '[aria-label="描红范字"]'), 'trace grid present')
    assert.equal(qa(container, '.cn-tzg-trace').length, 3)
    assert.equal(norm(q(container, '.cn-step.active').textContent), '② 描一描')
    assert.equal(qa(container, '.cn-char-block').length, 0)

    // trace → write
    await tap(stepBtn(container, '③ 自己写'))
    assert.equal(qa(container, '.cn-tzg-blank').length, 3)
    assert.equal(norm(q(container, '.cn-step.active').textContent), '③ 自己写')
    assert.ok(q(container, '[aria-label="空白田字格"]'))

    // write → review
    await tap(stepBtn(container, '④ 家长评价'))
    assert.ok(q(container, '.cn-review'))
    const rows = qa(container, '.cn-review-row')
    assert.equal(rows.length, 3)
    assert.deepEqual(
      rows.map((r) => norm(r.querySelector('.cn-review-label').textContent).slice(0, 2)),
      ['结构', '笔画', '位置'],
    )
    const choices = qa(container, '.cn-choice')
    assert.equal(choices.length, 6)
    for (const c of choices) assert.equal(c.getAttribute('aria-pressed'), 'false')

    // guard: incomplete dims
    await tap(btnIn(reviewRow(container, '结构'), '做得好'))
    await tapBtn(container, '记录家长评价')
    assertStatus(container, '请家长分别评价结构、笔画、位置三项')
    assert.equal(practiceRecords().length, 0, 'must not save before all three dims are chosen')
    assert.equal(saved, 0)

    // complete dims: structure good, strokes good, position needs practice
    await tap(btnIn(reviewRow(container, '笔画'), '做得好'))
    await tap(btnIn(reviewRow(container, '位置'), '还需练习'))
    assert.equal(btnIn(reviewRow(container, '结构'), '做得好').getAttribute('aria-pressed'), 'true')
    assert.equal(btnIn(reviewRow(container, '笔画'), '做得好').getAttribute('aria-pressed'), 'true')
    assert.equal(btnIn(reviewRow(container, '位置'), '还需练习').getAttribute('aria-pressed'), 'true')
    assert.equal(btnIn(reviewRow(container, '位置'), '做得好').getAttribute('aria-pressed'), 'false')

    const note = q(container, '#cn-writing-note')
    await setText(note, '树的中间又写太宽')
    await tapBtn(container, '记录家长评价')

    assert.equal(saved, 1)
    const rec = lastRecord()
    assert.equal(rec.type, 'writing')
    assert.equal(rec.text, '天叶树')
    assert.deepEqual(rec.writingReview, { structure: true, strokes: true, position: false })
    assert.equal(rec.detailedResult, 'partial')
    assert.equal(rec.result, 'again')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, '树的中间又写太宽')
    assertStatus(container, '有做到的部分')
    assert.ok(btnIn(container, '记录家长评价').disabled)
    for (const c of qa(container, '.cn-choice')) assert.equal(c.disabled, true)

    const rawRecs = rawPractice()
    assert.equal(rawRecs.length, 1)
    assert.deepEqual(rawRecs[0].writingReview, { structure: true, strokes: true, position: false })
    assert.equal(rawRecs[0].detailedResult, 'partial')
  })
})

await test('WritingGrid: 三项全做得好→detailedResult=good', async () => {
  await withMount(WritingGrid, {}, async ({ container }) => {
    await tap(stepBtn(container, '④ 家长评价'))
    await tap(btnIn(reviewRow(container, '结构'), '做得好'))
    await tap(btnIn(reviewRow(container, '笔画'), '做得好'))
    await tap(btnIn(reviewRow(container, '位置'), '做得好'))
    await tapBtn(container, '记录家长评价')

    const rec = lastRecord()
    assert.equal(rec.type, 'writing')
    assert.equal(rec.text, '秋')
    assert.deepEqual(rec.writingReview, { structure: true, strokes: true, position: true })
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.result, 'good')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, undefined)
    assertStatus(container, '结构、笔画、位置都做得好')
  })
})

// ---------- 3. Expand ----------

await test('Expand: 三层次切换；模仿 guided；自己扩句 independent 保存孩子原句；造句 baseSentence 为空', async () => {
  let saved = 0
  await withMount(Expand, { onSaved: () => { saved++ } }, async ({ container }) => {
    const levelGroup = q(container, '[aria-label="扩句难度"]')
    const activeLevel = () => norm(q(levelGroup, '.ml-tab.active').textContent)

    // default: imitate
    assert.ok(activeLevel().includes('模仿扩句'))
    assert.equal(norm(q(container, '.cn-base').textContent), '小明写作业。')
    assert.equal(norm(q(container, '.cn-expanded').textContent), '→ 小明在书桌前认真地写作业。')

    await tapBtn(container, '在教室里')
    assert.equal(norm(q(container, '.cn-expanded').textContent), '→ 小明在教室里认真地写作业。')
    await tapBtn(container, '专心地')
    assert.equal(norm(q(container, '.cn-expanded').textContent), '→ 小明在教室里专心地写作业。')

    // guards: no result → no reviewed
    await tapBtn(container, '记录这句模仿扩句')
    assertStatus(container, '请家长听完后选一个评价')
    assert.equal(practiceRecords().length, 0)

    await tapBtn(q(container, '[aria-label="家长扩句评价"]'), '说清楚了')
    assert.equal(btnIn(q(container, '[aria-label="家长扩句评价"]'), '说清楚了').getAttribute('aria-pressed'), 'true')
    await tapBtn(container, '记录这句模仿扩句')
    assertStatus(container, '请先勾选「家长已听孩子说完（或已检查孩子写的句子）」，再保存')
    assert.equal(practiceRecords().length, 0)

    const checkbox = () => {
      const el = q(container, '.cn-check input[type="checkbox"]')
      assert.ok(el, 'expected parent review checkbox')
      return el
    }
    await tap(checkbox())
    assert.equal(checkbox().checked, true, 'checkbox should be checked after real click')
    await tapBtn(container, '记录这句模仿扩句')

    assert.equal(saved, 1)
    let rec = lastRecord()
    assert.equal(rec.type, 'expand')
    assert.equal(rec.mode, 'guided')
    assert.equal(rec.expandLevel, 'imitate')
    assert.equal(rec.baseSentence, '小明写作业。')
    assert.equal(rec.childSentence, '小明在教室里专心地写作业。')
    assert.equal(rec.text, '小明在教室里专心地写作业。')
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.result, 'good')
    assert.equal(rec.entryMode, undefined)
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, undefined)
    assertStatus(container, '已记录这句模仿扩句')
    assert.ok(btnIn(container, '记录这句模仿扩句').disabled)
    for (const b of qa(container, '[aria-label="家长扩句评价"] button')) assert.equal(b.disabled, true)
    assert.equal(checkbox().disabled, true)

    // switch to level 2: 自己扩句
    await tapBtn(levelGroup, '自己扩句', { exact: false })
    assert.ok(activeLevel().includes('自己扩句'))
    assert.equal(norm(q(container, '.cn-base').textContent), '小鸟唱歌。')
    assert.equal(qa(container, '.cn-expanded').length, 0)
    const entryGroup = q(container, '[aria-label="录入方式"]')
    assert.equal(btnIn(entryGroup, '孩子说，家长代录').getAttribute('aria-pressed'), 'true', 'entryMode resets to parent-dictated')
    assert.equal(btnIn(entryGroup, '孩子自己写').getAttribute('aria-pressed'), 'false')
    const saveBtn2 = btnIn(container, '保存孩子扩的句子')
    assert.equal(saveBtn2.disabled, false, 'saved resets after switching level')

    // guard: empty own sentence
    await tapBtn(container, '保存孩子扩的句子')
    assertStatus(container, '先请孩子说一句')
    assert.equal(practiceRecords().length, 1)

    // child types their own sentence
    await tapBtn(entryGroup, '孩子自己写')
    assert.equal(btnIn(entryGroup, '孩子自己写').getAttribute('aria-pressed'), 'true')
    const ownArea = q(container, 'textarea[aria-label="孩子自己扩的句子"]')
    assert.ok(ownArea, 'expected own-sentence textarea')
    assert.equal(ownArea.value, '')
    await setText(ownArea, '小鸟在树枝上欢快地唱歌。')
    assert.equal(q(container, 'textarea[aria-label="孩子自己扩的句子"]').value, '小鸟在树枝上欢快地唱歌。')

    await tapBtn(q(container, '[aria-label="家长扩句评价"]'), '基本清楚，还能更具体')
    await tap(checkbox())
    assert.equal(checkbox().checked, true)
    await setText(q(container, '#cn-expand-note'), '说出了在树上')
    await tapBtn(container, '保存孩子扩的句子')

    assert.equal(saved, 2)
    rec = lastRecord()
    assert.equal(rec.type, 'expand')
    assert.equal(rec.mode, 'independent')
    assert.equal(rec.expandLevel, 'expand')
    assert.equal(rec.baseSentence, '小鸟唱歌。')
    assert.equal(rec.childSentence, '小鸟在树枝上欢快地唱歌。')
    assert.equal(rec.text, '小鸟在树枝上欢快地唱歌。')
    assert.equal(rec.detailedResult, 'partial')
    assert.equal(rec.result, 'again')
    assert.equal(rec.entryMode, 'child-typed')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.parentNote, '说出了在树上')
    assertStatus(container, '已保存孩子说的句子')
    assert.ok(btnIn(container, '保存孩子扩的句子').disabled)
    assert.equal(checkbox().disabled, true)
    assert.equal(q(container, 'textarea[aria-label="孩子自己扩的句子"]').disabled, true)

    // 再说一句 clears the independent form
    await tapBtn(container, '再说一句')
    assert.equal(q(container, 'textarea[aria-label="孩子自己扩的句子"]').value, '')
    assert.equal(checkbox().checked, false)
    assert.equal(checkbox().disabled, false)
    assert.equal(btnIn(container, '保存孩子扩的句子').disabled, false)
    for (const b of qa(container, '[aria-label="家长扩句评价"] button')) {
      assert.equal(b.disabled, false)
      assert.equal(b.getAttribute('aria-pressed'), 'false')
    }

    // switch to level 3: 自己造句
    await tapBtn(levelGroup, '自己造句', { exact: false })
    assert.ok(activeLevel().includes('自己造句'))
    assert.equal(q(container, '.cn-base'), null, 'sentence level has no base sentence')
    assert.ok(q(container, '.cn-expand-prompts'))
    const entryGroup3 = q(container, '[aria-label="录入方式"]')
    assert.equal(btnIn(entryGroup3, '孩子说，家长代录').getAttribute('aria-pressed'), 'true', 'entryMode resets on level switch')
    await tapBtn(entryGroup3, '孩子自己写')
    const ownArea3 = q(container, 'textarea[aria-label="孩子自己造的句子"]')
    assert.ok(ownArea3, 'expected sentence textarea')
    await setText(ownArea3, '下雨了，小蚂蚁躲到蘑菇伞下面。')
    await tapBtn(q(container, '[aria-label="家长扩句评价"]'), '说清楚了')
    await tap(checkbox())
    await tapBtn(container, '保存孩子造的句子')

    assert.equal(saved, 3)
    rec = lastRecord()
    assert.equal(rec.type, 'expand')
    assert.equal(rec.mode, 'independent')
    assert.equal(rec.expandLevel, 'sentence')
    assert.equal(rec.baseSentence, undefined)
    assert.equal(rec.childSentence, '下雨了，小蚂蚁躲到蘑菇伞下面。')
    assert.equal(rec.text, '下雨了，小蚂蚁躲到蘑菇伞下面。')
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.result, 'good')
    assert.equal(rec.entryMode, 'child-typed')
    assert.equal(rec.parentReviewed, true)
    assertStatus(container, '已保存孩子说的句子')
  })
})

// ---------- 4. ReadAloud ----------

function fakeRecorderHarness() {
  const state = { created: 0, last: null, trackStops: 0 }
  const stream = {
    getTracks: () => [{ stop: () => { state.trackStops++ } }],
  }
  class FakeMediaRecorder {
    constructor(s) {
      this.stream = s
      this.state = 'inactive'
      this.mimeType = 'audio/webm'
      this.ondataavailable = null
      this.onstop = null
      this.onerror = null
      FakeMediaRecorder.last = this
      state.last = this
      state.created++
    }
    start() {
      this.state = 'recording'
    }
    stop() {
      if (this.state === 'inactive') return
      this.state = 'inactive'
      this.ondataavailable?.({ data: new Blob(['fake-audio-bytes'], { type: this.mimeType }) })
      setTimeout(() => this.onstop?.(), 0)
    }
  }
  return { state, stream, FakeMediaRecorder }
}

async function testReadAloudUnsupported() {
  const { state, stream, FakeMediaRecorder } = fakeRecorderHarness()

  // 1) no mediaDevices / MediaRecorder at all
  delete globalThis.MediaRecorder
  dom.navigator.mediaDevices = undefined
  let saved = 0
  await withMount(ReadAloud, { onSaved: () => { saved++ } }, async ({ container }) => {
    const readBtn = () => btnIn(container, '开始录音')
    await tapAsync(readBtn())
    assertStatus(container, '这台设备不支持网页录音')
    assert.ok(btnIn(container, '开始录音'), 'record button stays 开始录音')
    assert.equal(qa(container, 'audio').length, 0)

    // can still evaluate with parent listening
    await tapBtn(q(container, '[aria-label="家长朗读评价"]'), '读得准确')
    assert.equal(saved, 1)
    let rec = lastRecord()
    assert.equal(rec.type, 'read-aloud')
    assert.equal(rec.note, '家长旁听')
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.result, 'good')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.text, READ_TEXT.slice(0, 300))
    assertStatus(container, '已记录：读得准确')
    for (const b of qa(container, '[aria-label="家长朗读评价"] button')) assert.equal(b.disabled, true)

    // changing the text invalidates the saved evaluation
    const ta = q(container, 'textarea[aria-label="朗读文本"]')
    assert.ok(ta, 'expected 朗读文本 textarea')
    await setText(ta, '新的朗读文本。')
    for (const b of qa(container, '[aria-label="家长朗读评价"] button')) assert.equal(b.disabled, false, 'saved resets after text change')
    assert.equal(q(container, '[role="status"]'), null)
    assert.equal(saved, 1, 'changing text must not save')

    await tapBtn(q(container, '[aria-label="家长朗读评价"]'), '再练一次')
    assert.equal(saved, 2)
    rec = lastRecord()
    assert.equal(rec.note, '家长旁听')
    assert.equal(rec.detailedResult, 'again')
    assert.equal(rec.result, 'again')
    assert.equal(rec.text, '新的朗读文本。')
    assertStatus(container, '再练一次')

    // 再练一遍 resets saved state without changing text
    await tapBtn(container, '再练一遍')
    for (const b of qa(container, '[aria-label="家长朗读评价"] button')) assert.equal(b.disabled, false)
    assert.equal(q(container, 'button').textContent === '再练一遍', false)
  })

  // 2) getUserMedia exists but rejects (permission denied)
  globalThis.MediaRecorder = FakeMediaRecorder
  dom.navigator.mediaDevices = {
    getUserMedia: async () => {
      throw new Error('NotAllowedError')
    },
  }
  await withMount(ReadAloud, {}, async ({ container }) => {
    await tapAsync(btnIn(container, '开始录音'))
    assertStatus(container, '没有拿到麦克风权限')
    assert.ok(btnIn(container, '开始录音'), 'record button stays 开始录音 after denial')
    assert.equal(state.created, 0, 'no MediaRecorder should be constructed after permission denial')
    assert.equal(qa(container, 'audio').length, 0)
    assert.equal(state.trackStops, 0)

    await tapBtn(q(container, '[aria-label="家长朗读评价"]'), '基本准确，有少量错漏')
    const rec = lastRecord()
    assert.equal(rec.type, 'read-aloud')
    assert.equal(rec.note, '家长旁听')
    assert.equal(rec.detailedResult, 'partial')
    assert.equal(rec.result, 'again')
    assert.equal(rec.text, READ_TEXT.slice(0, 300))
  })
  // stream variable kept for harness parity
  assert.ok(stream)
}

await test('ReadAloud: 不支持录音/权限被拒仍可评价且 note=家长旁听；换文本重置 saved', testReadAloudUnsupported)

await test('ReadAloud: MediaRecorder 开始/停止、回放 note、换文本重置并清除音频', async () => {
  const { state, stream, FakeMediaRecorder } = fakeRecorderHarness()
  globalThis.MediaRecorder = FakeMediaRecorder
  dom.navigator.mediaDevices = { getUserMedia: async () => stream }

  let saved = 0
  await withMount(ReadAloud, { onSaved: () => { saved++ } }, async ({ container }) => {
    const evalGroup = () => q(container, '[aria-label="家长朗读评价"]')

    // start recording
    await tapAsync(btnIn(container, '开始录音'))
    assert.equal(state.created, 1)
    assert.ok(state.last, 'FakeMediaRecorder instance created')
    assert.equal(state.last.state, 'recording')
    assert.ok(btnIn(container, '停止录音'), 'button switches to 停止录音 while recording')
    assert.equal(qa(container, 'audio').length, 0)

    // saving while recording is blocked
    await tapBtn(evalGroup(), '读得准确')
    assertStatus(container, '先点「停止录音」，再记录家长评价')
    assert.equal(practiceRecords().length, 0)
    assert.equal(saved, 0)

    // stop recording → audio URL appears, recording state resets, stream released
    await tapAsync(btnIn(container, '停止录音'))
    assert.equal(state.last.state, 'inactive')
    assert.equal(state.trackStops, 1, 'stream track should be stopped when recording stops')
    assert.ok(btnIn(container, '开始录音'), 'button switches back to 开始录音')
    assert.equal(q(container, '[role="status"]'), null)
    const audio = q(container, 'audio')
    assert.ok(audio, 'recorded audio should be rendered for playback')
    assert.equal(audio.getAttribute('aria-label'), '本次朗读回放')
    assert.ok(audio.getAttribute('src').startsWith('blob:'), `audio src: ${audio.getAttribute('src')}`)
    assert.ok(norm(container.textContent).includes('这段录音只在当前页面回放'))

    // evaluate with recording playback available
    await tapBtn(evalGroup(), '读得准确')
    assert.equal(saved, 1)
    let rec = lastRecord()
    assert.equal(rec.type, 'read-aloud')
    assert.equal(rec.note, '当场录音回放（音频不长期保存）')
    assert.equal(rec.detailedResult, 'good')
    assert.equal(rec.result, 'good')
    assert.equal(rec.parentReviewed, true)
    assert.equal(rec.text, READ_TEXT.slice(0, 300))
    assertStatus(container, '已记录：读得准确')
    for (const b of qa(evalGroup(), 'button')) assert.equal(b.disabled, true)

    // changing text after save: saved invalidated, audio revoked/removed
    const ta = q(container, 'textarea[aria-label="朗读文本"]')
    await setText(ta, '换一篇短文。')
    assert.equal(qa(container, 'audio').length, 0, 'audio should be removed when text changes')
    for (const b of qa(evalGroup(), 'button')) assert.equal(b.disabled, false, 'saved resets after text change')
    assert.equal(q(container, '[role="status"]'), null)

    // saving now has no audio → note is 家长旁听
    await tapBtn(evalGroup(), '再练一次')
    assert.equal(saved, 2)
    rec = lastRecord()
    assert.equal(rec.note, '家长旁听')
    assert.equal(rec.detailedResult, 'again')
    assert.equal(rec.result, 'again')
    assert.equal(rec.text, '换一篇短文。')
    assertStatus(container, '再练一次')

    // start recording then change text: recording stops, captured audio is discarded
    await tapAsync(btnIn(container, '开始录音'))
    assert.equal(state.created, 2)
    assert.equal(state.last.state, 'recording')
    await setTextAsync(ta, '录音中换文本。')
    assert.equal(state.last.state, 'inactive')
    assert.equal(state.trackStops, 2)
    assert.ok(btnIn(container, '开始录音'), 'button back to 开始录音 after text change')
    assert.equal(qa(container, 'audio').length, 0, 'discarded recording must not produce playback')
    for (const b of qa(evalGroup(), 'button')) assert.equal(b.disabled, false, 'saved resets after text change')
    await tapBtn(evalGroup(), '读得准确')
    assert.equal(saved, 3)
    rec = lastRecord()
    assert.equal(rec.note, '家长旁听')
    assert.equal(rec.text, '录音中换文本。')

    // unmount while recording stops the recorder and releases the stream
    await tapAsync(btnIn(container, '开始录音'))
    assert.equal(state.created, 3)
    assert.equal(state.last.state, 'recording')
    assert.equal(state.trackStops, 2)
    // withMount's finally unmounts; assert cleanup after it below
  })
  assert.equal(state.trackStops, 3, 'unmount cleanup must stop stream tracks')
  assert.equal(state.last.state, 'inactive', 'unmount cleanup must stop active recorder')
})

// ---------- 5. CnPracticeView integration ----------

await test('CnPracticeView: 标签切换；保存后即时更新历史并显示孩子原句/评价徽标', async () => {
  let backs = 0
  let changes = 0
  await withMount(CnPracticeView, { onBack: () => { backs++ }, onChange: () => { changes++ } }, async ({ container }) => {
    const tabs = qa(container, '[role="tab"]')
    assert.equal(tabs.length, 4)
    assert.deepEqual(tabs.map((t) => t.getAttribute('aria-selected')), ['true', 'false', 'false', 'false'])
    assert.equal(norm(q(container, '.ml-title').textContent), '🎙 朗读一段')
    assert.ok(q(container, 'textarea[aria-label="朗读文本"]'))

    await tap(tab(container, '背诵'))
    assert.equal(norm(q(container, '.ml-title').textContent), '🧠 背诵检查')
    assert.equal(tab(container, '背诵').getAttribute('aria-selected'), 'true')
    assert.equal(tab(container, '朗读').getAttribute('aria-selected'), 'false')
    assert.ok(q(container, 'textarea[aria-label="背诵原文"]'))

    // history is empty before any saved record
    assert.equal(q(container, '.cn-history-card'), null, 'no history card before any record')

    // switch to 写字 and save a writing record
    await tap(tab(container, '写字'))
    assert.equal(norm(q(container, '.ml-title').textContent), '✍️ 田字格练字')
    await tap(stepBtn(container, '④ 家长评价'))
    await tap(btnIn(reviewRow(container, '结构'), '做得好'))
    await tap(btnIn(reviewRow(container, '笔画'), '做得好'))
    await tap(btnIn(reviewRow(container, '位置'), '还需练习'))
    await tapBtn(container, '记录家长评价')
    assert.equal(changes, 1)
    let items = qa(container, 'ul.cn-history li')
    assert.equal(items.length, 1)
    assert.ok(norm(items[0].textContent).includes('写字'))
    assert.ok(norm(items[0].textContent).includes('结构 ✓'))
    assert.ok(norm(items[0].textContent).includes('笔画 ✓'))
    assert.ok(norm(items[0].textContent).includes('位置 ✗'))
    assert.ok(norm(items[0].textContent).includes('家长已检查'))

    // switch to 扩句, save an independent child-typed expand; history shows the child's sentence
    await tap(tab(container, '扩句'))
    assert.ok(norm(q(container, '.ml-title').textContent).startsWith('🧩 扩句'))
    const levelGroup = q(container, '[aria-label="扩句难度"]')
    await tapBtn(levelGroup, '自己扩句', { exact: false })
    const entryGroup = q(container, '[aria-label="录入方式"]')
    await tapBtn(entryGroup, '孩子自己写')
    const childSentence = '小鱼在河里快乐地游来游去。'
    await setText(q(container, 'textarea[aria-label="孩子自己扩的句子"]'), childSentence)
    await tapBtn(q(container, '[aria-label="家长扩句评价"]'), '基本清楚，还能更具体')
    await tap(q(container, '.cn-check input[type="checkbox"]'))
    await setText(q(container, '#cn-expand-note'), '说出了在哪里')
    await tapBtn(container, '保存孩子扩的句子')
    assert.equal(changes, 2)

    items = qa(container, 'ul.cn-history li')
    assert.equal(items.length, 2, 'history should update live after save')
    const latest = norm(items[0].textContent)
    assert.ok(latest.includes('扩句'))
    assert.ok(latest.includes(childSentence), `history should show child sentence, got: ${latest}`)
    assert.ok(latest.includes('基本清楚，还能更具体'))
    assert.ok(latest.includes('给基础句自己扩'), `history should show expand level label: ${latest}`)
    assert.ok(latest.includes('孩子自己写'), `history should show entryMode label: ${latest}`)
    assert.ok(latest.includes('家长备注：说出了在哪里'))
    const older = norm(items[1].textContent)
    assert.ok(older.includes('写字'))

    // record itself carries the child sentence
    const rec = lastRecord()
    assert.equal(rec.childSentence, childSentence)
    assert.equal(rec.mode, 'independent')
    assert.equal(rec.entryMode, 'child-typed')

    // back button
    await tapBtn(container, '← 返回')
    assert.equal(backs, 1)
  })
})

// ---------- summary ----------

let failed = 0
for (const r of results) if (!r.ok) failed++
console.log(`\n${results.length - failed} passed, ${failed} failed (${results.length} total)`)
if (failed > 0) process.exitCode = 1

await server.close()
dom.cleanup()
delete globalThis.MediaRecorder
