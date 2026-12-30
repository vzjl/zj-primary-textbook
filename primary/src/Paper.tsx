import { useMemo, useState } from 'react'
import type { Paper, PaperQuestion } from './types'
import type { WrongItem } from './progress'
import { Figure } from './visuals'
import { TapFill } from './TapAnswer'
import { Stem } from './Stem'
import {
  type GradedPaper,
  type PaperAnswer,
  gradePaper,
  itemState,
  judgeQuestion as judge,
  paperAnswerText as answerText,
  paperCorrectText as correctText,
  roundScore,
} from './paperGrading'

type Answer = PaperAnswer

export function PaperView({
  paper,
  gradeId,
  mode,
  wrongItems,
  onBack,
  onFinish,
}: {
  paper: Paper
  gradeId: string
  mode: 'full' | 'wrong'
  wrongItems: WrongItem[]
  onBack: () => void
  onFinish: (score: number, total: number, newWrongs: WrongItem[], fixedKeys: string[], pendingCount: number) => void
}) {
  // 答案按「大题索引-小题索引」存放
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState<GradedPaper | null>(null)
  const [cur, setCur] = useState(0)

  const wrongKeySet = useMemo(() => new Set(wrongItems.map((w) => w.key)), [wrongItems])

  // 只重做错题时，仅保留错题本里属于这张卷子的题目；键保持原卷下标，方便写回错题本。
  const visible = useMemo(
    () =>
      paper.sections.map((sec, si) => ({
        ...sec,
        questions: sec.questions
          .map((q, qi) => ({ q, qi, key: `${si}-${qi}` }))
          .filter(({ key }) => mode === 'full' || wrongKeySet.has(key)),
      })).filter((sec) => sec.questions.length > 0),
    [paper, mode, wrongKeySet],
  )

  const total = useMemo(
    () => visible.reduce((n, s) => n + s.questions.reduce((m, x) => m + x.q.score, 0), 0),
    [visible],
  )
  const questionCount = visible.reduce((n, s) => n + s.questions.length, 0)
  const flat = useMemo(
    () => visible.flatMap((sec) => sec.questions.map((x) => ({ ...x, section: sec.title }))),
    [visible],
  )
  const safeCur = Math.min(cur, Math.max(0, flat.length - 1))
  const current = flat[safeCur]
  const graded = useMemo(
    () => gradePaper(flat.map(({ q, key }) => ({ q, key })), answers, paper, gradeId, mode),
    [flat, answers, paper, gradeId, mode],
  )

  const set = (key: string, v: Answer) => {
    if (checked) return
    setAnswers((a) => ({ ...a, [key]: v }))
  }

  const answeredCount = visible.reduce((n, s) => {
    return n + s.questions.filter(({ key }) => {
      const a = answers[key]
      if (a === null || a === undefined) return false
      if (Array.isArray(a)) return a.length > 0 && a.every((x) => x !== '' && x !== undefined)
      if (typeof a === 'string') return a.trim() !== ''
      return true
    }).length
  }, 0)

  const check = () => {
    const pending = graded.pendingConfirm + graded.pendingRedo + graded.pendingBlank
    if (pending > 0) {
      const ok = window.confirm(`有 ${pending} 道动手题还没完成或家长还没确认。它们不会判错，但本次成绩将暂不完整，确定交卷吗？`)
      if (!ok) return
    }
    setChecked(true)
    setResult(graded)
    onFinish(roundScore(graded.score), total, graded.newWrongs, graded.fixedKeys, pending)
  }

  const redo = () => {
    setAnswers({})
    setChecked(false)
    setResult(null)
    setCur(0)
  }

  const redoTitle = mode === 'wrong' ? '错题重做' : '闯关测评卷'

  return (
    <div className="page paper-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">{redoTitle}</span>
      </div>
      <div className="paper-head">
        <div className="paper-badge">{redoTitle}</div>
        <h2>{paper.title}</h2>
        {paper.subtitle ? <p className="paper-sub">{paper.subtitle}</p> : null}
        {paper.textbookNote ? <p className={`paper-track-note ${paper.track === 'supplement' ? 'supplement' : 'sync'}`}>{paper.textbookNote}</p> : null}
        {flat.some((x) => x.q.type === 'draw') ? (
          <p className="paper-track-note">🖍 动手操作题需家长检查并点击「家长已确认」后才计入有效分数。</p>
        ) : null}
        <p className="paper-progress">
          {mode === 'wrong' ? '只重做收进错题本的题目 · ' : ''}
          已作答 {answeredCount} / {questionCount} 题 · 满分 {total} 分
        </p>
      </div>

      <div className="intro-card">
        <span className="mascot">🦉</span>
        <p>{mode === 'wrong' ? '这些是以前做错的题。再做一遍，答对就从错题本里划掉啦！' : paper.intro}</p>
      </div>

      {current ? (
        <section className="paper-section single">
          <div className="q-progress">
            <span className="q-page">第 {safeCur + 1} / {flat.length} 题 · {current.section}</span>
            <span className="q-dots">
              {flat.map((x, i) => {
                const a = answers[x.key]
                const done = a !== null && a !== undefined && (
                  Array.isArray(a) ? a.length > 0 && a.every((v) => v !== '' && v !== undefined)
                    : typeof a === 'string' ? a.trim() !== '' : true
                )
                return <i key={x.key} className={done ? 'done' : i === safeCur ? 'cur' : ''} />
              })}
            </span>
          </div>
          <PaperQuestionView
            key={current.key}
            q={current.q}
            index={current.qi + 1}
            subject={paper.subject}
            answer={answers[current.key] ?? null}
            onChange={(v) => set(current.key, v)}
            checked={checked}
            flags={checked ? judge(current.q, answers[current.key] ?? null)[1] : []}
          />
          <div className="q-nav">
            {safeCur > 0 ? <button className="btn ghost" onClick={() => setCur(safeCur - 1)}>← 上一题</button> : <span />}
            {safeCur < flat.length - 1 ? (
              <button className="btn primary" onClick={() => setCur(safeCur + 1)}>下一题 →</button>
            ) : !checked ? (
              <button className="btn primary" onClick={check} disabled={answeredCount === 0 || questionCount === 0}>
                检查{mode === 'wrong' ? '重做' : '整张卷子'}
              </button>
            ) : (
              <button className="btn ghost" onClick={redo}>再做一次</button>
            )}
          </div>
        </section>
      ) : null}

      {paper.tip && mode === 'full' ? <div className="tip">💡 {paper.tip}</div> : null}

      <div className="paper-actions">
        {checked ? (
          <>
            <div className="paper-score">
              {result && result.incomplete ? (
                <>
                  已确认得分 <strong>{roundScore(result.score)}</strong> / {result.scoredTotal}
                </>
              ) : (
                <>
                  得分 <strong>{roundScore(result?.score ?? 0)}</strong> / {total}
                  {(result?.score ?? 0) === total ? ' 🎉 满分！' : ' 💪 继续加油！'}
                </>
              )}
            </div>
            {result && result.incomplete ? (
              <p className="paper-pending-notice" role="status">
                本次成绩暂不完整：{result.pendingConfirm > 0 ? `${result.pendingConfirm} 道动手题待家长确认` : ''}
                {result.pendingConfirm > 0 && (result.pendingRedo > 0 || result.pendingBlank > 0) ? '、' : ''}
                {result.pendingRedo > 0 ? `${result.pendingRedo} 道需要重做` : ''}
                {result.pendingRedo > 0 && result.pendingBlank > 0 ? '、' : ''}
                {result.pendingBlank > 0 ? `${result.pendingBlank} 道未开始` : ''}
                ，这些题目不计分也不判错；整卷满分 {total} 分。如需补确认，请点「再做一次」重做本卷。
              </p>
            ) : null}
            <p className="paper-review-tip">点「上一题 / 下一题」逐题看对错和讲解。</p>
          </>
        ) : null}
      </div>
    </div>
  )
}

