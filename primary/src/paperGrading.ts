/**
 * 测评卷判分与证据分类（纯函数，无 React/DOM 依赖）。
 * 动手题（draw）必须由家长确认才计分；待确认、要求重做、未开始都不判错、不进错题本。
 */
import type { PaperQuestion, Subject } from './types'
import type { WrongItem } from './progress'

export type PaperAnswer = string | number | boolean | string[] | null
export type PaperItemState = 'correct' | 'wrong' | 'pending' | 'redo' | 'blank'

export function normPaperText(s: string): string {
  return s
    .trim()
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ')
    .toLowerCase()
}

/** 统一分数精度：保留两位小数显示/保存，避免把 1.666… 强制舍入成 1.5 这类精度损失。 */
export function roundScore(n: number): number {
  return Math.round(n * 100) / 100
}

/** 判定一题。动手题只有 confirmed 才得分；其他状态一律 0 分但不代表答错。 */
export function judgeQuestion(q: PaperQuestion, ans: PaperAnswer): [number, boolean[]] {
  const blanks = q.type === 'fill' ? q.answers.length : 1
  switch (q.type) {
    case 'fill': {
      const vals = Array.isArray(ans) ? ans : []
      const per = q.score / blanks
      const flags = q.answers.map((opts, i) => opts.some((o) => normPaperText(o) === normPaperText(String(vals[i] ?? ''))))
      return [flags.filter(Boolean).length * per, flags]
    }
    case 'judge':
      return [ans === q.answer ? q.score : 0, [ans === q.answer]]
    case 'choice':
      return [ans === q.answer ? q.score : 0, [ans === q.answer]]
    case 'sort': {
      const chosen = Array.isArray(ans) ? ans : []
      const ok = chosen.length === q.answer.length && q.answer.every((v, i) => v === chosen[i])
      return [ok ? q.score : 0, [ok]]
    }
    case 'draw':
      return [ans === 'confirmed' ? q.score : 0, [ans === 'confirmed']]
  }
}

export function itemState(q: PaperQuestion, ans: PaperAnswer): PaperItemState {
  if (q.type === 'draw') {
    if (ans === 'confirmed') return 'correct'
    if (ans === 'done') return 'pending'
    if (ans === 'redo') return 'redo'
    return 'blank'
  }
  return judgeQuestion(q, ans)[1].every(Boolean) ? 'correct' : 'wrong'
}

export function isCorrectQuestion(q: PaperQuestion, ans: PaperAnswer): boolean {
  return itemState(q, ans) === 'correct'
}

/** 把一道题孩子的可读答案转成文本。 */
export function paperAnswerText(q: PaperQuestion, ans: PaperAnswer): string {
  switch (q.type) {
    case 'fill': {
      const vals = Array.isArray(ans) ? ans : []
      return vals.map((v, i) => (v === '' || v === undefined || v === null ? `__${i + 1}__` : String(v))).join('、')
    }
    case 'judge':
      return ans === true ? '√ 对' : ans === false ? '× 错' : '未作答'
    case 'choice': {
      if (typeof ans !== 'number') return '未作答'
      return q.options[ans] ?? `选项 ${ans + 1}`
    }
    case 'sort':
      return Array.isArray(ans) && ans.length > 0 ? ans.join(' → ') : '未作答'
    case 'draw':
      return ans === 'confirmed'
        ? '已完成动手操作（家长已确认）'
        : ans === 'done'
          ? '已完成动手操作（待家长确认）'
          : ans === 'redo'
            ? '家长要求重做'
            : '未开始'
  }
}

export function paperCorrectText(q: PaperQuestion): string {
  switch (q.type) {
    case 'fill':
      return q.answers.map((opts) => opts[0] ?? '').join('、')
    case 'judge':
      return q.answer ? '√ 对' : '× 错'
    case 'choice':
      return q.options[q.answer] ?? ''
    case 'sort':
      return q.answer.join(' → ')
    case 'draw':
      return '完成动手操作（家长确认）'
  }
}

export interface GradedPaper {
  /** 已确认题目得分（动手题待确认/重做/未开始不计分）。 */
  score: number
  /** 计分分母：已确认评分的题目总分（不含待确认动手题）。 */
  scoredTotal: number
  /** 整张卷面总分（含待确认动手题）。 */
  total: number
  pendingConfirm: number
  pendingRedo: number
  pendingBlank: number
  /** 待确认/重做/未开始：成绩暂不完整。 */
  incomplete: boolean
  newWrongs: WrongItem[]
  fixedKeys: string[]
}

export function gradePaper(
  items: { q: PaperQuestion; key: string }[],
  answers: Record<string, PaperAnswer>,
  paper: { id: string; subject: Subject },
  gradeId: string,
  mode: 'full' | 'wrong',
): GradedPaper {
  let score = 0
  let scoredTotal = 0
  let total = 0
  let pendingConfirm = 0
  let pendingRedo = 0
  let pendingBlank = 0
  const newWrongs: WrongItem[] = []
  const fixedKeys: string[] = []
  for (const { q, key } of items) {
    const ans = answers[key] ?? null
    total += q.score
    const state = itemState(q, ans)
    if (state === 'correct') {
      score += q.score
      scoredTotal += q.score
      if (mode === 'wrong') fixedKeys.push(key)
      continue
    }
    if (state === 'wrong') {
      // 填空等题允许部分得分：判对几空得几空的分；只要不是全对，仍进入错题本
      score += judgeQuestion(q, ans)[0]
      scoredTotal += q.score
      newWrongs.push({
        subject: paper.subject,
        gradeId,
        paperId: paper.id,
        key,
        q: q.q,
        answer: paperCorrectText(q),
        mine: paperAnswerText(q, ans),
        explain: q.explain,
        at: new Date().toISOString(),
        times: 1,
      })
      continue
    }
    // 动手题未确认：不判错、不进错题本、不进计分分母
    if (state === 'pending') pendingConfirm++
    else if (state === 'redo') pendingRedo++
    else pendingBlank++
  }
  return {
    score,
    scoredTotal,
    total,
    pendingConfirm,
    pendingRedo,
    pendingBlank,
    incomplete: pendingConfirm + pendingRedo + pendingBlank > 0,
    newWrongs,
    fixedKeys,
  }
}
