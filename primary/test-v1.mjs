// 独立逻辑测试：V1.0 初诊卷判分 / 记录 / 知识点进度 / 错字档案 / 前后对比。运行：node test-v1.mjs
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
const v1 = await import('./src/v1Diag.ts')
const d = await import('./src/diagnosis.ts')
let fail = 0
function ok(name, cond, extra = '') {
  if (cond) console.log('  ✓ ' + name)
  else {
    fail++
    console.log('  ✗ ' + name + (extra ? ' — ' + extra : ''))
  }
}

const fillItem = {
  id: 'x1', no: '1', module: 'A', type: 'fill', kpId: 'CN-WRD-001', points: 2, answers: [['57'], ['六十']],
  errorCode: 'S',
}
const choiceItem = {
  id: 'x2', no: '2', module: 'A', type: 'choice', kpId: 'MA-NUM-001', points: 3, options: ['a', 'b', 'c'], answer: 1, errorCode: 'U',
}
const openItem = {
  id: 'x3', no: '3', module: 'F', type: 'open', kpId: 'CN-EXP-001', points: 4,
  levels: [{ label: '未达', points: 0 }, { label: '部分', points: 2 }, { label: '达成', points: 4 }], errorCode: 'E',
}

// 1) fill 判分
let g = v1.gradeItem(fillItem, '57；六十')
ok('fill 全对得满分', g.got === 2 && g.blanks.every((b) => b.correct), JSON.stringify(g))
g = v1.gradeItem(fillItem, '57')
ok('fill 对一半按比例给分', g.got === 1 && g.blanks[0].correct && !g.blanks[1].correct, JSON.stringify(g))
g = v1.gradeItem(fillItem, '五十八；六十')
ok('fill 错一空', g.got === 1, JSON.stringify(g))
ok('answerMatches 全角/空格/标点归一', v1.answerMatches(' ５７ ', ['57']))
ok('answerMatches 数字单位容忍', v1.answerMatches('24个', ['24']))
ok('answerMatches 非数字不模糊', !v1.answerMatches('晴朗', ['晴天']))

// 2) choice / open
g = v1.gradeItem(choiceItem, 'B')
ok('choice 选中正确项', g.got === 3, JSON.stringify(g))
g = v1.gradeItem(choiceItem, 'A')
ok('choice 错选 0 分', g.got === 0)
ok('open 无自评 0 分', v1.gradeItem(openItem, '写了').got === 0)
ok('open 按等级给分', v1.gradeItem(openItem, '写了', 2).got === 4)
ok('open 部分等级', v1.gradeItem(openItem, '写了', 1).got === 2)

// 3) 结论与记录
ok('结论：独立满分=掌握', v1.conclusionOf(fillItem, 2, true, 0) === '掌握（独立完成）')
ok('结论：提示后满分=部分掌握', v1.conclusionOf(fillItem, 2, false, 1) === '部分掌握（提示后完成）')
ok('结论：0 分=未掌握', v1.conclusionOf(fillItem, 0, true, 0) === '未掌握（待回教）')
const paper = { id: 'v1-test', subject: 'chinese', gradeId: 'g2-t1', title: 't', intro: '', estMin: 1, modules: [], items: [] }
const rec = v1.buildItemRecord(paper, fillItem, { raw: '57；六十', independent: true, hintCount: 0, elapsedSec: 33, explanation: ' 五十七 ', evidence: '第一句' }, 'initial')
ok('记录字段完整', rec.got === 2 && rec.conclusion === '掌握（独立完成）' && rec.explanation === '五十七' && rec.evidence === '第一句' && !rec.errorCode, JSON.stringify(rec))
const badRec = v1.buildItemRecord(paper, fillItem, { raw: '五十八；六十', independent: false, hintCount: 2, elapsedSec: 10 }, 'initial')
ok('错题记录带错误代码', badRec.got === 1 && badRec.errorCode === 'S', JSON.stringify(badRec))

