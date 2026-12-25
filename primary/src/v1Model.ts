/**
 * V1.0 学情诊断数据模型（纯类型与清洗，不依赖 diagnosis.ts，避免循环依赖）。
 * 存储在诊断层的 v1 字段内，随「备份与恢复」一起导出导入。
 */

export type V1ErrorCode = 'K' | 'U' | 'S' | 'M' | 'R' | 'E' | 'C' | 'T'

export const V1_ERROR_NAME: Record<V1ErrorCode, string> = {
  K: '知识缺失',
  U: '理解错误',
  S: '技能不熟',
  M: '方法错误',
  R: '审题错误',
  E: '表达困难',
  C: '偶发失误',
  T: '迁移困难',
}

export const V1_ERROR_ACTION: Record<V1ErrorCode, string> = {
  K: '回到教材和知识点讲解，重新建立概念；用例题 + 同类题各 1 道确认。',
  U: '不要急着讲答案：先让孩子用自己的话说题意，再画图或举例纠正理解。',
  S: '技能不熟靠短时高频：每天 5 分钟同类题，连续 3 天，重在准确而不是数量。',
  M: '回看方法步骤（读题→画图→分析→列式→检查），用示范题逐步复述。',
  R: '先读题两遍并圈出条件和问题，用「题目告诉了什么、要求什么」口述检查。',
  E: '先口头说完整句，再写；给句式支架（谁 + 在哪里 + 做什么 + 怎么样）。',
  C: '偶发失误不贴「粗心」标签：检查一次、复述思路，过 1–3 天再测一次确认。',
  T: '换情境、换问法做变式题，并要求说出「为什么这样做」。',
}

export type V1Phase = 'initial' | 'retest'

export interface V1ItemRecord {
  paperId: string
  itemId: string
  no: string
  module: string
  kpId: string
  at: string
  /** 学生首次答案原文 */
  firstAnswer: string
  /** 参考答案 */
  correctAnswer: string
  got: number
  points: number
  independent: boolean
  hintCount: number
  elapsedSec: number
  errorCode?: V1ErrorCode
  /** 口头解释（孩子怎么说） */
  explanation?: string
  /** 提示后表现 */
  promptNote?: string
  /** 阅读题：答案来自文中哪句话 */
  evidence?: string
  /** 诊断结论 */
  conclusion: string
  phase: V1Phase
  /** 对应能力层级折算的难度：认识/理解=basic，运用=variant，迁移=transfer */
  difficulty?: 'basic' | 'variant' | 'transfer'
  /** 证据来源：system 客观判分 / parent 家长确认 / child 孩子自评（不计入掌握证据） */
  evaluator?: 'system' | 'parent' | 'child'
  /** 观察记录（朗读与口头表达等不计分项） */
  observe?: string
}

export interface V1ModuleScore {
  id: string
  name: string
  points: number
  got: number
}

export interface V1Observation {
  id: string
  label: string
  level: number
  note?: string
}

export interface V1Run {
  id: string
  paperId: string
  subject: 'chinese' | 'math'
  gradeId: string
  at: string
  phase: V1Phase
  total: number
  max: number
  modules: V1ModuleScore[]
  items: V1ItemRecord[]
  observations?: V1Observation[]
  note?: string
}

export interface V1WrongChar {
  id: string
  char: string
  pinyin?: string
  /** 认读 / 书写 / 形近 / 同音 / 多音 / 词语 */
  kind: string
  source: string
  wrong: number
  right: number
  lastAt: string
  note?: string
  /** 字词间隔复习状态（参考 shiyi 的 scheduler）：答错→review，答对→learning，连对 3 次→mastered */
  status?: 'review' | 'learning' | 'mastered'
  correctStreak?: number
  /** 下次该复习的时间（ISO） */
  nextReviewAt?: string
}

