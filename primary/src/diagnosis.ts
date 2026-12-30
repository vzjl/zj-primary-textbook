/**
 * 个性化诊断层：纯本地确定性逻辑（不联网、不调 AI）。
 * 依据 design/个性化诊断与教学方案.md（v1.1）第 5/6/7/8/10 节。
 * 存储键：zj-primary-diag-v1（与 progress.ts 的 zj-primary-v1 / zj-primary-wrong-v1 并列）。
 */
import type { Subject } from './types'
import { cleanV1Layer, type V1Layer } from './v1Model.ts'
import { kpInLessons } from './kpSync.ts'

export type KnowledgePointId = string // 稳定 ID：CN-<域>-<三位> / MA-<域>-<三位>
export type MasteryState = 'untouched' | 'exposed' | 'learning' | 'proficient' | 'mastered'
export type Difficulty = 'basic' | 'variant' | 'transfer'

export type ErrorTag =
  | 'CONCEPT_GAP' | 'METHOD_GAP' | 'READ_MISS' | 'CALC_COPY'
  | 'EXPRESS_WEAK' | 'TRANSFER_BLOCK' | 'MEMORY_FADE' | 'HABIT_SPEED'

export interface AnswerTags {
  hinted: boolean
  first: boolean
  delayed: boolean
  transfer: boolean
}

/**
 * 作答证据来源：
 * - system：系统客观判分（选择、计算、明确填空），可直接计入掌握证据
 * - parent：家长确认（复述、阅读理解、应用题解释），可计入掌握证据
 * - child：孩子自评/自我解释，只作反思记录，不单独计入掌握证据
 */
export type Evaluator = 'system' | 'parent' | 'child'

export const EVALUATOR_NAME: Record<Evaluator, string> = {
  system: '系统判分',
  parent: '家长确认',
  child: '孩子自评（不计入掌握证据）',
}

export interface AnswerRecord {
  id: string
  gradeId: string
  subject: Subject
  kpId: KnowledgePointId
  lessonId?: string
  questionKey?: string
  at: string
  correct: boolean
  difficulty: Difficulty
  tags: AnswerTags
  errorTag?: ErrorTag
  estSec: number
  /** 证据来源；旧数据缺省视为 system（兼容） */
  evaluator?: Evaluator
  /** 属于一次计划复习任务时的会话 id；普通练习为空 */
  reviewSessionId?: string
  /** 本次作答是否真正推进了复习阶段（用于同日去重） */
  reviewAdvanced?: boolean
}

export interface Mastery {
  kpId: KnowledgePointId
  gradeId: string
  score: number
  state: MasteryState
  everTransferCorrect: boolean
  touched: boolean
  updatedAt: string
}

/** 掌握度的“证据”计数：只统计独立答对（未提示）的题，按题目去重、按日期去重。 */
export interface MasteryEvidence {
  /** 独立答对过的不同题目数 */
  independentQuestions: number
  /** 独立答对分布在多少个不同日期 */
  independentDays: number
  /** 独立答对过的不同迁移题数 */
  independentTransfer: number
  /** 答对过的不同题目数（含提示后） */
  correctQuestions: number
  /** 该知识点总作答次数 */
  totalAnswers: number
}

export interface ReviewPlanItem {
  kpId: KnowledgePointId
  gradeId: string
  subject: Subject
  stage: number // 0–5
  dueDate: string // 'YYYY-MM-DD'；'' 表示毕业
  lastCorrectDate: string
  overdue: boolean
}

export interface SyncLesson {
  chinese: string
  math: string
}

export interface TeachingProfile {
  gradeId: string
  syncLesson: SyncLesson
  subjectWeight: { chinese: number; math: number }
  dailyBudgetSec: number
  weeklyReports: WeeklyReport[]
  /** 已做过的摸底卷 id → true */
  d0Done?: Record<string, boolean>
}

export interface WeeklyReport {
  weekOf: string
  gradeId: string
  totals: { chinese: number; math: number; minutes: number }
  byState: Record<MasteryState, number>
  focus: KnowledgePointId[]
}

export interface DiagnosisLayer {
  answers: AnswerRecord[]
  mastery: Record<string, Mastery> // key = gradeId|kpId
  reviewPlan: ReviewPlanItem[]
  profile: Record<string, TeachingProfile> // key = gradeId
  /** V1.0 初始诊断与六周计划数据（可选，旧数据无此字段） */
  v1?: V1Layer
  /**
   * 补充/衔接/二下知识点（未映射到当前教材课时）的独立记录：
   * 保留作答、掌握度与复习计划，但不进入同步掌握度、每日任务与同步周报。
   */
  supplement?: TrackStore
}

