import { cleanLayer, getLayer, replaceLayer, type DiagnosisLayer } from './diagnosis.ts'
import type { LabLevel, LabMeasures, MathLabState } from './mathlabModel.ts'

export type Rec = { hands?: boolean; done?: boolean; score?: number; hinted?: boolean; paperScore?: number; paperTotal?: number; paperPending?: number }

/** 错题的失败阶段（参考 QiMath 的 errorKind）：错在哪一步，比「粗心」更有用。 */
export type FailStage = 'answer' | 'order' | 'calculation' | 'unit' | 'reading' | 'help'

export const FAIL_STAGE_NAME: Record<FailStage, string> = {
  answer: '答案不对',
  order: '运算顺序',
  calculation: '中间计算',
  unit: '单位',
  reading: '审题/读题',
  help: '看过提示',
}

const FAIL_STAGES: FailStage[] = ['answer', 'order', 'calculation', 'unit', 'reading', 'help']

/** 一道错题：按科目 + 题目定位存储，重做时只重放这些题目。 */
export interface WrongItem {
  subject: 'math' | 'chinese'
  gradeId: string
  paperId: string
  key: string // `${sectionIndex}-${questionIndex}`
  q: string
  answer: string // 正确答案的可读文本
  mine: string // 孩子当时的作答
  explain: string
  at: string // ISO 时间
  times: number // 累计做错次数
  /** 重做时连续独立答对次数，达到 2 次自动出本 */
  rightStreak?: number
  lastRightAt?: string
  failStage?: FailStage
}

const KEY = 'zj-primary-v1'
const WRONG_KEY = 'zj-primary-wrong-v1'
const LAB_KEY = 'zj-primary-mathlab-v1'
const FORMAT = 'zj-primary-progress'
const VERSION = 3
const MAX_BACKUP_BYTES = 512 * 1024
const MAX_RECORDS = 500
const MAX_SCORE = 9999
const MAX_WRONG = 500
const BEFORE_IMPORT_KEY = 'zj-primary-before-import'

function cleanRec(v: unknown): Rec {
  const out: Rec = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  const r = v as Record<string, unknown>
  if (r.hands === true) out.hands = true
  if (r.done === true) out.done = true
  if (r.hinted === true) out.hinted = true
  if (typeof r.score === 'number' && Number.isSafeInteger(r.score) && r.score >= 0 && r.score <= MAX_SCORE) out.score = r.score
  if (typeof r.paperScore === 'number' && Number.isFinite(r.paperScore) && r.paperScore >= 0 && r.paperScore <= MAX_SCORE) out.paperScore = r.paperScore
  if (typeof r.paperTotal === 'number' && Number.isSafeInteger(r.paperTotal) && r.paperTotal > 0 && r.paperTotal <= MAX_SCORE) out.paperTotal = r.paperTotal
  if (typeof r.paperPending === 'number' && Number.isSafeInteger(r.paperPending) && r.paperPending >= 0 && r.paperPending <= MAX_SCORE) out.paperPending = r.paperPending
  return out
}

function cleanAll(v: unknown): Record<string, Rec> {
  const out: Record<string, Rec> = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  for (const [id, rec] of Object.entries(v as Record<string, unknown>)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) continue
    out[id] = cleanRec(rec)
  }
  return out
}

/** 数学实验室：units 区分「已体验（操作完成）」「已检测（算式答对）」「已迁移（换情境）」，不把点过按钮当掌握。 */
export type { LabLevel, LabMeasures, MathLabState } from './mathlabModel.ts'

const LAB_UNIT_IDS = ['1', '2', '3', '4', '5', '6', '7', '8']
const LAB_MEASURE_KEYS: (keyof LabMeasures)[] = ['zha', 'bu', 'jiao']

function emptyMathLab(): MathLabState {
  return { units: {}, measures: { zha: 12, bu: 50, jiao: 20 } }
}

function cleanMeasure(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 300 ? Math.round(v * 10) / 10 : fallback
}