// 4) 落盘：存储、首测日期、初测/最近
const runBase = { paperId: 'v1-test', subject: 'chinese', gradeId: 'g2-t1', at: '2026-12-20T02:00:00.000Z', total: 2, max: 4, modules: [{ id: 'A', name: '生字', points: 4, got: 2 }], items: [rec], observations: [] }
const run2 = { ...runBase, at: '2026-12-23T02:00:00.000Z', phase: 'retest', total: 4, items: [{ ...rec, got: 2, independent: true, hintCount: 0 }] }
v1.recordV1Run({ ...runBase, phase: 'initial' })
v1.recordV1Run(run2)
const layer = v1.getV1()
ok('记录写入 2 次', layer.runs.length === 2, String(layer.runs.length))
ok('首测日自动写入', layer.planStart === '2026-12-20', layer.planStart)
ok('初测取首条', v1.initialRun(layer, 'chinese')?.at === runBase.at)
ok('最近记录取末条', v1.latestRun(layer, 'chinese')?.phase === 'retest')
ok('诊断层持久化 v1', !!d.getLayer().v1 && d.getLayer().v1.runs.length === 2)

// 5) 知识点进度：间隔后复测独立做对 → 已掌握
const kp = v1.kpProgressOf([{ ...runBase, phase: 'initial', items: [{ ...badRec, kpId: 'CN-WRD-001' }] }, { ...run2, items: [{ ...rec, kpId: 'CN-WRD-001' }] }])
ok('复测后知识点已掌握', kp['CN-WRD-001'].status === 'mastered' && kp['CN-WRD-001'].attempts === 2, JSON.stringify(kp['CN-WRD-001']))
const cmp = v1.compareProgress([{ ...runBase, phase: 'initial', items: [badRec] }], [{ ...run2, items: [rec] }])
ok('对比表显示提升', cmp.length === 1 && cmp[0].initial === 'partial' && cmp[0].latest === 'mastered' && cmp[0].improved, JSON.stringify(cmp))

// 6) 错字档案
const wc = v1.addWrongChar({ char: '晴', pinyin: 'qíng', kind: '形近', source: 'c03', wrong: 1 })
const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)
ok('错字入档', v1.getV1().wrongChars.length === 1 && wc.char === '晴')
ok('新错字今天到期', v1.dueWrongChars(v1.getV1(), today).length === 1)
ok('一次对不能出档', !v1.wrongCharReady(v1.getV1().wrongChars[0]))
v1.reviewWrongChar(wc.id, true)
const after1 = v1.getV1().wrongChars[0]
ok('答对一次：连对 1、状态 learning、1 天后复习', after1.correctStreak === 1 && after1.status === 'learning' && after1.nextReviewAt && after1.nextReviewAt > after1.lastAt, JSON.stringify(after1))
v1.reviewWrongChar(wc.id, true)
const after = v1.getV1().wrongChars[0]
ok('两次独立对还不能出档', after.right === 2 && after.correctStreak === 2 && !v1.wrongCharReady(after), JSON.stringify(after))
v1.reviewWrongChar(wc.id, true)
const after3 = v1.getV1().wrongChars[0]
ok('连对 3 次后 mastered 可出档', after3.correctStreak === 3 && after3.status === 'mastered' && v1.wrongCharReady(after3), JSON.stringify(after3))
ok('已掌握的字今天不再到期', v1.dueWrongChars(v1.getV1(), today).length === 0)
v1.reviewWrongChar(wc.id, false)
const relapsed = v1.getV1().wrongChars[0]
ok('抽测答错回到 review 且连对清零', relapsed.status === 'review' && relapsed.correctStreak === 0 && relapsed.wrong === 2, JSON.stringify(relapsed))
v1.removeWrongChar(wc.id)
ok('出档后移除', v1.getV1().wrongChars.length === 0)

// 6b) 语文练习角记录
v1.addPractice({ type: 'expand', text: '小明在书桌前认真地写作业。', result: 'good' })
v1.addPractice({ type: 'read-aloud', text: '小蝌蚪游哇游', result: 'again' })
ok('练习记录写入 v1.practice', (v1.getV1().practice || []).length === 2 && v1.getV1().practice[1].result === 'again')