/** 一条学习轨道的记录（同步轨道直接用 layer 顶层字段，补充轨道放在 layer.supplement）。 */
export interface TrackStore {
  answers: AnswerRecord[]
  mastery: Record<string, Mastery>
  reviewPlan: ReviewPlanItem[]
}

export const ERROR_TAG_NAME: Record<ErrorTag, string> = {
  CONCEPT_GAP: '概念没懂',
  METHOD_GAP: '方法不会',
  READ_MISS: '审题漏看',
  CALC_COPY: '算错抄错',
  EXPRESS_WEAK: '表达不清',
  TRANSFER_BLOCK: '迁移卡住',
  MEMORY_FADE: '记忆遗忘',
  HABIT_SPEED: '习惯与速度',
}

export const ERROR_TAG_ACTION: Record<ErrorTag, string> = {
  CONCEPT_GAP: '回到对应知识点的讲解，用 1 个生活例子重讲；再做 2 道同概念基础题。',
  METHOD_GAP: '给出“方法步骤卡”，示范 1 题后让孩子仿做 2 题。',
  READ_MISS: '圈关键词：让孩子圈出题干疑问词和单位再作答；错后重读题干。',
  CALC_COPY: '把正确竖式与孩子竖式并排，定位第一步错处；再做 3 道同类口算。',
  EXPRESS_WEAK: '给表达脚手架：语文给句式模板，数学要求“列式+单位+答句”三件套。',
  TRANSFER_BLOCK: '先做 1 道提示版变式，再做 1 道无提示迁移题；错则回基础题重建连接。',
  MEMORY_FADE: '不重讲，直接进入间隔复习下一档，次日与第 3 天各复习 1 次。',
  HABIT_SPEED: '不进复习队列，做专项：限时口算（每次 2 分钟）或逐题检查打勾训练。',
}

export const STATE_NAME: Record<MasteryState, string> = {
  untouched: '未接触',
  exposed: '初步接触',
  learning: '正在掌握',
  proficient: '基本掌握',
  mastered: '熟练迁移',
}

export const STATE_ORDER: MasteryState[] = ['untouched', 'exposed', 'learning', 'proficient', 'mastered']

export const DIFF_NAME: Record<Difficulty, string> = { basic: '基础', variant: '变式', transfer: '迁移' }

const DIFF_W: Record<Difficulty, number> = { basic: 1.0, variant: 1.1, transfer: 1.2 }

// ---------- 本地日期（避免 UTC 漂移） ----------
export function localDate(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + n)
  return localDate(dt)
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000)
}

// ---------- 掌握度（方案 §6.3） ----------
export function masteryDelta(ans: Pick<AnswerRecord, 'correct' | 'difficulty' | 'tags'>): number {
  const d = DIFF_W[ans.difficulty] ?? 1
  if (ans.correct) {
    const ind = ans.tags.hinted ? 0.55 : 1.0
    const fr = ans.tags.first ? 1.0 : 0.6
    const dl = ans.tags.delayed ? 1.2 : 1.0
    const tr = ans.tags.transfer ? 1.25 : 1.0
    return Math.round(12 * d * ind * fr * dl * tr)
  }
  return -Math.round((8 * (ans.tags.hinted ? 0.7 : 1.0)) / d)
}

export function questionIdentity(a: Pick<AnswerRecord, 'questionKey' | 'id' | 'lessonId' | 'difficulty'>): string {
  return a.questionKey || `${a.lessonId || ''}:${a.difficulty}:${a.id}`
}

export function evidenceOf(answers: AnswerRecord[], gradeId: string, kpId: string): MasteryEvidence {
  const qs = new Set<string>()
  const days = new Set<string>()
  const transferQs = new Set<string>()
  const correctQs = new Set<string>()
  let total = 0
  for (const a of answers) {
    if (a.gradeId !== gradeId || a.kpId !== kpId) continue
    if ((a.evaluator ?? 'system') === 'child') continue
    total++
    const qk = questionIdentity(a)
    if (a.correct) correctQs.add(qk)
    if (a.correct && !a.tags.hinted) {
      qs.add(qk)
      days.add(localDate(new Date(a.at)))
      if (a.tags.transfer) transferQs.add(qk)
    }
  }
  return {
    independentQuestions: qs.size,
    independentDays: days.size,
    independentTransfer: transferQs.size,
    correctQuestions: correctQs.size,
    totalAnswers: total,
  }
}

export function stateOf(score: number, everTransferCorrect: boolean, touched: boolean): MasteryState {
  if (!touched) return 'untouched'
  if (score < 40) return 'exposed'
  if (score < 70) return 'learning'
  if (score < 90) return 'proficient'
  return everTransferCorrect ? 'mastered' : 'proficient'
}