function PaperQuestionView({
  q,
  index,
  subject,
  answer,
  onChange,
  checked,
  flags,
}: {
  q: PaperQuestion
  index: number
  subject: Paper['subject']
  answer: Answer
  onChange: (v: Answer) => void
  checked: boolean
  flags: boolean[]
}) {
  const state = itemState(q, answer)
  const correct = state === 'correct'
  const incompleteDraw = state === 'pending' || state === 'redo' || state === 'blank'
  return (
    <div className={`paper-q ${checked ? (correct ? 'q-right' : incompleteDraw ? 'q-pending' : 'q-wrong') : ''}`}>
      <div className="paper-q-title">
        <span className="qno">{index}</span>
        <Stem text={q.q} />
        <span className="paper-q-score">（{q.score}分）</span>
      </div>
      {q.label ? <div className="paper-q-label">{q.label}</div> : null}
      {q.hint ? <div className="hands-hint">{q.hint}</div> : null}
      <Figure text={q.q} subject={subject} />

      <QuestionInput q={q} answer={answer} onChange={onChange} flags={flags} checked={checked} />

      {checked ? (
        <div className={`qexplain ${correct ? 'ok' : incompleteDraw ? 'pending' : 'no'}`}>
          {correct
            ? '✅ 答对了！'
            : state === 'pending'
              ? '⏳ 这道动手题等待家长确认，暂不计分，也不判错。'
              : state === 'redo'
                ? '↩ 家长要求重做，暂不计分。'
                : state === 'blank'
                  ? '⏳ 这道动手题还没有完成，暂不计分，也不判错。'
                  : `❌ 再想想看——正确答案：${correctText(q)}。`}
          {q.explain}
        </div>
      ) : null}
    </div>
  )
}