/** 宽松读取本机存储：兼容旧版数字数组（视为只完成过操作）。 */
function loadMathLab(): MathLabState {
  const out = emptyMathLab()
  try {
    const raw = JSON.parse(localStorage.getItem(LAB_KEY) || 'null')
    if (Array.isArray(raw)) {
      for (const n of raw) if (Number.isInteger(n) && n >= 1 && n <= 8) out.units[String(n)] = 'practiced'
    } else if (raw && typeof raw === 'object') {
      const r = raw as Record<string, unknown>
      for (const id of LAB_UNIT_IDS) {
        const lv = (r.units as Record<string, unknown> | undefined)?.[id]
        if (lv === 'practiced' || lv === 'checked' || lv === 'migrated') out.units[id] = lv
      }
      if (r.measures && typeof r.measures === 'object') {
        const m = r.measures as Record<string, unknown>
        for (const k of LAB_MEASURE_KEYS) out.measures[k] = cleanMeasure(m[k], out.measures[k])
      }
    }
  } catch {
    /* ignore */
  }
  return out
}

/** 备份导入用严格校验：任何不合法内容整份拒绝，不做静默丢弃。 */
function parseMathLabBackup(v: unknown): MathLabState | null {
  const out = emptyMathLab()
  if (Array.isArray(v)) {
    for (const n of v) {
      if (!Number.isInteger(n) || n < 1 || n > 8) return null
      out.units[String(n)] = 'practiced'
    }
    return out
  }
  if (typeof v !== 'object' || v === null) return null
  const r = v as Record<string, unknown>
  for (const k of Object.keys(r)) {
    if (k !== 'units' && k !== 'measures') return null
  }
  if (r.units !== undefined) {
    if (typeof r.units !== 'object' || r.units === null || Array.isArray(r.units)) return null
    for (const [id, lv] of Object.entries(r.units as Record<string, unknown>)) {
      if (!LAB_UNIT_IDS.includes(id)) return null
      if (lv !== 'practiced' && lv !== 'checked' && lv !== 'migrated') return null
      out.units[id] = lv
    }
  }
  if (r.measures !== undefined) {
    if (typeof r.measures !== 'object' || r.measures === null || Array.isArray(r.measures)) return null
    for (const [k, n] of Object.entries(r.measures as Record<string, unknown>)) {
      if (!LAB_MEASURE_KEYS.includes(k as keyof LabMeasures)) return null
      if (typeof n !== 'number' || !Number.isFinite(n) || n < 1 || n > 300) return null
      out.measures[k as keyof LabMeasures] = Math.round(n * 10) / 10
    }
  }
  return out
}

let mathlab: MathLabState = loadMathLab()

/** 读取数学实验室进度（返回副本，避免调用方直接改内部状态）。 */
export function getMathLab(): MathLabState {
  return {
    units: { ...mathlab.units },
    measures: { ...mathlab.measures },
  }
}

/** 保存数学实验室进度：unit 级别只能升级（practiced → checked → migrated）。 */
export function saveMathLab(next: MathLabState) {
  const clean = emptyMathLab()
  for (const id of LAB_UNIT_IDS) {
    const lv = next.units[id]
    if (lv === 'practiced' || lv === 'checked' || lv === 'migrated') clean.units[id] = lv
  }
  for (const k of LAB_MEASURE_KEYS) clean.measures[k] = cleanMeasure(next.measures[k], mathlab.measures[k])
  mathlab = clean
  try {
    localStorage.setItem(LAB_KEY, JSON.stringify(mathlab))
  } catch {
    /* ignore */
  }
}

export function resetMathLab() {
  mathlab = emptyMathLab()
  try {
    localStorage.removeItem(LAB_KEY)
  } catch {
    /* ignore */
  }
}

function str(v: unknown, max = 2000): string {
  return typeof v === 'string' && v.length <= max ? v : ''
}