/**
 * 证据驱动的掌握状态（V1.3）：分数只作为趋势；
 * “基本掌握”至少需要 2 道不同题目、跨 2 天独立答对；
 * “已掌握”在此基础上还需要独立答对迁移题，且分数 ≥ 90。
 * 同一道题反复做对不会堆出“已掌握”。
 */
export function stateFromEvidence(
  score: number,
  ev: MasteryEvidence,
  everTransferCorrect: boolean,
  touched: boolean,
): MasteryState {
  if (!touched) return 'untouched'
  if (score < 40) return 'exposed'
  if (score < 70) return 'learning'
  if (ev.independentQuestions >= 2 && ev.independentDays >= 2) {
    if (score >= 90 && everTransferCorrect) return 'mastered'
    return 'proficient'
  }
  return 'learning'
}

export function nextMastery(
  prev: { score: number; everTransferCorrect: boolean; touched: boolean },
  ans: Pick<AnswerRecord, 'correct' | 'difficulty' | 'tags'>,
  opts?: { repeatCorrect?: boolean; evidence?: MasteryEvidence },
): { score: number; state: MasteryState; everTransferCorrect: boolean; touched: boolean } {
  // 同一道题在已经独立答对后再次做对：不再加掌握分，避免“刷同一题”抬高掌握度
  const delta = opts?.repeatCorrect && ans.correct ? 0 : masteryDelta(ans)
  const score = Math.max(0, Math.min(100, prev.score + delta))
  // 提示后的迁移题答对不算独立迁移
  const everTransferCorrect = prev.everTransferCorrect || (ans.correct && ans.tags.transfer && !ans.tags.hinted)
  const state = opts?.evidence
    ? stateFromEvidence(score, opts.evidence, everTransferCorrect, true)
    : stateOf(score, everTransferCorrect, true)
  return { score, state, everTransferCorrect, touched: true }
}

// ---------- 错误归因（方案 §5.1 决策树） ----------
export interface AttributionInput {
  subject: Subject
  tier: Difficulty
  tags: AnswerTags
  /** 该知识点在此前的掌握度状态 */
  prevState: MasteryState
  /** 题干是否含疑问词/单位而答案类型不匹配（由出题端/界面判定） */
  readMiss?: boolean
  /** 错在竖式/进退位/抄写（数学） */
  calcCopy?: boolean
  /** 错在写话/造句（语文） */
  expressWeak?: boolean
  /** 上次同知识点作答正确（用于记忆遗忘判定） */
  lastCorrect?: boolean
}

export function classifyError(x: AttributionInput): ErrorTag {
  if (x.tags.delayed && x.lastCorrect) return 'MEMORY_FADE'
  if (x.tags.hinted) return 'METHOD_GAP'
  if (x.readMiss) return 'READ_MISS'
  if (x.tier === 'transfer' && (x.prevState === 'proficient' || x.prevState === 'mastered')) return 'TRANSFER_BLOCK'
  if (x.tier === 'basic' && (x.prevState === 'untouched' || x.prevState === 'exposed')) return 'CONCEPT_GAP'
  if (x.subject === 'math' && x.calcCopy) return 'CALC_COPY'
  if (x.subject === 'chinese' && x.expressWeak) return 'EXPRESS_WEAK'
  return 'HABIT_SPEED'
}

// ---------- 间隔复习（方案 §7.1） ----------
const INTERVALS = [1, 3, 7, 14]

export function advanceReview(
  plan: { stage: number; dueDate: string },
  ansCorrect: boolean,
  today: string,
): { stage: number; dueDate: string } {
  if (!ansCorrect) return { stage: 1, dueDate: addDays(today, 1) }
  if (plan.stage >= 4) return { stage: 5, dueDate: '' }
  const nextStage = Math.max(1, plan.stage + 1)
  return { stage: nextStage, dueDate: addDays(today, INTERVALS[Math.min(nextStage - 1, INTERVALS.length - 1)]) }
}

/** 归因对复习的影响（方案 §7.2）：记忆遗忘回退一级；习惯与速度不进队列。 */
export function applyAttributionToReview(
  plan: { stage: number; dueDate: string },
  errorTag: ErrorTag | undefined,
  today: string,
): { stage: number; dueDate: string } | null {
  if (errorTag === 'HABIT_SPEED') return null
  if (errorTag === 'MEMORY_FADE') {
    const stage = Math.max(1, plan.stage - 1)
    return { stage, dueDate: addDays(today, INTERVALS[Math.min(stage - 1, INTERVALS.length - 1)]) }
  }
  return plan
}

