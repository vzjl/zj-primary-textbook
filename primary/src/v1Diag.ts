import { getLayer, replaceLayer, recordAnswer } from './diagnosis.ts'
import { localDate } from './diagnosis.ts'
import {
  cleanV1Layer, emptyV1,
  type V1ErrorCode, type V1ItemRecord, type V1Layer, type V1Phase, type V1PracticeRecord, type V1Run, type V1WrongChar,
} from './v1Model.ts'
import type { V1Item, V1Paper } from './v1Content.ts'
import type { Subject } from './types.ts'

export const V1_ERROR_CODES: V1ErrorCode[] = ['K', 'U', 'S', 'M', 'R', 'E', 'C', 'T']

export function getV1(): V1Layer {
  const layer = getLayer()
  return layer.v1 ? cleanV1Layer(layer.v1) : emptyV1()
}

export function saveV1(next: V1Layer): void {
  const layer = getLayer()
  replaceLayer({ ...layer, v1: cleanV1Layer(next) })
}

export function recordV1Run(run: V1Run): V1Run {
  const v1 = getV1()
  const at = run.at || new Date().toISOString()
  const saved: V1Run = { ...run, at, id: run.id || `run-${run.paperId}-${Date.now()}` }
  const next: V1Layer = {
    ...v1,
    runs: [...v1.runs, saved],
  }
  if (!next.planStart) next.planStart = localDate(new Date(at))
  saveV1(next)
  syncRunToDiagnosis(saved)
  return saved
}

/**
 * 把初诊/复测卷逐题写入诊断层：掌握度、错题归因、间隔复习队列。
 * 使用与 D0 相同的 recordAnswer，因此学习地图、今日任务、周报会直接使用初诊数据。
 */
function syncRunToDiagnosis(run: V1Run): void {
  for (const rec of run.items) {
    if (!rec.kpId || !rec.at) continue
    // 映射到当前教材课时的知识点进入同步学情；补充/衔接知识点由 recordAnswer 自动分流到补充轨道，
    // 保留独立掌握度与复习计划，不混入同步统计。
    const full = rec.got >= rec.points - 0.001
    const difficulty = rec.difficulty ?? 'basic'
    recordAnswer({
      gradeId: run.gradeId,
      subject: run.subject,
      kpId: rec.kpId,
      questionKey: `v1:${rec.itemId}`,
      correct: full,
      difficulty,
      estSec: rec.elapsedSec || 30,
      at: rec.at,
      today: localDate(new Date(rec.at)),
      tags: {
        hinted: rec.hintCount > 0 || !rec.independent,
        delayed: rec.phase === 'retest' ? true : undefined,
        transfer: difficulty === 'transfer',
      },
      readMiss: rec.errorCode === 'R',
      expressWeak: rec.errorCode === 'E',
      evaluator: rec.evaluator ?? 'system',
    })
  }
}

export function runsOf(v1: V1Layer, subject: Subject): V1Run[] {
  return v1.runs.filter((r) => r.subject === subject).slice().sort((a, b) => a.at.localeCompare(b.at))
}

export function latestRun(v1: V1Layer, subject: Subject, phase?: V1Phase): V1Run | undefined {
  const list = runsOf(v1, subject).filter((r) => (phase ? r.phase === phase : true))
  return list[list.length - 1]
}

export function initialRun(v1: V1Layer, subject: Subject): V1Run | undefined {
  return runsOf(v1, subject).filter((r) => r.phase === 'initial')[0]
}

export function allRunsOfSubject(v1: V1Layer, subject: Subject): V1Run[] {
  return runsOf(v1, subject)
}