function cleanWrong(v: unknown): WrongItem | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const r = v as Record<string, unknown>
  if (r.subject !== 'math' && r.subject !== 'chinese') return null
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(r.gradeId || ''))) return null
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(r.paperId || ''))) return null
  if (!/^\d+-\d+$/.test(String(r.key || ''))) return null
  const times = typeof r.times === 'number' && Number.isSafeInteger(r.times) && r.times >= 1 && r.times <= 999 ? r.times : 1
  const out: WrongItem = {
    subject: r.subject,
    gradeId: String(r.gradeId),
    paperId: String(r.paperId),
    key: String(r.key),
    q: str(r.q),
    answer: str(r.answer),
    mine: str(r.mine),
    explain: str(r.explain),
    at: str(r.at, 40),
    times,
  }
  if (typeof r.rightStreak === 'number' && Number.isSafeInteger(r.rightStreak) && r.rightStreak >= 0 && r.rightStreak <= 999) {
    out.rightStreak = r.rightStreak
  }
  if (typeof r.lastRightAt === 'string' && r.lastRightAt.length <= 40) out.lastRightAt = r.lastRightAt
  if (typeof r.failStage === 'string' && (FAIL_STAGES as string[]).includes(r.failStage)) out.failStage = r.failStage as FailStage
  return out
}

let memory: Record<string, Rec> = {}
try {
  memory = cleanAll(JSON.parse(localStorage.getItem(KEY) || '{}'))
} catch {
  memory = {}
}

let wrong: WrongItem[] = []
try {
  const raw = JSON.parse(localStorage.getItem(WRONG_KEY) || '[]')
  if (Array.isArray(raw)) wrong = raw.map(cleanWrong).filter((x): x is WrongItem => x !== null).slice(0, MAX_WRONG)
} catch {
  wrong = []
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch {
    /* 浏览器禁止本地存储时，仅本次会话内有效 */
  }
}

function persistWrong() {
  try {
    localStorage.setItem(WRONG_KEY, JSON.stringify(wrong))
  } catch {
    /* ignore */
  }
}

export function getRec(id: string): Rec {
  return memory[id] || {}
}

export function allRecs(): Record<string, Rec> {
  return memory
}

export function saveRec(id: string, patch: Rec) {
  memory = { ...memory, [id]: { ...memory[id], ...patch } }
  persist()
}

/** 不带 ids 清空全部；带 ids 只清这些课时。 */
export function resetRecs(ids?: string[]) {
  if (!ids) {
    memory = {}
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    return
  }
  const next = { ...memory }
  for (const id of ids) delete next[id]
  memory = next
  persist()
}

/** 错题本：按科目分开，保留全部年级/学期的错题。 */
export function allWrong(): WrongItem[] {
  return wrong
}

export function wrongOf(subject: 'math' | 'chinese', gradeId?: string): WrongItem[] {
  return wrong.filter((w) => w.subject === subject && (gradeId === undefined || w.gradeId === gradeId))
}

export function wrongCount(subject: 'math' | 'chinese', gradeId?: string): number {
  return wrongOf(subject, gradeId).length
}

function wrongKey(w: Pick<WrongItem, 'subject' | 'gradeId' | 'paperId' | 'key'>): string {
  return `${w.subject}|${w.gradeId}|${w.paperId}|${w.key}`
}

/** 记录/更新错题。同一题再次做错会累计次数。 */
export function addWrong(item: Omit<WrongItem, 'at' | 'times'>) {
  const k = wrongKey(item)
  const i = wrong.findIndex((w) => wrongKey(w) === k)
  if (i >= 0) {
    wrong[i] = { ...wrong[i], ...item, times: wrong[i].times + 1, at: new Date().toISOString(), rightStreak: 0 }
  } else {
    wrong = [...wrong.slice(-(MAX_WRONG - 1)), { ...item, at: new Date().toISOString(), times: 1, rightStreak: 0 }]
  }
  persistWrong()
}

/** 立即从错题本移除（保留给清空/手动场景）。 */
export function removeWrong(subject: 'math' | 'chinese', gradeId: string, paperId: string, key: string) {
  const k = wrongKey({ subject, gradeId, paperId, key })
  const next = wrong.filter((w) => wrongKey(w) !== k)
  if (next.length !== wrong.length) {
    wrong = next
    persistWrong()
  }
}

/**
 * 错题重做时独立答对一次：连续答对 2 次自动出本，否则记下连对次数与时间。
 * 返回 true 表示本次已出本。
 */