function QuestionInput({
  q,
  answer,
  onChange,
  flags,
  checked,
}: {
  q: PaperQuestion
  answer: Answer
  onChange: (v: Answer) => void
  flags: boolean[]
  checked: boolean
}) {
  switch (q.type) {
    case 'fill': {
      const vals = Array.isArray(answer) ? answer : []
      return (
        <TapFill
          answers={q.answers}
          choices={q.choices}
          value={vals}
          onChange={(next) => onChange(next)}
          disabled={checked}
          flags={checked ? flags : undefined}
          extra={q.q}
        />
      )
    }
    case 'judge': {
      const v = answer as boolean | null
      return (
        <div className="paper-options">
          {[
            { label: '√ 对', value: true },
            { label: '× 错', value: false },
          ].map((o) => (
            <button
              key={o.label}
              className={`option ${v === o.value ? 'sel' : ''} ${checked ? (v === o.value ? (flags[0] ? 'right' : 'wrong') : '') : ''}`}
              onClick={() => onChange(o.value)}
              disabled={checked}
            >
              {o.label}
            </button>
          ))}
        </div>
      )
    }
    case 'choice': {
      const v = answer as number | null
      return (
        <div className="paper-options">
          {q.options.map((o, i) => (
            <button
              key={i}
              className={`option ${v === i ? 'sel' : ''} ${checked ? (i === q.answer ? 'right' : v === i ? 'wrong' : '') : ''}`}
              onClick={() => onChange(i)}
              disabled={checked}
            >
              <span className="opt-key">{'ABCD'[i]}</span>
              {o}
            </button>
          ))}
        </div>
      )
    }
    case 'sort': {
      const chosen = Array.isArray(answer) ? (answer as string[]) : []
      const pool = q.items.filter((it) => !chosen.includes(it))
      return (
        <div className="paper-sort">
          <div className="sort-answer">
            {chosen.map((it, i) => (
              <button key={i} className="chip-item" onClick={() => onChange(chosen.filter((_, j) => j !== i))} disabled={checked}>
                {it} ×
              </button>
            ))}
            {chosen.length === 0 ? <span className="muted">点下面的词，按顺序排一排</span> : null}
          </div>
          <div className="sort-pool">
            {pool.map((it, i) => (
              <button key={i} className="pool-item" onClick={() => onChange([...chosen, it])} disabled={checked}>
                {it}
              </button>
            ))}
          </div>
        </div>
      )
    }
    case 'draw': {
      const done = answer === 'done'
      const confirmed = answer === 'confirmed'
      const needRedo = answer === 'redo'
      return (
        <div className="paper-draw">
          {q.guide ? <div className="draw-guide">🖍 {q.guide}</div> : null}
          <button
            className={`btn ${done || confirmed ? 'primary' : 'ghost'}`}
            onClick={() => onChange(done || confirmed ? null : 'done')}
            disabled={checked}
          >
            {confirmed ? '✓ 已完成，家长已确认' : done ? '✓ 我做完了（待家长确认）' : needRedo ? '重新做了一遍，我做完了' : '我做完了'}
          </button>
          {done && !checked ? (
            <div className="draw-parent" role="group" aria-label="家长确认">
              <p>👨‍👩‍👧 家长请检查：孩子的操作是否符合题目要求？确认后才计入有效分数。</p>
              <div className="ml-actions">
                <button className="btn primary" onClick={() => onChange('confirmed')}>家长已确认 ✓</button>
                <button className="btn ghost" onClick={() => onChange('redo')}>需要重做</button>
              </div>
            </div>
          ) : null}
          {needRedo && !checked ? (
            <p className="draw-redo-note">家长要求重做：让孩子重新完成后点上面的按钮，再请家长确认。</p>
          ) : null}
        </div>
      )
    }
  }
}