// 7) 清洗兜底
const cleaned = v1.getV1()
ok('v1 数据可再次保存', (() => { v1.saveV1(cleaned); return v1.getV1().runs.length === 2 })())

// 8) 备份往返：只做了初诊卷（没有课时进度）也能导出导入
const prog = await import('./src/progress.ts')
const rawBackup = prog.exportRecs()
prog.resetRecs()
const preview = prog.previewRecs(rawBackup)
ok('备份可只含 V1 初诊数据', preview.records === 0 && preview.wrong === 0)
prog.importRecs(rawBackup)
const restored = v1.getV1()
ok('导入后 V1 记录与首测日恢复', restored.runs.length === 2 && restored.planStart === '2026-12-20', JSON.stringify({ n: restored.runs.length, start: restored.planStart }))
ok('导入后练习记录恢复', (restored.practice || []).length === 2)

// 8b) 语文练习角结构化记录：旧字段可读、新字段持久化、脏数据清洗、备份往返
const legacyPractice = { id: 'legacy-1', type: 'recite', text: '秋天来了', result: 'good', at: '2026-12-01T00:00:00.000Z', extra: 'drop' }
v1.saveV1({ ...v1.getV1(), practice: [...(v1.getV1().practice || []), legacyPractice] })
const legacyBack = v1.getV1().practice.find((p) => p.id === 'legacy-1')
ok('旧练习记录字段保留且未知字段被清洗', !!legacyBack && legacyBack.type === 'recite' && legacyBack.result === 'good' && !('extra' in legacyBack), JSON.stringify(legacyBack))

v1.addPractice({
  type: 'recite', text: '秋天来了，天气凉了。', mode: 'independent', detailedResult: 'good',
  hintLevel: 'none', parentReviewed: true, parentNote: '独立背完',
})
v1.addPractice({
  type: 'writing', text: '秋', detailedResult: 'partial', parentReviewed: true,
  writingReview: { structure: true, strokes: false, position: true }, parentNote: '横撇写歪了',
})
v1.addPractice({
  type: 'expand', mode: 'independent', detailedResult: 'good', parentReviewed: true,
  baseSentence: '小明写作业。', childSentence: '小明在教室里安静地写作业。', expandLevel: 'sentence',
  entryMode: 'parent-dictated',
})
v1.addPractice({
  type: 'read-aloud', text: '小蝌蚪游哇游', result: 'again', parentReviewed: true,
  parentNote: '漏读“哇”', detailedResult: 'partial',
})
const rich = v1.getV1().practice
const pRecite = rich.find((p) => p.type === 'recite' && p.parentNote === '独立背完')
const pWriting = rich.find((p) => p.type === 'writing' && p.parentNote === '横撇写歪了')
const pExpand = rich.find((p) => p.type === 'expand' && p.childSentence)
const pRead = rich.find((p) => p.type === 'read-aloud' && p.parentNote === '漏读“哇”')
ok('背诵记录结构化字段持久化', !!pRecite && pRecite.mode === 'independent' && pRecite.detailedResult === 'good' && pRecite.hintLevel === 'none' && pRecite.parentReviewed === true, JSON.stringify(pRecite))
ok('写字分项评价持久化（保留 false）', !!pWriting && pWriting.writingReview?.structure === true && pWriting.writingReview?.strokes === false && pWriting.writingReview?.position === true && pWriting.detailedResult === 'partial', JSON.stringify(pWriting))
ok('扩句孩子原句与层次持久化', !!pExpand && pExpand.childSentence === '小明在教室里安静地写作业。' && pExpand.baseSentence === '小明写作业。' && pExpand.expandLevel === 'sentence' && pExpand.mode === 'independent' && pExpand.entryMode === 'parent-dictated', JSON.stringify(pExpand))
ok('朗读详细结果与家长评语持久化', !!pRead && pRead.detailedResult === 'partial' && pRead.parentNote === '漏读“哇”', JSON.stringify(pRead))