export function markWrongRight(subject: 'math' | 'chinese', gradeId: string, paperId: string, key: string): boolean {
  const k = wrongKey({ subject, gradeId, paperId, key })
  const i = wrong.findIndex((w) => wrongKey(w) === k)
  if (i < 0) return false
  const cur = wrong[i]
  const streak = (cur.rightStreak ?? 0) + 1
  if (streak >= 2) {
    wrong = wrong.filter((w) => wrongKey(w) !== k)
    persistWrong()
    return true
  }
  wrong = wrong.map((w) => (wrongKey(w) === k ? { ...w, rightStreak: streak, lastRightAt: new Date().toISOString() } : w))
  persistWrong()
  return false
}

/** 标记这道错题错在哪一步（失败阶段），用于错题本展示与家长讲解。 */
export function setWrongStage(subject: 'math' | 'chinese', gradeId: string, paperId: string, key: string, stage: FailStage) {
  const k = wrongKey({ subject, gradeId, paperId, key })
  const i = wrong.findIndex((w) => wrongKey(w) === k)
  if (i < 0) return
  wrong = wrong.map((w) => (wrongKey(w) === k ? { ...w, failStage: stage } : w))
  persistWrong()
}

/** 清空错题本：不传科目清空全部；传科目只清该科（可再限定年级）。 */
export function resetWrong(subject?: 'math' | 'chinese', gradeId?: string) {
  if (!subject) {
    wrong = []
  } else {
    wrong = wrong.filter((w) => !(w.subject === subject && (gradeId === undefined || w.gradeId === gradeId)))
  }
  persistWrong()
}

/** 导出为 JSON 文本，用于换设备或清理浏览器数据前备份。 */
export function exportRecs(): string {
  return JSON.stringify(
    {
      format: FORMAT,
      version: VERSION,
      exportedAt: new Date().toISOString(),
      records: memory,
      wrong,
      diagnosis: getLayer(),
      mathlab: getMathLab(),
    },
    null,
    1,
  )
}