export function normalizeAnswer(s: string): string {
  return s
    .replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/\s+/g, '')
    .replace(/[，。、；：？！,.;:?!'"“”‘’()（）]/g, '')
    .toLowerCase()
}

export function normNum(s: string): string {
  const t = normalizeAnswer(s)
  return t.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
}

export function answerMatches(input: string, alts: string[]): boolean {
  const a = normalizeAnswer(input)
  if (!a) return false
  for (const alt of alts) {
    const b = normalizeAnswer(alt)
    if (!b) continue
    if (a === b) return true
    // 纯数字答案：允许小数写法/末尾单位差异，但只对纯数值字符串做数值比较
    const numRe = /^-?\d+(\.\d+)?$/
    const aNum = normNum(input).replace(/(个|颗|支|本|只|人|元|角|分|厘米|米|天|次|页|份|盒|袋|条|张|块|组|排|行|列|道)$/u, '')
    const bNum = normNum(alt).replace(/(个|颗|支|本|只|人|元|角|分|厘米|米|天|次|页|份|盒|袋|条|张|块|组|排|行|列|道)$/u, '')
    if (numRe.test(aNum) && numRe.test(bNum) && Number(aNum) === Number(bNum)) return true
  }
  return false
}

export interface ItemGrade {
  blanks: { correct: boolean }[]
  got: number
}

/** 自动判分：fill 按空给分（保留 1 位小数）；choice 全对全分；open 由家长按等级选择。 */
export function gradeItem(item: V1Item, raw: string, openLevelIdx?: number): ItemGrade {
  if (item.type === 'fill') {
    const ans = item.answers || []
    const parts = raw.split(/[；;|｜\n]/).map((s) => s.trim())
    const blanks = ans.map((alts, i) => ({ correct: answerMatches(parts[i] ?? '', alts) }))
    const right = blanks.filter((b) => b.correct).length
    const got = ans.length ? Math.round((item.points * right / ans.length) * 10) / 10 : 0
    return { blanks, got }
  }
  if (item.type === 'choice') {
    const picked = raw.trim().toUpperCase()
    const correct = picked === String.fromCharCode(65 + (item.answer ?? 0))
    return { blanks: [{ correct }], got: correct ? item.points : 0 }
  }
  const lv = item.levels?.[openLevelIdx ?? -1]
  return { blanks: [{ correct: (lv?.points ?? 0) >= item.points }], got: lv?.points ?? 0 }
}

export function conclusionOf(item: V1Item, got: number, independent: boolean, hintCount: number): string {
  const full = got >= item.points - 0.001
  if (full && independent && hintCount === 0) return '掌握（独立完成）'
  if (full) return '部分掌握（提示后完成）'
  if (got > 0) return '部分掌握'
  return '未掌握（待回教）'
}

export interface ItemDraft {
  raw: string
  independent: boolean
  hintCount: number
  elapsedSec: number
  explanation?: string
  promptNote?: string
  evidence?: string
  openLevelIdx?: number
  observe?: string
}

export function buildItemRecord(paper: V1Paper, item: V1Item, draft: ItemDraft, phase: V1Phase): V1ItemRecord {
  const g = gradeItem(item, draft.raw, draft.openLevelIdx)
  const correctAnswer = item.type === 'fill'
    ? (item.answers || []).map((alts) => alts[0]).join('；')
    : item.type === 'choice'
      ? `${String.fromCharCode(65 + (item.answer ?? 0))}. ${item.options?.[item.answer ?? 0] ?? ''}`
      : (item.answerText || (item.levels || []).map((l) => `${l.label}(${l.points})`).join('；'))
  const rec: V1ItemRecord = {
    evaluator: item.type === 'open' ? 'parent' : 'system',
    paperId: paper.id,
    itemId: item.id,
    no: item.no,
    module: item.module,
    kpId: item.kpId,
    at: new Date().toISOString(),
    firstAnswer: draft.raw.slice(0, 400),
    correctAnswer: correctAnswer.slice(0, 400),
    got: g.got,
    points: item.points,
    independent: draft.independent,
    hintCount: draft.hintCount,
    elapsedSec: Math.max(0, Math.min(7200, Math.round(draft.elapsedSec))),
    phase,
    conclusion: conclusionOf(item, g.got, draft.independent, draft.hintCount),
    difficulty: item.ability === '迁移' ? 'transfer' : item.ability === '运用' ? 'variant' : 'basic',
  }
  if (g.got < item.points - 0.001 && item.errorCode) rec.errorCode = item.errorCode
  if (draft.explanation?.trim()) rec.explanation = draft.explanation.trim().slice(0, 300)
  if (draft.promptNote?.trim()) rec.promptNote = draft.promptNote.trim().slice(0, 300)
  if (draft.evidence?.trim()) rec.evidence = draft.evidence.trim().slice(0, 300)
  if (draft.observe?.trim()) rec.observe = draft.observe.trim().slice(0, 300)
  return rec
}

export type V1KpStatus = 'mastered' | 'partial' | 'unmastered' | 'untested'

export const V1_KP_STATUS_NAME: Record<V1KpStatus, string> = {
  mastered: '已掌握',
  partial: '部分掌握',
  unmastered: '未掌握',
  untested: '未测',
}

function recordStatus(rec: V1ItemRecord): V1KpStatus {
  const full = rec.got >= rec.points - 0.001
  if (full && rec.independent && rec.hintCount === 0) return 'mastered'
  if (rec.got > 0) return 'partial'
  return 'unmastered'
}

export interface KpProgress {
  kpId: string
  status: V1KpStatus
  attempts: number
  independent: boolean
  hintCount: number
  lastAt: string
  lastGot: number
  lastPoints: number
  lastNo: string
}

/** 按知识点汇总最近状态：同知识点取最后一次作答；曾未掌握、后独立做对视为掌握。 */
export function kpProgressOf(runs: V1Run[]): Record<string, KpProgress> {
  const out: Record<string, KpProgress> = {}
  const sorted = runs.slice().sort((a, b) => a.at.localeCompare(b.at))
  for (const run of sorted) {
    for (const rec of run.items) {
      const st = recordStatus(rec)
      const prev = out[rec.kpId]
      out[rec.kpId] = {
        kpId: rec.kpId,
        status: st,
        attempts: (prev?.attempts ?? 0) + 1,
        independent: rec.independent,
        hintCount: rec.hintCount,
        lastAt: rec.at,
        lastGot: rec.got,
        lastPoints: rec.points,
        lastNo: rec.no,
      }
    }
  }
  return out
}

export function moduleScores(run: V1Run): { id: string; name: string; points: number; got: number }[] {
  return run.modules.map((m) => ({ ...m }))
}

// ---------- 错字档案 ----------
export function addWrongChar(input: { char: string; pinyin?: string; kind: string; source?: string; wrong?: number; right?: number; note?: string }): V1WrongChar {
  const v1 = getV1()
  const char = input.char.trim().slice(0, 8)
  const id = `wc-${char}-${Date.now().toString(36)}`
  const wc: V1WrongChar = {
    id,
    char,
    kind: input.kind || '认读',
    source: (input.source || '').slice(0, 60),
    wrong: input.wrong ?? 0,
    right: input.right ?? 0,
    lastAt: new Date().toISOString(),
    status: 'learning',
    correctStreak: 0,
    nextReviewAt: new Date().toISOString(),
  }
  if (input.pinyin?.trim()) wc.pinyin = input.pinyin.trim().slice(0, 40)
  if (input.note?.trim()) wc.note = input.note.trim().slice(0, 200)
  saveV1({ ...v1, wrongChars: [...v1.wrongChars, wc] })
  return wc
}

export function reviewWrongChar(id: string, correct: boolean): void {
  const v1 = getV1()
  const nowDate = new Date()
  const now = nowDate.toISOString()
  saveV1({
    ...v1,
    wrongChars: v1.wrongChars.map((wc) => {
      if (wc.id !== id) return wc
      if (correct) {
        const streak = (wc.correctStreak ?? 0) + 1
        const mastered = streak >= 3
        const next = new Date(nowDate.getTime() + (mastered ? 7 : 1) * 24 * 3600 * 1000)
        return {
          ...wc,
          right: wc.right + 1,
          lastAt: now,
          correctStreak: streak,
          status: mastered ? 'mastered' : 'learning',
          nextReviewAt: next.toISOString(),
        }
      }
      return { ...wc, wrong: wc.wrong + 1, lastAt: now, correctStreak: 0, status: 'review', nextReviewAt: now }
    }),
  })
}

export function removeWrongChar(id: string): void {
  const v1 = getV1()
  saveV1({ ...v1, wrongChars: v1.wrongChars.filter((wc) => wc.id !== id) })
}

/** 错字是否可出档：连对 3 次达到 mastered。 */
export function wrongCharReady(wc: V1WrongChar): boolean {
  return wc.status === 'mastered' || (wc.correctStreak ?? 0) >= 3
}

export const WC_STATUS_NAME: Record<'review' | 'learning' | 'mastered', string> = {
  review: '需复习',
  learning: '学习中',
  mastered: '已掌握',
}

/** 今天该复习的错字：review 优先，其次 learning；已掌握的按 nextReviewAt 到期再出现。 */
export function dueWrongChars(v1: V1Layer, today: string): V1WrongChar[] {
  const rank = { review: 0, learning: 1, mastered: 2 }
  return v1.wrongChars
    .filter((w) => {
      const st = w.status ?? 'learning'
      if (st === 'mastered') {
        return !!w.nextReviewAt && w.nextReviewAt.slice(0, 10) <= today
      }
      return !w.nextReviewAt || w.nextReviewAt.slice(0, 10) <= today
    })
    .sort((a, b) => (rank[a.status ?? 'learning'] - rank[b.status ?? 'learning']) || a.lastAt.localeCompare(b.lastAt))
}

/** 记录一次语文练习角练习（朗读/背诵/写字/扩句）。 */
export function addPractice(input: Omit<V1PracticeRecord, 'id' | 'at'>): V1PracticeRecord {
  const v1 = getV1()
  const rec: V1PracticeRecord = { ...input, id: `pr-${Date.now().toString(36)}`, at: new Date().toISOString() }
  saveV1({ ...v1, practice: [...(v1.practice ?? []), rec].slice(-200) })
  return rec
}

// ---------- 初诊 vs 复测对比 ----------
export interface KpCompareRow {
  kpId: string
  initial: V1KpStatus
  latest: V1KpStatus
  improved: boolean
}

export function compareProgress(initialRuns: V1Run[], laterRuns: V1Run[]): KpCompareRow[] {
  const a = kpProgressOf(initialRuns)
  const b = kpProgressOf(laterRuns)
  const ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()
  const rank: Record<V1KpStatus, number> = { unmastered: 0, partial: 1, mastered: 2, untested: -1 }
  return ids.map((kpId) => {
    const initial = a[kpId]?.status ?? 'untested'
    const latest = b[kpId]?.status ?? initial
    return { kpId, initial, latest, improved: rank[latest] > rank[initial] }
  })
}

export function scoreOfRun(run: V1Run): { total: number; max: number } {
  return { total: run.total, max: run.max }
}