export interface DueItem {
  kpId: string
  subject: Subject
  dueDate: string
  overdueDays: number
  score: number
}

/** 到期项排序（方案 §7.3）：逾期天数大者优先 → 分数低者优先 → 语文优先 → ID 字典序。 */
export function sortDue(items: DueItem[]): DueItem[] {
  return [...items].sort((a, b) => {
    if (b.overdueDays !== a.overdueDays) return b.overdueDays - a.overdueDays
    if (a.score !== b.score) return a.score - b.score
    const sw = (s: Subject) => (s === 'chinese' ? 0 : 1)
    if (sw(a.subject) !== sw(b.subject)) return sw(a.subject) - sw(b.subject)
    return a.kpId.localeCompare(b.kpId)
  })
}

export function dueItems(plan: ReviewPlanItem[], mastery: Record<string, Mastery>, gradeId: string, today: string): DueItem[] {
  const out: DueItem[] = []
  for (const p of plan) {
    if (p.gradeId !== gradeId || !p.dueDate) continue
    if (p.dueDate > today) continue
    const m = mastery[`${p.gradeId}|${p.kpId}`]
    out.push({
      kpId: p.kpId,
      subject: p.subject,
      dueDate: p.dueDate,
      overdueDays: diffDays(today, p.dueDate),
      score: m?.score ?? 0,
    })
  }
  return sortDue(out)
}

// ---------- 每日任务（方案 §7.4 / 第 2 节双轨） ----------
export interface DailyTask {
  track: 'review' | 'gap' | 'sync'
  kpId?: string
  lessonId?: string
  subject: Subject
  estSec: number
  reason: string
}

export interface DailyPlanInput {
  gradeId: string
  today: string
  profile: TeachingProfile
  mastery: Record<string, Mastery>
  plan: ReviewPlanItem[]
  /** 知识点目录：kpId → { subject, name }，来自大纲 */
  catalog: { kpId: string; subject: Subject; name: string }[]
  /** 同步课次：subject → lessonId */
  syncLesson: SyncLesson
}

export function buildDailyPlan(input: DailyPlanInput): { tasks: DailyTask[]; totalSec: number } {
  const { gradeId, today, profile, mastery, plan, catalog, syncLesson } = input
  const budget = Math.max(900, Math.min(1200, profile.dailyBudgetSec || 1080))
  const tasks: DailyTask[] = []
  let used = 0

  // 1) 到期复习优先占位
  for (const d of dueItems(plan, mastery, gradeId, today)) {
    const est = 90
    if (used + est > budget) break
    tasks.push({ track: 'review', kpId: d.kpId, subject: d.subject, estSec: est, reason: d.overdueDays > 0 ? `到期复习（逾期 ${d.overdueDays} 天）` : '到期复习' })
    used += est
  }

  // 2) 能力补漏：未接触/初步接触/正在掌握，语文权重 ×1.5
  const w = profile.subjectWeight || { chinese: 1.5, math: 1 }
  const gapCandidates = catalog
    .map((c) => {
      const m = mastery[`${gradeId}|${c.kpId}`]
      const state: MasteryState = m?.state ?? 'untouched'
      return { ...c, state, score: m?.score ?? 0 }
    })
    .filter((c) => c.state === 'untouched' || c.state === 'exposed' || c.state === 'learning')
    .sort((a, b) => {
      const wa = w[a.subject] ?? 1
      const wb = w[b.subject] ?? 1
      if (wa !== wb) return wb - wa
      if (a.score !== b.score) return a.score - b.score
      return a.kpId.localeCompare(b.kpId)
    })
  const gapBudget = Math.floor(budget * 0.35)
  let gapUsed = 0
  for (const c of gapCandidates) {
    if (gapUsed + 120 > gapBudget || used + 120 > budget) break
    if (tasks.some((t) => t.kpId === c.kpId)) continue
    tasks.push({ track: 'gap', kpId: c.kpId, subject: c.subject, estSec: 120, reason: `补漏：${STATE_NAME[c.state]}` })
    gapUsed += 120
    used += 120
  }

  // 3) 同步任务：当日学校课次（讲解+动手+检测），约 25%；剩余时间由同步任务补足
  const syncBudget = Math.max(Math.floor(budget * 0.25), budget - used)
  for (const s of ['chinese', 'math'] as Subject[]) {
    const lid = syncLesson[s]
    if (!lid) continue
    const est = Math.min(300, syncBudget, budget - used)
    if (est < 120) break
    tasks.push({ track: 'sync', lessonId: lid, subject: s, estSec: est, reason: '教材同步' })
    used += est
  }

  return { tasks, totalSec: used }
}