export type PracticeMode = 'guided' | 'independent'
export type PracticeDetailedResult = 'good' | 'partial' | 'again'
export type PracticeHintLevel = 'none' | 'keyword' | 'first-line' | 'full'
export type PracticeExpandLevel = 'imitate' | 'expand' | 'sentence'
export type PracticeEntryMode = 'child-typed' | 'parent-dictated'
export interface V1WritingReview {
  structure?: boolean
  strokes?: boolean
  position?: boolean
}

/** 语文练习角的一次练习记录（朗读 / 背诵 / 写字 / 扩句）。 */
export interface V1PracticeRecord {
  id: string
  type: 'read-aloud' | 'recite' | 'writing' | 'expand'
  lessonId?: string
  text: string
  result: 'good' | 'again'
  note?: string
  at: string
  // ---- V1.6 新增：均为可选，旧记录与旧备份不受影响 ----
  /** 练习方式：跟着选项/支架完成（guided）或独立完成（independent） */
  mode?: PracticeMode
  /** 更细的结果：完成 / 基本完成但有遗漏或不足 / 还需练习 */
  detailedResult?: PracticeDetailedResult
  /** 背诵时实际用到的最高提示 */
  hintLevel?: PracticeHintLevel
  /** 家长是否实际听过或检查过 */
  parentReviewed?: boolean
  /** 家长备注 */
  parentNote?: string
  /** 写字分项评价：true 做得好，false 还需练习 */
  writingReview?: V1WritingReview
  /** 扩句原句 */
  baseSentence?: string
  /** 孩子真正说/写出的句子（或模仿扩句时孩子说出的完整句） */
  childSentence?: string
  /** 扩句层次：模仿扩句 / 给基础句自己扩 / 自己造句 */
  expandLevel?: PracticeExpandLevel
  /** 独立表达的录入方式：孩子自己写，或孩子口头说、家长代录 */
  entryMode?: PracticeEntryMode
}

export interface V1Layer {
  runs: V1Run[]
  wrongChars: V1WrongChar[]
  practice?: V1PracticeRecord[]
  /** 六周计划起始日 YYYY-MM-DD（第一次完成初诊卷时自动写入） */
  planStart?: string
}

export function emptyV1(): V1Layer {
  return { runs: [], wrongChars: [] }
}

const ERROR_CODES: V1ErrorCode[] = ['K', 'U', 'S', 'M', 'R', 'E', 'C', 'T']
const PHASES: V1Phase[] = ['initial', 'retest']
const MAX_RUNS = 10

function s(v: unknown, max = 400): string {
  return typeof v === 'string' ? v.slice(0, max) : ''
}
function n(v: unknown, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return min
  return Math.min(max, Math.max(min, Math.round(v)))
}
function num(v: unknown, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0
  return Math.min(max, Math.max(min, v))
}
function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback
}
function iso(v: unknown): string {
  return typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : new Date(0).toISOString()
}
function enumOf<T extends string>(v: unknown, list: T[], fallback: T): T {
  return typeof v === 'string' && (list as string[]).includes(v) ? (v as T) : fallback
}

function cleanRecord(raw: unknown): V1ItemRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const itemId = s(r.itemId, 64)
  const kpId = s(r.kpId, 32)
  if (!itemId || !kpId) return null
  const rec: V1ItemRecord = {
    paperId: s(r.paperId, 32),
    itemId,
    no: s(r.no, 16),
    module: s(r.module, 8),
    kpId,
    at: iso(r.at),
    firstAnswer: s(r.firstAnswer, 400),
    correctAnswer: s(r.correctAnswer, 400),
    got: num(r.got, 0, 100),
    points: num(r.points, 0, 100),
    independent: bool(r.independent, true),
    hintCount: n(r.hintCount, 0, 9),
    elapsedSec: n(r.elapsedSec, 0, 7200),
    phase: enumOf(r.phase, PHASES, 'initial'),
    conclusion: s(r.conclusion, 200),
  }
  if (typeof r.errorCode === 'string' && (ERROR_CODES as string[]).includes(r.errorCode)) {
    rec.errorCode = r.errorCode as V1ErrorCode
  }
  if (r.difficulty === 'basic' || r.difficulty === 'variant' || r.difficulty === 'transfer') {
    rec.difficulty = r.difficulty
  }
  if (r.evaluator === 'system' || r.evaluator === 'parent' || r.evaluator === 'child') {
    rec.evaluator = r.evaluator
  }
  const opt = (k: 'explanation' | 'promptNote' | 'evidence' | 'observe') => {
    const v = s(r[k], 300)
    if (v) rec[k] = v
  }
  opt('explanation')
  opt('promptNote')
  opt('evidence')
  opt('observe')
  return rec
}

