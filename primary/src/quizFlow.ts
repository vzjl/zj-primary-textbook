/**
 * 检测题渐进答题状态机（V1.2）。
 * 每题最多两次机会：第一次答错给线索并保留重试，第二次答错才揭示答案。
 * 结果区分三种：首次答对（first）、提示后答对（hinted）、两次未答对（missed）。
 * 纯函数、无 React/DOM 依赖，便于 node 直接测试。
 */
export type QuizOutcome = 'first' | 'hinted' | 'missed'

export interface QuizItemState {
  wrong: number[]
  solved: boolean
  outcome?: QuizOutcome
}

export interface QuizFlow {
  items: QuizItemState[]
}

export interface QuizSummary {
  first: number
  hinted: number
  missed: number
  total: number
  complete: boolean
  outcomes: (QuizOutcome | undefined)[]
}

export interface ChooseResult {
  flow: QuizFlow
  /** 本次点击是否刚刚把这道题做完（首次答对/提示后答对/第二次答错揭示） */
  justSolved: boolean
  outcome?: QuizOutcome
  /** 本次点击答错且还有一次机会，应显示线索 */
  showHint: boolean
  complete: boolean
  summary: QuizSummary
}

export type QuizTier = 'basic' | 'variant' | 'transfer'

/**
 * 把一次课时检测的结果转成诊断层输入。
 * 口径与 D0 / 九步一致：提示后答对仍是「正确」，但要带 hinted 标记，
 * 由诊断引擎降低独立性权重；只有两次都错（missed）才算错误。
 * 题目难度优先读内容里显式标注的 tier，未标注才回退到旧规则（兼容旧内容）。
 */
export function buildLessonRecordInputs(
  lesson: { id: string; subject: 'math' | 'chinese'; quiz: { kpId: string; tier?: QuizTier }[] },
  outcomes: (QuizOutcome | undefined)[],
  gradeId: string,
  today: string,
) {
  return lesson.quiz.map((q, qi) => {
    const outcome = outcomes[qi]
    const difficulty: QuizTier = q.tier ?? (qi === lesson.quiz.length - 1 && lesson.quiz.length > 1 ? 'variant' : 'basic')
    return {
      gradeId,
      subject: lesson.subject,
      kpId: q.kpId,
      lessonId: lesson.id,
      questionKey: `${lesson.id}-q${qi}`,
      correct: outcome !== 'missed',
      tags: { hinted: outcome === 'hinted' },
      difficulty,
      estSec: 30,
      today,
    }
  })
}

export function createFlow(n: number): QuizFlow {
  return { items: Array.from({ length: Math.max(0, n) }, () => ({ wrong: [], solved: false })) }
}

export function summarize(flow: QuizFlow): QuizSummary {
  let first = 0
  let hinted = 0
  let missed = 0
  for (const it of flow.items) {
    if (it.outcome === 'first') first++
    else if (it.outcome === 'hinted') hinted++
    else if (it.outcome === 'missed') missed++
  }
  const total = flow.items.length
  return {
    first,
    hinted,
    missed,
    total,
    complete: total > 0 && flow.items.every((it) => it.solved),
    outcomes: flow.items.map((it) => it.outcome),
  }
}

export function chooseOption(flow: QuizFlow, qi: number, oi: number, answer: number): ChooseResult {
  const summary = summarize(flow)
  const item = flow.items[qi]
  if (!item || item.solved) {
    return { flow, justSolved: false, showHint: false, complete: summary.complete, summary }
  }
  const nextItems = flow.items.slice()
  if (oi === answer) {
    const outcome: QuizOutcome = item.wrong.length === 0 ? 'first' : 'hinted'
    nextItems[qi] = { ...item, solved: true, outcome }
    const nextFlow = { items: nextItems }
    const nextSummary = summarize(nextFlow)
    return {
      flow: nextFlow,
      justSolved: true,
      outcome,
      showHint: false,
      complete: nextSummary.complete,
      summary: nextSummary,
    }
  }
  const wrong = item.wrong.includes(oi) ? item.wrong : [...item.wrong, oi]
  if (wrong.length >= 2) {
    nextItems[qi] = { wrong, solved: true, outcome: 'missed' }
    const nextFlow = { items: nextItems }
    const nextSummary = summarize(nextFlow)
    return {
      flow: nextFlow,
      justSolved: true,
      outcome: 'missed',
      showHint: false,
      complete: nextSummary.complete,
      summary: nextSummary,
    }
  }
  nextItems[qi] = { wrong, solved: false }
  return {
    flow: { items: nextItems },
    justSolved: false,
    showHint: true,
    complete: false,
    summary: summarize({ items: nextItems }),
  }
}