// ---------- 存储层 ----------
const KEY = 'zj-primary-diag-v1'
const MAX_ANSWERS = 2000

const ID_RE = /^(CN|MA)-[A-Z]{3}-\d{3}$/
const ERRORS: ErrorTag[] = ['CONCEPT_GAP', 'METHOD_GAP', 'READ_MISS', 'CALC_COPY', 'EXPRESS_WEAK', 'TRANSFER_BLOCK', 'MEMORY_FADE', 'HABIT_SPEED']

function emptyLayer(): DiagnosisLayer {
  return { answers: [], mastery: {}, reviewPlan: [], profile: {} }
}

function str(v: unknown, max = 200): string {
  return typeof v === 'string' && v.length <= max ? v : ''
}

function cleanAnswer(v: unknown): AnswerRecord | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const r = v as Record<string, unknown>
  if (!ID_RE.test(String(r.kpId || ''))) return null
  if (r.subject !== 'math' && r.subject !== 'chinese') return null
  if (typeof r.correct !== 'boolean') return null
  if (r.difficulty !== 'basic' && r.difficulty !== 'variant' && r.difficulty !== 'transfer') return null
  const t = (r.tags || {}) as Record<string, unknown>
  return {
    id: str(r.id, 80) || `${String(r.kpId)}-${str(r.at, 40)}`,
    gradeId: str(r.gradeId, 40) || 'g2-t1',
    subject: r.subject,
    kpId: String(r.kpId),
    lessonId: str(r.lessonId, 40) || undefined,
    questionKey: str(r.questionKey, 40) || undefined,
    at: str(r.at, 40),
    correct: r.correct,
    difficulty: r.difficulty,
    tags: { hinted: t.hinted === true, first: t.first === true, delayed: t.delayed === true, transfer: t.transfer === true },
    errorTag: ERRORS.includes(r.errorTag as ErrorTag) ? (r.errorTag as ErrorTag) : undefined,
    estSec: typeof r.estSec === 'number' && r.estSec > 0 && r.estSec <= 3600 ? Math.round(r.estSec) : 30,
    evaluator: r.evaluator === 'parent' || r.evaluator === 'child' ? r.evaluator : 'system',
    reviewSessionId: str(r.reviewSessionId, 80) || undefined,
    reviewAdvanced: r.reviewAdvanced === true ? true : undefined,
  }
}

function cleanMastery(v: unknown): Mastery | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const r = v as Record<string, unknown>
  if (!ID_RE.test(String(r.kpId || ''))) return null
  if (typeof r.score !== 'number' || !Number.isFinite(r.score)) return null
  const score = Math.max(0, Math.min(100, Math.round(r.score)))
  const touched = r.touched === true
  const ever = r.everTransferCorrect === true
  const state = STATE_ORDER.includes(r.state as MasteryState) ? (r.state as MasteryState) : stateOf(score, ever, touched)
  return {
    kpId: String(r.kpId),
    gradeId: str(r.gradeId, 40) || 'g2-t1',
    score,
    state,
    everTransferCorrect: ever,
    touched,
    updatedAt: str(r.updatedAt, 40),
  }
}

function cleanPlan(v: unknown): ReviewPlanItem | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const r = v as Record<string, unknown>
  if (!ID_RE.test(String(r.kpId || ''))) return null
  if (r.subject !== 'math' && r.subject !== 'chinese') return null
  const stage = typeof r.stage === 'number' && Number.isInteger(r.stage) && r.stage >= 0 && r.stage <= 5 ? r.stage : 0
  const due = str(r.dueDate, 10)
  if (due && !isValidDate(due)) return null
  return {
    kpId: String(r.kpId),
    gradeId: str(r.gradeId, 40) || 'g2-t1',
    subject: r.subject,
    stage,
    dueDate: due,
    lastCorrectDate: str(r.lastCorrectDate, 10),
    overdue: r.overdue === true,
  }
}

function cleanProfile(v: unknown, gradeId: string): TeachingProfile | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const r = v as Record<string, unknown>
  const sl = (r.syncLesson || {}) as Record<string, unknown>
  const sw = (r.subjectWeight || {}) as Record<string, unknown>
  const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= 10 ? x : d)
  const d0: Record<string, boolean> = {}
  if (typeof r.d0Done === 'object' && r.d0Done !== null && !Array.isArray(r.d0Done)) {
    for (const [k, v] of Object.entries(r.d0Done as Record<string, unknown>)) {
      if (/^[a-z0-9-]{1,40}$/.test(k) && v === true) d0[k] = true
    }
  }
  return {
    gradeId: str(r.gradeId, 40) || gradeId,
    syncLesson: { chinese: str(sl.chinese, 40), math: str(sl.math, 40) },
    subjectWeight: { chinese: num(sw.chinese, 1.5), math: num(sw.math, 1) },
    dailyBudgetSec: Math.max(900, Math.min(1200, num(r.dailyBudgetSec, 1080))),
    weeklyReports: Array.isArray(r.weeklyReports) ? (r.weeklyReports as WeeklyReport[]).slice(-20) : [],
    d0Done: d0,
  }
}

