// 独立逻辑测试：进度导出/导入/清空，不依赖浏览器。
// 运行：node test-progress.mjs
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
const p = await import('./src/progress.ts')
let fail = 0
function ok(name, cond, extra = '') {
  if (cond) console.log('  ✓ ' + name)
  else {
    fail++
    console.log('  ✗ ' + name + (extra ? ' — ' + extra : ''))
  }
}
function throws(name, fn, msgPart) {
  try {
    fn()
    fail++
    console.log('  ✗ ' + name + ' — 未抛错')
  } catch (e) {
    ok(name, String(e.message).includes(msgPart), '实际：' + e.message)
  }
}

p.saveRec('m01', { hands: true })
p.saveRec('m01', { done: true, score: 3 })
p.saveRec('c02', { hands: true })
ok('保存与读取', p.getRec('m01').done === true && p.getRec('m01').hands === true && p.getRec('m01').score === 3)
ok('未学课时为空', JSON.stringify(p.getRec('x9')) === '{}')

const raw = p.exportRecs()
const data = JSON.parse(raw)
ok('导出格式', data.format === 'zj-primary-progress' && data.version === 3 && typeof data.exportedAt === 'string')
ok('导出含两条', Object.keys(data.records).length === 2)

ok('预览返回条数', p.previewRecs(raw).records === 2)
p.resetRecs(['m01'])
ok('按科清空只删指定', p.getRec('m01').done === undefined && p.getRec('c02').hands === true)
ok('导入后替换全部', p.importRecs(raw) === 2 && p.getRec('m01').score === 3 && p.getRec('c02').hands === true)
p.resetRecs()
ok('全部清空', Object.keys(p.allRecs()).length === 0 && !store.has('zj-primary-v1'))
ok('空进度也能导出', JSON.parse(p.exportRecs()).records && Object.keys(JSON.parse(p.exportRecs()).records).length === 0)

throws('非 JSON', () => p.previewRecs('hello'), '无法读取 JSON')
throws('非本应用备份', () => p.previewRecs('{"format":"other","version":1,"records":{}}'), '不是拾阶小学')
throws('版本不兼容', () => p.previewRecs('{"format":"zj-primary-progress","version":9,"records":{"m01":{}}}'), '不兼容')
throws('未知顶层字段', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{}},"evil":1}'), '无法识别的字段',
)
throws('无记录字段', () => p.previewRecs('{"format":"zj-primary-progress","version":1}'), '没有学习进度记录')
throws('空记录', () => p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{}}'), '没有学习进度记录')
throws('坏课时编号', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"<script>":{}}}'), '无法识别的课时编号',
)
throws('坏布尔值', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"done":"yes"}}}'), '只能是 true 或 false',
)
throws('坏分数', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"score":-1}}}'), 'score 无效',
)
throws('非整数分数', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"score":1.5}}}'), 'score 无效',
)
throws('记录未知字段', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"foo":1}}}'), '含有无法识别的字段',
)
throws('记录非对象', () => p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":1}}'), '格式不对')
throws('__proto__ 污染', () =>
  p.previewRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"__proto__":{"done":true}}}}'), '不允许的字段',
)
let big = 'x'.repeat(512 * 1024 + 1)
throws('超 512KB', () => p.previewRecs(big), '超过 512 KB')
let many = {}
for (let i = 0; i < 501; i++) many['m' + i] = { done: true }
throws('超 500 条', () => p.previewRecs(JSON.stringify({ format: 'zj-primary-progress', version: 1, records: many })), '记录太多')