v1.saveV1({
  ...v1.getV1(),
  practice: [
    ...v1.getV1().practice,
    {
      id: 'bad-1', type: 'recite', text: '测试', result: 'good', at: '2026-12-25T00:00:00.000Z',
      detailedResult: 'bogus', hintLevel: 'bogus', mode: 'bogus', expandLevel: 'bogus',
      entryMode: 'bogus',
      parentReviewed: 'yes', writingReview: { structure: 'yes', strokes: true }, childSentence: 123, extra: 'x',
    },
  ],
})
const dirty = v1.getV1().practice.find((p) => p.id === 'bad-1')
ok('练习记录枚举/类型脏值被清洗', !!dirty && !('detailedResult' in dirty) && !('hintLevel' in dirty) && !('mode' in dirty) && !('expandLevel' in dirty) && !('entryMode' in dirty) && !('parentReviewed' in dirty) && dirty.writingReview?.structure === undefined && dirty.writingReview?.strokes === true && !('childSentence' in dirty) && !('extra' in dirty), JSON.stringify(dirty))

const richBackup = prog.exportRecs()
prog.resetRecs()
prog.importRecs(richBackup)
const afterRich = v1.getV1().practice
ok('备份导出/导入往返保留全部练习新字段', afterRich.some((p) => p.id === pWriting.id && p.writingReview?.strokes === false) &&
  afterRich.some((p) => p.id === pExpand.id && p.childSentence === '小明在教室里安静地写作业。' && p.expandLevel === 'sentence' && p.entryMode === 'parent-dictated') &&
  afterRich.some((p) => p.id === pRecite.id && p.hintLevel === 'none' && p.mode === 'independent'), JSON.stringify(afterRich.slice(-4)))

// 9) 初诊卷结果同步进诊断层：掌握度、错题归因、间隔复习
const passedItems = v1.getV1().runs.flatMap((r) => r.items)
ok('初诊记录折算 difficulty', passedItems.every((it) => it.difficulty === 'basic' || it.difficulty === 'variant' || it.difficulty === 'transfer'), JSON.stringify(passedItems.map((i) => i.difficulty)))
const layerBefore = d.getLayer()
ok('掌握度已写入', !!layerBefore.mastery['g2-t1|CN-WRD-001'] && layerBefore.mastery['g2-t1|CN-WRD-001'].touched, JSON.stringify(layerBefore.mastery['g2-t1|CN-WRD-001']))
ok('普通练习答对不自动生成复习队列', !layerBefore.reviewPlan.some((r) => r.kpId === 'CN-WRD-001'))
ok('作答历史带 v1 题号', layerBefore.answers.filter((a) => String(a.questionKey || '').startsWith('v1:')).length >= 2)

const transferItem = { id: 'y1', no: '11', module: 'E', type: 'fill', kpId: 'CN-REA-004', points: 2, ability: '迁移', errorCode: 'R', answers: [['树林']] }
const transferRec = v1.buildItemRecord(paper, transferItem, { raw: '草地', independent: true, hintCount: 0, elapsedSec: 40 }, 'retest')
ok('迁移题折算 transfer', transferRec.difficulty === 'transfer' && transferRec.errorCode === 'R', JSON.stringify({ d: transferRec.difficulty, e: transferRec.errorCode }))
v1.recordV1Run({ ...runBase, id: 'run-sync', at: '2026-12-24T02:00:00.000Z', phase: 'retest', items: [transferRec] })
const layerAfter = d.getLayer()
const mRea = layerAfter.mastery['g2-t1|CN-REA-004']
ok('错题写入掌握度且为初审未掌握', !!mRea && mRea.touched && mRea.score < 40, JSON.stringify(mRea))
ok('迁移题答错归因为审题漏看', layerAfter.answers.some((a) => a.questionKey === 'v1:y1' && a.errorTag === 'READ_MISS' && a.tags.transfer === true && a.tags.delayed === true), JSON.stringify(layerAfter.answers.filter((a) => a.questionKey === 'v1:y1')[0]))
ok('复习队列按天排期', layerAfter.reviewPlan.some((r) => r.kpId === 'CN-REA-004' && r.stage >= 1))

console.log(fail ? `\nV1 测试失败 ${fail} 项` : '\nV1 测试全部通过 ✓')
process.exit(fail ? 1 : 0)