function cleanRun(raw: unknown): V1Run | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const paperId = s(r.paperId, 32)
  const id = s(r.id, 64)
  if (!paperId || !id) return null
  const subject = r.subject === 'math' ? 'math' : 'chinese'
  const modules: V1ModuleScore[] = []
  if (Array.isArray(r.modules)) {
    for (const m of r.modules.slice(0, 12)) {
      if (typeof m !== 'object' || m === null) continue
      const mm = m as Record<string, unknown>
      modules.push({
        id: s(mm.id, 8),
        name: s(mm.name, 40),
        points: num(mm.points, 0, 200),
        got: num(mm.got, 0, 200),
      })
    }
  }
  const items: V1ItemRecord[] = []
  if (Array.isArray(r.items)) {
    for (const it of r.items.slice(0, 120)) {
      const c = cleanRecord(it)
      if (c) items.push(c)
    }
  }
  const observations: V1Observation[] = []
  if (Array.isArray(r.observations)) {
    for (const o of r.observations.slice(0, 20)) {
      if (typeof o !== 'object' || o === null) continue
      const oo = o as Record<string, unknown>
      const label = s(oo.label, 60)
      if (!label) continue
      const ob: V1Observation = { id: s(oo.id, 32), label, level: n(oo.level, 0, 5) }
      const note = s(oo.note, 300)
      if (note) ob.note = note
      observations.push(ob)
    }
  }
  const run: V1Run = {
    id,
    paperId,
    subject,
    gradeId: s(r.gradeId, 32),
    at: iso(r.at),
    phase: enumOf(r.phase, PHASES, 'initial'),
    total: num(r.total, 0, 200),
    max: num(r.max, 0, 200),
    modules,
    items,
  }
  if (observations.length) run.observations = observations
  const note = s(r.note, 300)
  if (note) run.note = note
  return run
}

function cleanWrongChar(raw: unknown): V1WrongChar | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const char = s(r.char, 24).trim()
  if (!char) return null
  const wc: V1WrongChar = {
    id: s(r.id, 48) || `wc-${char}`,
    char,
    kind: s(r.kind, 20) || '认读',
    source: s(r.source, 60),
    wrong: n(r.wrong, 0, 999),
    right: n(r.right, 0, 999),
    lastAt: iso(r.lastAt),
  }
  const pinyin = s(r.pinyin, 40)
  if (pinyin) wc.pinyin = pinyin
  const note = s(r.note, 200)
  if (note) wc.note = note
  if (r.status === 'review' || r.status === 'learning' || r.status === 'mastered') {
    wc.status = r.status
  } else {
    // 旧数据没有状态字段：按原有 right/wrong 推断
    wc.status = wc.wrong === 0 || wc.right >= 3 ? 'mastered' : wc.wrong > 0 ? 'review' : 'learning'
  }
  wc.correctStreak = n(r.correctStreak, 0, 999)
  if (typeof r.nextReviewAt === 'string' && !Number.isNaN(Date.parse(r.nextReviewAt))) {
    wc.nextReviewAt = new Date(r.nextReviewAt).toISOString()
  }
  return wc
}

const PRACTICE_TYPES: V1PracticeRecord['type'][] = ['read-aloud', 'recite', 'writing', 'expand']
const PRACTICE_MODES: PracticeMode[] = ['guided', 'independent']
const PRACTICE_RESULTS: PracticeDetailedResult[] = ['good', 'partial', 'again']
const PRACTICE_ENTRY_MODES: PracticeEntryMode[] = ['child-typed', 'parent-dictated']
const PRACTICE_HINTS: PracticeHintLevel[] = ['none', 'keyword', 'first-line', 'full']
const EXPAND_LEVELS: PracticeExpandLevel[] = ['imitate', 'expand', 'sentence']