export function cleanLayer(v: unknown): DiagnosisLayer {
  const out = emptyLayer()
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  const r = v as Record<string, unknown>
  const sup: TrackStore = { answers: [], mastery: {}, reviewPlan: [] }
  const addAnswer = (a: AnswerRecord) => {
    const target = kpInLessons(a.kpId) ? out : sup
    target.answers = [...target.answers.slice(-(MAX_ANSWERS - 1)), a]
  }
  const addMastery = (m: Mastery) => {
    const target = kpInLessons(m.kpId) ? out.mastery : sup.mastery
    target[`${m.gradeId}|${m.kpId}`] = m
  }
  const addPlan = (p: ReviewPlanItem) => {
    const target = kpInLessons(p.kpId) ? out.reviewPlan : sup.reviewPlan
    const i = target.findIndex((x) => x.gradeId === p.gradeId && x.kpId === p.kpId)
    if (i >= 0) target[i] = p
    else target.push(p)
  }
  if (Array.isArray(r.answers)) {
    for (const a of r.answers.map(cleanAnswer)) if (a) addAnswer(a)
  }
  if (typeof r.mastery === 'object' && r.mastery !== null && !Array.isArray(r.mastery)) {
    for (const m of Object.values(r.mastery as Record<string, unknown>)) {
      const c = cleanMastery(m)
      if (c) addMastery(c)
    }
  }
  if (Array.isArray(r.reviewPlan)) {
    for (const p of r.reviewPlan.map(cleanPlan)) if (p) addPlan(p)
  }
  // 显式携带的补充轨道数据（新格式备份）；旧版混在顶层的数据已在上面按 kpInLessons 分流
  if (typeof r.supplement === 'object' && r.supplement !== null && !Array.isArray(r.supplement)) {
    const s = r.supplement as Record<string, unknown>
    if (Array.isArray(s.answers)) {
      for (const a of s.answers.map(cleanAnswer)) if (a && !kpInLessons(a.kpId)) addAnswer(a)
    }
    if (typeof s.mastery === 'object' && s.mastery !== null && !Array.isArray(s.mastery)) {
      for (const m of Object.values(s.mastery as Record<string, unknown>)) {
        const c = cleanMastery(m)
        if (c && !kpInLessons(c.kpId)) addMastery(c)
      }
    }
    if (Array.isArray(s.reviewPlan)) {
      for (const p of s.reviewPlan.map(cleanPlan)) if (p && !kpInLessons(p.kpId)) addPlan(p)
    }
  }
  if (sup.answers.length || Object.keys(sup.mastery).length || sup.reviewPlan.length) out.supplement = sup
  if (typeof r.profile === 'object' && r.profile !== null && !Array.isArray(r.profile)) {
    for (const [gid, p] of Object.entries(r.profile as Record<string, unknown>)) {
      const c = cleanProfile(p, gid)
      if (c) out.profile[gid] = c
    }
  }
  if (r.v1 !== undefined) out.v1 = cleanV1Layer(r.v1)
  return out
}

let layer: DiagnosisLayer = emptyLayer()
try {
  layer = cleanLayer(JSON.parse(localStorage.getItem(KEY) || 'null'))
} catch {
  layer = emptyLayer()
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(layer))
  } catch {
    /* 浏览器禁止本地存储时，仅本次会话内有效 */
  }
}

export function getLayer(): DiagnosisLayer {
  return layer
}

