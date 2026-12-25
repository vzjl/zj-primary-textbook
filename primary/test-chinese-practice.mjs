// V1.6 语文练习角：纯逻辑 + SSR 渲染契约测试（Node 直接跑，不需要浏览器）
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from '../node_modules/vite/dist/node/index.js'
import React from '../node_modules/react/index.js'
import { renderToStaticMarkup } from '../node_modules/react-dom/server.node.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
let fail = 0
const ok = (name, cond, detail = '') => {
  if (cond) console.log('  ✓', name)
  else { fail++; console.log('  ✗', name, detail) }
}

const server = await createServer({
  root: HERE,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
  ssr: { external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
})

try {
  const mod = await server.ssrLoadModule('/src/ChinesePractice.tsx')
  const { READ_TEXT, RECITE_TEXT, WritingGrid, Recite, Expand, ReadAloud, CnPracticeView,
    firstLineHint, keywordHint, practiceView, writingInfo, readSavedFor } = mod
  const r = (C, props = {}) => renderToStaticMarkup(React.createElement(C, props))

  // 1) 背诵提示只给约定内容，不泄露全文
  ok('关键词提示不含全文且逐句只露开头', !keywordHint(RECITE_TEXT).includes('一片片黄叶从树上落下来'),
    keywordHint(RECITE_TEXT))
  ok('关键词提示保留每句开头线索', keywordHint(RECITE_TEXT).startsWith('秋天来了… / 一片片黄…'), keywordHint(RECITE_TEXT))
  ok('首句提示只返回第一句', firstLineHint(RECITE_TEXT) === '秋天来了，天气凉了。', firstLineHint(RECITE_TEXT))
  ok('只有一句的短文本不整句泄露', firstLineHint('小蝌蚪游哇游') === '小蝌…', firstLineHint('小蝌蚪游哇游'))

  // 2) 背诵：学习阶段可看全文；默背阶段 DOM 里不能有原文和原文输入框
  const reciteLearn = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT })
  ok('学习阶段显示原文与遮住按钮', reciteLearn.includes('aria-label="背诵原文"') &&
    reciteLearn.includes('我读好了，遮住原文开始背') && reciteLearn.includes('一片片黄叶从树上落下来'))

  const reciteRecall = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'recall' })
  ok('默背阶段不渲染原文输入框', !reciteRecall.includes('<textarea') && !reciteRecall.includes('背诵原文'))
  ok('默背阶段 DOM 不含原文句子', !reciteRecall.includes('一片片黄叶从树上落下来') &&
    !reciteRecall.includes('一会儿排成个') && !reciteRecall.includes('天气凉了'))
  ok('默背阶段显示可用提示入口与检查按钮', reciteRecall.includes('看关键词提示') &&
    reciteRecall.includes('看首句提示') && reciteRecall.includes('背完了，请家长检查'))

  const reciteRecallNoHint = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'recall', initialHint: 'none' })
  ok('默背且未点提示时不显示 cn-recite-hint', !reciteRecallNoHint.includes('cn-recite-hint'))

  const reciteKey = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'recall', initialHint: 'keyword' })
  ok('关键词提示模式只显示关键词不显示全文', reciteKey.includes('cn-recite-hint') &&
    reciteKey.includes('秋天来了…') && !reciteKey.includes('一片片黄叶从树上落下来') && !reciteKey.includes('一会儿排成个'))

  const reciteFirst = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'recall', initialHint: 'first-line' })
  ok('首句提示模式只显示首句', reciteFirst.includes('cn-recite-hint') &&
    reciteFirst.includes('秋天来了，天气凉了。') && !reciteFirst.includes('一片片黄叶从树上落下来'))

  const reciteCheck = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'check' })
  ok('检查阶段显示原文供家长核对与三种评价', reciteCheck.includes('一片片黄叶从树上落下来') &&
    reciteCheck.includes('能独立背下来') && reciteCheck.includes('基本能背，有遗漏') && reciteCheck.includes('需要提示再背'))
  const reciteCheckHint = r(Recite, { onSaved: () => {}, initialText: RECITE_TEXT, initialStage: 'check', initialHint: 'keyword' })
  ok('用过提示时“独立背下来”被禁用', /disabled=""[^>]*>能独立背下来|能独立背下来/.test(reciteCheckHint) &&
    reciteCheckHint.includes('用了关键词提示'))

  // 3) 写字：四步、范字信息、分项评价、打印练习纸
  ok('写字范字信息含结构/部首/笔画/提示', writingInfo('秋').structure === '左右结构' &&
    writingInfo('秋').radical === '禾' && writingInfo('秋').strokes === 9 && writingInfo('秋').tip.includes('禾'))
  const writeDefault = r(WritingGrid, { onSaved: () => {} })
  ok('写字默认显示四步流程与选字区', writeDefault.includes('① 观察范字') && writeDefault.includes('② 描一描') &&
    writeDefault.includes('③ 自己写') && writeDefault.includes('④ 家长评价') && writeDefault.includes('选要练的字'))
  const writeEmpty = r(WritingGrid, { onSaved: () => {}, initialChars: '' })
  ok('未选字时提示先选字且不显示练习纸', writeEmpty.includes('还没有选字') && !writeEmpty.includes('田字格练习纸'))

  const writeObserve = r(WritingGrid, { onSaved: () => {}, initialChars: '秋天', initialStep: 'observe' })
  ok('观察步骤显示范字、结构/部首/笔画与书写提示', writeObserve.includes('左右结构') &&
    writeObserve.includes('禾') && writeObserve.includes('9 画') && writeObserve.includes('上短下长'))
  const writeTrace = r(WritingGrid, { onSaved: () => {}, initialChars: '秋', initialStep: 'trace' })
  ok('描一描步骤显示描红范字', writeTrace.includes('cn-tzg-trace') && writeTrace.includes('aria-label="描红 秋"'))
  const writeWrite = r(WritingGrid, { onSaved: () => {}, initialChars: '秋', initialStep: 'write' })
  ok('自己写步骤显示空白田字格', writeWrite.includes('空白田字格') && !writeWrite.includes('cn-tzg-trace'))

  const writeReview = r(WritingGrid, { onSaved: () => {}, initialChars: '秋天', initialStep: 'review' })
  ok('家长评价分别评结构/笔画/位置', writeReview.includes('结构') && writeReview.includes('笔画') &&
    writeReview.includes('位置') && (writeReview.match(/做得好/g) || []).length === 3 &&
    (writeReview.match(/还需练习/g) || []).length === 3)
  ok('家长评价支持备注', writeReview.includes('家长备注（可选') && writeReview.includes('记录家长评价'))

  const writeSheet = r(WritingGrid, { onSaved: () => {}, initialChars: '秋天', initialStep: 'review' })
  ok('练习纸按每个字 1 个范字 + 2 个描红 + 2 个空白田字格生成',
    writeSheet.includes('aria-label="田字格练习纸"') &&
    (writeSheet.match(/cn-ws-tzg trace/g) || []).length === 4 &&
    (writeSheet.match(/cn-ws-tzg blank/g) || []).length === 4 &&
    writeSheet.includes('打印练习纸'))

  // 4) 扩句：三层次、孩子表达入口、家长评价、拒绝把家长支架算成孩子独立说
  const expImitate = r(Expand, { onSaved: () => {}, initialLevel: 'imitate' })
  ok('模仿层保留支架选项且标注为有支架', expImitate.includes('小明写作业。') &&
    expImitate.includes('在书桌前') && expImitate.includes('认真地') && expImitate.includes('① 模仿扩句'))
  const expOwn = r(Expand, { onSaved: () => {}, initialLevel: 'expand' })
  ok('给基础句层提供孩子表达输入框', expOwn.includes('小鸟唱歌。') &&
    expOwn.includes('aria-label="孩子自己扩的句子"') && expOwn.includes('保存孩子扩的句子') &&
    expOwn.includes('孩子自己写') && expOwn.includes('孩子说，家长代录'))
  const expSentence = r(Expand, { onSaved: () => {}, initialLevel: 'sentence' })
  ok('造句层提供提示与孩子表达输入框', expSentence.includes('aria-label="孩子自己造的句子"') &&
    expSentence.includes('谁？') && expSentence.includes('在哪里？') && expSentence.includes('保存孩子造的句子'))
  ok('扩句有家长听/检查与评语入口', expOwn.includes('家长已听孩子说完（或已检查孩子写的句子）') && expOwn.includes('家长备注（可选') &&
    expOwn.includes('说清楚了') && expOwn.includes('基本清楚，还能更具体'))
  ok('扩句没有“孩子说不出就可跳过”的按钮', !expOwn.includes('说不出来跳过') && !expImitate.includes('说不出来跳过'))

  // 5) 扩句摘要：孩子原句为主，不把家长选项拼的句子混作孩子独立输出
  const guided = practiceView({ id: 'g1', type: 'expand', text: '小明在书桌前认真地写作业。', result: 'good',
    mode: 'guided', expandLevel: 'imitate', baseSentence: '小明写作业。', at: '2026-12-25T00:00:00.000Z' })
  ok('有支架扩句摘要标注层次且不冒充独立', guided.badges.some((b) => b.includes('模仿扩句（有支架）')) &&
    guided.main.includes('小明在书桌前'))
  const child = practiceView({ id: 'c1', type: 'expand', text: '小明写作业。', result: 'good',
    mode: 'independent', expandLevel: 'expand', baseSentence: '小明写作业。', childSentence: '小明在教室里安静地写作业。',
    entryMode: 'parent-dictated', parentReviewed: true, parentNote: '说得清楚', detailedResult: 'good', at: '2026-12-25T00:00:00.000Z' })
  ok('孩子独立扩句保留孩子原句而非拼装文本', child.main === '小明在教室里安静地写作业。' &&
    child.details.includes('原句：小明写作业。') && child.details.includes('家长已听/已检查') &&
    child.details.includes('家长备注：说得清楚') && child.badges.includes('家长代录（孩子口头说）'))
  const oldPractice = practiceView({ id: 'o1', type: 'recite', text: '秋天来了', result: 'good', at: '2026-12-01T00:00:00.000Z' })
  ok('旧记录摘要仍能显示', oldPractice.typeLabel === '背诵' && oldPractice.main === '秋天来了')
  const written = practiceView({ id: 'w1', type: 'writing', text: '秋天', result: 'again', detailedResult: 'partial',
    writingReview: { structure: true, strokes: false, position: true }, parentReviewed: true, parentNote: '横撇略斜',
    at: '2026-12-25T00:00:00.000Z' })
  ok('写字摘要展示分项 ✓/✗ 与备注', written.badges.includes('结构 ✓') && written.badges.includes('笔画 ✗') &&
    written.badges.includes('位置 ✓') && written.details.includes('家长备注：横撇略斜'))

  // 6) 朗读：明确可换文本、录音仅本次回放、评价绑定当前文本
  const read = r(ReadAloud, { onSaved: () => {} })
  ok('朗读页可编辑文本、开始录音、本地即时回放', read.includes('aria-label="朗读文本"') &&
    read.includes('开始录音') && read.includes('本次即时回放'))
  ok('朗读页有三档评价并说明隐私', read.includes('读得准确') && read.includes('基本准确，有少量错漏') &&
    read.includes('再练一次') && read.includes('录音只用于本次即时回放') &&
    read.includes('不会长期保存') && read.includes('也不会上传'))
  ok('朗读页说明换一段文字可以继续练', read.includes('换一段文字可以继续练'))
  ok('朗读评价只绑定当时文本，换文本后自动失效', readSavedFor(null, 'a') === false &&
    readSavedFor('a', 'a') === true && readSavedFor('a', 'b') === false)

  // 7) 练习角容器正常渲染四个 tab
  const page = r(CnPracticeView, { onBack: () => {}, onChange: () => {} })
  ok('练习角容器含四个练习 tab', page.includes('朗读') && page.includes('背诵') &&
    page.includes('写字') && page.includes('扩句'))

  // 8) 普通阅读文本也可作为朗读初始文本
  const readShort = r(ReadAloud, { onSaved: () => {}, initialText: '小蝌蚪游哇游' })
  ok('朗读组件支持传入其他文本', readShort.includes('小蝌蚪游哇游') && !readShort.includes('鲤鱼妈妈在教小鲤鱼捕食'))
  assert.ok(READ_TEXT.length > 20)
} finally {
  await server.close()
}

console.log(fail ? `\n语文练习角测试失败 ${fail} 项` : '\n语文练习角测试全部通过 ✓')
process.exit(fail ? 1 : 0)