/** 只校验、不写入。通过则返回 {records, wrong} 条数，否则抛出中文错误。 */
export function previewRecs(raw: string): { records: number; wrong: number } {
  if (new Blob([raw]).size > MAX_BACKUP_BYTES) throw new Error('备份文件超过 512 KB，不像是本教材的进度备份。')
  let data: unknown
  try {
    data = JSON.parse(raw, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw new Error('备份内容含有不允许的字段。')
      return v
    })
  } catch (e) {
    if (e instanceof Error && e.message.includes('不允许')) throw e
    throw new Error('无法读取 JSON，请检查文件是不是刚才导出的那份。')
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('备份格式不对。')
  const b = data as Record<string, unknown>
  if (b.format !== FORMAT) throw new Error('这不是拾阶小学的学习进度备份。')
  if (b.version !== 1 && b.version !== 2 && b.version !== VERSION) throw new Error('备份版本与本教材不兼容。')
  for (const k of Object.keys(b)) {
    if (!['format', 'version', 'exportedAt', 'records', 'wrong', 'diagnosis', 'mathlab'].includes(k)) throw new Error('备份里含有无法识别的字段：' + k)
  }
  const labBackup = b.mathlab !== undefined ? parseMathLabBackup(b.mathlab) : null
  if (b.mathlab !== undefined && labBackup === null) throw new Error('备份里的数学实验室数据格式不对。')
  const hasLabData = !!labBackup && (Object.keys(labBackup.units).length > 0
    || labBackup.measures.zha !== 12 || labBackup.measures.bu !== 50 || labBackup.measures.jiao !== 20)
  if (b.diagnosis !== undefined) {
    if (typeof b.diagnosis !== 'object' || b.diagnosis === null || Array.isArray(b.diagnosis)) throw new Error('备份里的诊断数据格式不对。')
  }
  let hasDiagData = false
  if (b.diagnosis !== undefined) {
    const dg = b.diagnosis as Record<string, unknown>
    const v1 = dg.v1 && typeof dg.v1 === 'object' && !Array.isArray(dg.v1) ? (dg.v1 as Record<string, unknown>) : null
    const sup = dg.supplement && typeof dg.supplement === 'object' && !Array.isArray(dg.supplement) ? (dg.supplement as Record<string, unknown>) : null
    const hasSupData = !!sup && (
      (Array.isArray(sup.answers) && sup.answers.length > 0)
      || (Array.isArray(sup.reviewPlan) && sup.reviewPlan.length > 0)
      || (sup.mastery && typeof sup.mastery === 'object' && !Array.isArray(sup.mastery) && Object.keys(sup.mastery as object).length > 0)
    )
    hasDiagData = !!(
      (v1 && ((Array.isArray(v1.runs) && v1.runs.length > 0) || (Array.isArray(v1.wrongChars) && v1.wrongChars.length > 0) || (Array.isArray(v1.practice) && v1.practice.length > 0)))
      || (Array.isArray(dg.answers) && dg.answers.length > 0)
      || (Array.isArray(dg.reviewPlan) && dg.reviewPlan.length > 0)
      || (dg.mastery && typeof dg.mastery === 'object' && !Array.isArray(dg.mastery) && Object.keys(dg.mastery as object).length > 0)
      || hasSupData
    )
  }
  if (typeof b.records !== 'object' || b.records === null || Array.isArray(b.records)) throw new Error('备份里没有学习进度记录。')
  const entries = Object.entries(b.records as Record<string, unknown>)
  if (entries.length === 0 && !(Array.isArray(b.wrong) && b.wrong.length > 0) && !hasDiagData && !hasLabData) throw new Error('备份里没有学习进度记录。')
  if (entries.length > MAX_RECORDS) throw new Error('备份里的记录太多，无法导入。')
  for (const [id, rec] of entries) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error('备份里有无法识别的课时编号：' + id.slice(0, 20))
    if (typeof rec !== 'object' || rec === null || Array.isArray(rec)) throw new Error(`记录 ${id} 的格式不对。`)
    for (const [k, v] of Object.entries(rec as Record<string, unknown>)) {
      if (k === 'hands' || k === 'done') {
        if (typeof v !== 'boolean') throw new Error(`记录 ${id} 的 ${k} 只能是 true 或 false。`)
      } else if (k === 'score' || k === 'paperTotal') {
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > MAX_SCORE) throw new Error(`记录 ${id} 的 ${k} 无效。`)
      } else if (k === 'paperScore') {
        if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAX_SCORE) throw new Error(`记录 ${id} 的 paperScore 无效。`)
      } else if (k === 'paperPending') {
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > MAX_SCORE) throw new Error(`记录 ${id} 的 paperPending 无效。`)
      } else throw new Error(`记录 ${id} 含有无法识别的字段：${k}`)
    }
  }
  let wrongCountInBackup = 0
  if (b.wrong !== undefined) {
    if (!Array.isArray(b.wrong)) throw new Error('备份里的错题本格式不对。')
    if (b.wrong.length > MAX_WRONG) throw new Error('备份里的错题太多，无法导入。')
    for (const w of b.wrong) {
      if (cleanWrong(w) === null) throw new Error('备份里有无法识别的错题记录。')
      wrongCountInBackup++
    }
  }
  return { records: entries.length, wrong: wrongCountInBackup }
}

/** 用备份内容替换本机全部进度。先调用 previewRecs 校验。 */
export function importRecs(raw: string): number {
  const info = previewRecs(raw)
  const data = JSON.parse(raw) as { records: Record<string, unknown>; wrong?: unknown[]; diagnosis?: unknown; mathlab?: unknown }
  // 导入前留一份快照，导入后发现不对还能从 localStorage 找回
  try {
    localStorage.setItem(BEFORE_IMPORT_KEY, JSON.stringify({ records: memory, wrong, at: new Date().toISOString() }))
  } catch { /* ignore */ }
  memory = cleanAll(data.records)
  wrong = Array.isArray(data.wrong) ? data.wrong.map(cleanWrong).filter((x): x is WrongItem => x !== null) : []
  persist()
  persistWrong()
  // 诊断层：有 diagnosis 则清洗后导入；旧备份（v1/v2，无 diagnosis）视为空诊断层，不清空已有诊断数据
  if (data.diagnosis !== undefined) replaceLayer(cleanLayer(data.diagnosis))
  if (data.mathlab !== undefined) {
    const lab = parseMathLabBackup(data.mathlab)
    if (lab) saveMathLab(lab)
  }
  return info.records
}