export function resetLayer() {
  layer = emptyLayer()
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/** 导入备份时替换整个诊断层（调用方先 cleanLayer 清洗）。 */
export function replaceLayer(next: DiagnosisLayer) {
  layer = next
  persist()
}

export function getProfile(gradeId: string): TeachingProfile {
  return (
    layer.profile[gradeId] || {
      gradeId,
      syncLesson: { chinese: '', math: '' },
      subjectWeight: { chinese: 1.5, math: 1 },
      dailyBudgetSec: 1080,
      weeklyReports: [],
    }
  )
}

export function saveProfile(profile: TeachingProfile) {
  layer = { ...layer, profile: { ...layer.profile, [profile.gradeId]: profile } }
  persist()
}

export function getMastery(gradeId: string, kpId: string): Mastery | undefined {
  return layer.mastery[`${gradeId}|${kpId}`]
}

export function allMastery(gradeId: string): Mastery[] {
  return Object.values(layer.mastery).filter((m) => m.gradeId === gradeId)
}

/**
 * 记录一条作答：更新掌握度、错误归因、复习计划，并写入作答记录。
 * 返回更新后的掌握度与归因。
 */
export function recordAnswer(
  input: Omit<AnswerRecord, 'id' | 'at' | 'tags' | 'errorTag' | 'evaluator' | 'reviewSessionId'> & {
    tags?: Partial<AnswerTags>
    at?: string
    today?: string
    readMiss?: boolean
    calcCopy?: boolean
    expressWeak?: boolean
    /** 证据来源，默认 system */
    evaluator?: Evaluator
    /** 仅当这是一次计划复习任务时传入；普通练习不传，不推进复习阶段 */
    reviewSessionId?: string
  },
): { mastery: Mastery; errorTag?: ErrorTag; review?: ReviewPlanItem } {
  const now = input.at || (input.today ? new Date(`${input.today}T12:00:00`).toISOString() : new Date().toISOString())
  const today = input.today || localDate(new Date(now))
  const evaluator: Evaluator = input.evaluator ?? 'system'
  const reviewSessionId = typeof input.reviewSessionId === 'string' && input.reviewSessionId.trim() ? input.reviewSessionId.trim().slice(0, 80) : undefined
  // 统一分流：只有映射到当前教材课时的知识点才进入同步学情；
  // 补充/衔接/二下知识点进入 layer.supplement，独立保留掌握度与复习计划，不混入同步统计。
  const tracked = kpInLessons(input.kpId)
  const store: TrackStore = tracked
    ? { answers: layer.answers, mastery: layer.mastery, reviewPlan: layer.reviewPlan }
    : (layer.supplement ?? { answers: [], mastery: {}, reviewPlan: [] })
  const key = `${input.gradeId}|${input.kpId}`
  const prev = store.mastery[key] || {
    kpId: input.kpId,
    gradeId: input.gradeId,
    score: 0,
    state: 'untouched' as MasteryState,
    everTransferCorrect: false,
    touched: false,
    updatedAt: '',
  }
  const hist = store.answers.filter((a) => a.gradeId === input.gradeId && a.kpId === input.kpId)
  const last = hist[hist.length - 1]
  const lastDate = last ? localDate(new Date(last.at)) : ''
  const tags: AnswerTags = {
    hinted: input.tags?.hinted === true,
    first: input.tags?.first ?? hist.length === 0,
    delayed: input.tags?.delayed ?? (!!last && diffDays(today, lastDate) >= 1 && last.correct),
    transfer: input.tags?.transfer ?? input.difficulty === 'transfer',
  }
  const ans: AnswerRecord = {
    id: `${input.kpId}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    gradeId: input.gradeId,
    subject: input.subject,
    kpId: input.kpId,
    lessonId: input.lessonId,
    questionKey: input.questionKey,
    at: now,
    correct: input.correct,
    difficulty: input.difficulty,
    tags,
    estSec: input.estSec,
    evaluator,
    reviewSessionId,
  }
  if (!input.correct) {
    ans.errorTag = classifyError({
      subject: input.subject,
      tier: input.difficulty,
      tags,
      prevState: prev.state,
      readMiss: input.readMiss,
      calcCopy: input.calcCopy,
      expressWeak: input.expressWeak,
      lastCorrect: !!last?.correct,
    })
  }
  const repeatCorrect = input.correct && !!input.questionKey
    && hist.some((a) => a.correct && !a.tags.hinted && a.questionKey === input.questionKey)
  // 孩子自评只记录、不计分，也不产生掌握证据
  const childSelf = evaluator === 'child'
  const next = childSelf
    ? { score: prev.score, state: prev.state, everTransferCorrect: prev.everTransferCorrect, touched: prev.touched }
    : nextMastery(prev, ans, {
        repeatCorrect,
        evidence: evidenceOf([...store.answers, ans], input.gradeId, input.kpId),
      })
  const mastery: Mastery = childSelf
    ? (store.mastery[key] || {
        kpId: input.kpId, gradeId: input.gradeId, score: 0, state: 'untouched' as MasteryState,
        everTransferCorrect: false, touched: false, updatedAt: '',
      })
    : {
        kpId: input.kpId,
        gradeId: input.gradeId,
        score: next.score,
        state: next.state,
        everTransferCorrect: next.everTransferCorrect,
        touched: true,
        updatedAt: now,
      }
  const nextMasteryMap = childSelf ? store.mastery : { ...store.mastery, [key]: mastery }
  const nextAnswers = [...store.answers.slice(-(MAX_ANSWERS - 1)), ans]

  // 复习计划：
  // - 普通练习（没有 reviewSessionId）只记录错题入队，不推进已有复习阶段；
  // - 只有计划复习任务里的独立作答才推进阶段；
  // - 同一道题此前已独立答对、或当天重复作答，不算新的复习证据。
  const planIdx = store.reviewPlan.findIndex((p) => p.gradeId === input.gradeId && p.kpId === input.kpId)
  const cur = planIdx >= 0 ? store.reviewPlan[planIdx] : { kpId: input.kpId, gradeId: input.gradeId, subject: input.subject, stage: 0, dueDate: '', lastCorrectDate: '', overdue: false }
  const sameQkToday = input.correct && !!input.questionKey
    && hist.some((a) => a.correct && !a.tags.hinted && a.questionKey === input.questionKey && localDate(new Date(a.at)) === today)
  const alreadyReviewedToday = hist.some((a) =>
    a.reviewAdvanced === true && a.kpId === input.kpId && a.gradeId === input.gradeId
    && localDate(new Date(a.at)) === today)
  const canAdvance = input.correct && !childSelf && !!reviewSessionId && !repeatCorrect && !sameQkToday && !alreadyReviewedToday
  if (canAdvance) ans.reviewAdvanced = true
  let rev: { stage: number; dueDate: string } | null = null
  if (!input.correct && !childSelf) {
    rev = { stage: 1, dueDate: addDays(today, 1) }
    if (ans.errorTag) {
      const adjusted = applyAttributionToReview(rev, ans.errorTag, today)
      rev = adjusted === null ? { stage: cur.stage, dueDate: cur.dueDate } : adjusted // 习惯与速度：不进/不动队列
    }
  } else if (canAdvance) {
    rev = advanceReview({ stage: cur.stage, dueDate: cur.dueDate }, true, today)
  }
  let item: ReviewPlanItem | undefined
  if (rev) {
    item = {
      ...cur,
      stage: rev.stage,
      dueDate: rev.dueDate,
      lastCorrectDate: canAdvance ? today : cur.lastCorrectDate,
      overdue: cur.dueDate !== '' && cur.dueDate < today && cur.dueDate !== rev.dueDate ? true : cur.overdue,
    }
    const nextPlan = planIdx >= 0 ? store.reviewPlan.map((p, i) => (i === planIdx ? item! : p)) : [...store.reviewPlan, item]
    store.reviewPlan = nextPlan
  }
  if (tracked) {
    layer = {
      ...layer,
      answers: nextAnswers,
      mastery: nextMasteryMap,
      reviewPlan: store.reviewPlan,
    }
  } else {
    layer = {
      ...layer,
      supplement: { answers: nextAnswers, mastery: nextMasteryMap, reviewPlan: store.reviewPlan },
    }
  }
  persist()
  return { mastery, errorTag: ans.errorTag, review: item }
}

export function answersOf(gradeId: string, kpId?: string): AnswerRecord[] {
  return layer.answers.filter((a) => a.gradeId === gradeId && (kpId === undefined || a.kpId === kpId))
}

export function reviewOf(gradeId: string): ReviewPlanItem[] {
  return layer.reviewPlan.filter((p) => p.gradeId === gradeId)
}

/** 家长周报：中性表述，不排名、不贴标签。 */
export function buildWeeklyReport(gradeId: string, weekOf: string, catalog: { kpId: string; subject: Subject; name: string }[]): WeeklyReport {
  const start = weekOf
  const end = addDays(weekOf, 7)
  const ans = layer.answers.filter((a) => a.gradeId === gradeId && a.at.slice(0, 10) >= start && a.at.slice(0, 10) < end)
  const totals = {
    chinese: ans.filter((a) => a.subject === 'chinese').length,
    math: ans.filter((a) => a.subject === 'math').length,
    minutes: Math.round(ans.reduce((n, a) => n + a.estSec, 0) / 60),
  }
  const byState: Record<MasteryState, number> = { untouched: 0, exposed: 0, learning: 0, proficient: 0, mastered: 0 }
  const focus: string[] = []
  for (const c of catalog) {
    const m = layer.mastery[`${gradeId}|${c.kpId}`]
    const st: MasteryState = m?.state ?? 'untouched'
    byState[st]++
    if (st === 'exposed' || st === 'learning') focus.push(c.kpId)
  }
  return { weekOf, gradeId, totals, byState, focus: focus.slice(0, 6) }
}