function cleanPractice(raw: unknown): V1PracticeRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (!PRACTICE_TYPES.includes(r.type as V1PracticeRecord['type'])) return null
  const rec: V1PracticeRecord = {
    id: s(r.id, 64) || `pr-${Date.now()}`,
    type: r.type as V1PracticeRecord['type'],
    text: s(r.text, 500),
    result: r.result === 'again' ? 'again' : 'good',
    at: iso(r.at),
  }
  if (typeof r.lessonId === 'string' && r.lessonId) rec.lessonId = s(r.lessonId, 40)
  const note = s(r.note, 200)
  if (note) rec.note = note
  if (PRACTICE_MODES.includes(r.mode as PracticeMode)) rec.mode = r.mode as PracticeMode
  if (PRACTICE_RESULTS.includes(r.detailedResult as PracticeDetailedResult)) rec.detailedResult = r.detailedResult as PracticeDetailedResult
  if (PRACTICE_HINTS.includes(r.hintLevel as PracticeHintLevel)) rec.hintLevel = r.hintLevel as PracticeHintLevel
  if (EXPAND_LEVELS.includes(r.expandLevel as PracticeExpandLevel)) rec.expandLevel = r.expandLevel as PracticeExpandLevel
  if (PRACTICE_ENTRY_MODES.includes(r.entryMode as PracticeEntryMode)) rec.entryMode = r.entryMode as PracticeEntryMode
  if (typeof r.parentReviewed === 'boolean') rec.parentReviewed = r.parentReviewed
  const parentNote = s(r.parentNote, 200)
  if (parentNote) rec.parentNote = parentNote
  const baseSentence = s(r.baseSentence, 200)
  if (baseSentence) rec.baseSentence = baseSentence
  const childSentence = s(r.childSentence, 500)
  if (childSentence) rec.childSentence = childSentence
  if (typeof r.writingReview === 'object' && r.writingReview !== null && !Array.isArray(r.writingReview)) {
    const wr = r.writingReview as Record<string, unknown>
    const review: V1WritingReview = {}
    if (typeof wr.structure === 'boolean') review.structure = wr.structure
    if (typeof wr.strokes === 'boolean') review.strokes = wr.strokes
    if (typeof wr.position === 'boolean') review.position = wr.position
    if (Object.keys(review).length) rec.writingReview = review
  }
  return rec
}

export function cleanV1Layer(v: unknown): V1Layer {
  const out = emptyV1()
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  const r = v as Record<string, unknown>
  if (Array.isArray(r.runs)) {
    const runs: V1Run[] = []
    for (const raw of r.runs.slice(-30)) {
      const c = cleanRun(raw)
      if (c) runs.push(c)
    }
    // 每科首测保留 + 最近记录，控制体积
    const firsts = new Map<string, V1Run>()
    for (const run of runs) {
      if (!firsts.has(run.paperId)) firsts.set(run.paperId, run)
    }
    const keep = new Set<string>()
    for (const f of firsts.values()) keep.add(f.id)
    for (const run of runs.slice(-MAX_RUNS)) keep.add(run.id)
    out.runs = runs.filter((run) => keep.has(run.id)).slice(-30)
  }
  if (Array.isArray(r.wrongChars)) {
    for (const raw of r.wrongChars.slice(0, 300)) {
      const c = cleanWrongChar(raw)
      if (c) out.wrongChars.push(c)
    }
  }
  if (Array.isArray(r.practice)) {
    const list: V1PracticeRecord[] = []
    for (const raw of r.practice.slice(-200)) {
      const c = cleanPractice(raw)
      if (c) list.push(c)
    }
    if (list.length) out.practice = list
  }
  if (typeof r.planStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.planStart)) {
    out.planStart = r.planStart
  }
  return out
}