// —— 错题本 ——
p.addWrong({ subject: 'math', gradeId: 'g2-t1', paperId: 'p-math-w01', key: '0-1', q: '3+4=?', answer: '7', mine: '6', explain: '三加四等于七' })
p.addWrong({ subject: 'math', gradeId: 'g2-t1', paperId: 'p-math-w01', key: '0-1', q: '3+4=?', answer: '7', mine: '5', explain: '三加四等于七' })
p.addWrong({ subject: 'chinese', gradeId: 'g2-t1', paperId: 'p-chi-w01', key: '1-0', q: '看拼音写词', answer: '天空', mine: '天工', explain: '空是工字上面加宝盖' })
ok('错题按科目分开', p.wrongOf('math').length === 1 && p.wrongOf('chinese').length === 1)
ok('同题重复累计次数', p.wrongOf('math')[0].times === 2 && p.wrongOf('math')[0].mine === '5')
ok('按年级过滤错题', p.wrongOf('math', 'g2-t1').length === 1 && p.wrongOf('math', 'g3-t1').length === 0)
const wrongBackup = p.exportRecs()
ok('备份含错题本', Array.isArray(JSON.parse(wrongBackup).wrong) && JSON.parse(wrongBackup).wrong.length === 2)
ok('预览含错题条数', p.previewRecs(wrongBackup).wrong === 2)
// 失败阶段 + 连对 2 次出本
p.setWrongStage('math', 'g2-t1', 'p-math-w01', '0-1', 'calculation')
ok('失败阶段可标记并持久化', p.wrongOf('math')[0].failStage === 'calculation')
ok('答对 1 次不出本', p.markWrongRight('math', 'g2-t1', 'p-math-w01', '0-1') === false && p.wrongOf('math').length === 1 && p.wrongOf('math')[0].rightStreak === 1)
const withStreak = JSON.parse(p.exportRecs())
ok('备份保留连对与失败阶段', withStreak.wrong.find((w) => w.subject === 'math').rightStreak === 1 && withStreak.wrong.find((w) => w.subject === 'math').failStage === 'calculation')
ok('答对 2 次自动出本', p.markWrongRight('math', 'g2-t1', 'p-math-w01', '0-1') === true && p.wrongOf('math').length === 0)
p.addWrong({ subject: 'math', gradeId: 'g2-t1', paperId: 'p-math-w01', key: '0-1', q: '3+4=?', answer: '7', mine: '6', explain: '三加四等于七' })
p.removeWrong('math', 'g2-t1', 'p-math-w01', '0-1')
ok('重做答对移除错题', p.wrongOf('math').length === 0 && p.wrongOf('chinese').length === 1)
p.resetWrong('chinese')
ok('按科目清空错题', p.allWrong().length === 0)
p.addWrong({ subject: 'math', gradeId: 'g2-t1', paperId: 'p-math-w01', key: '0-1', q: '1+1', answer: '2', mine: '3', explain: '一加一等于二' })
p.importRecs(wrongBackup)
ok('导入恢复错题本', p.wrongOf('math').length === 1 && p.wrongOf('chinese').length === 1)
p.resetWrong()
ok('清空全部错题', p.allWrong().length === 0)

// —— 数学实验室：备份与恢复 ——
p.saveMathLab({ units: { 1: 'checked', 6: 'practiced' }, measures: { zha: 13.5, bu: 48, jiao: 21 } })
ok('数学实验室保存', p.getMathLab().units['1'] === 'checked' && p.getMathLab().measures.zha === 13.5)
const labBackup = p.exportRecs()
ok('备份含数学实验室', JSON.parse(labBackup).mathlab.units['6'] === 'practiced')
p.resetMathLab()
ok('重置数学实验室', Object.keys(p.getMathLab().units).length === 0)
p.importRecs(labBackup)
ok('导入恢复数学实验室', p.getMathLab().units['1'] === 'checked' && p.getMathLab().measures.bu === 48)
throws('坏数学实验室数据', () =>
  p.previewRecs(JSON.stringify({ format: 'zj-primary-progress', version: 3, records: { m01: { done: true } }, mathlab: { units: { 1: 'bad' } } })),
'数学实验室')

// 校验失败时不得改动现有进度
const before = JSON.stringify(p.allRecs())
try { p.importRecs('{"format":"zj-primary-progress","version":1,"records":{"m01":{"score":-5}}}') } catch {}
ok('导入失败不改动原进度', JSON.stringify(p.allRecs()) === before && Object.keys(p.allRecs()).length === 0)

// 清洗：本地存储被手改时也能安全读出
console.log(fail === 0 ? '\n全部通过 ✓' : `\n失败 ${fail} 项 ✗`)
process.exit(fail ? 1 : 0)
