import { useMemo, useState } from 'react'
import type { Paper, PaperQuestion } from './types'
import type { WrongItem } from './progress'
import { Figure } from './visuals'
import { TapFill } from './TapAnswer'
import { Stem } from './Stem'

type Answer = string | number | boolean | string[] | null

/** 规范化文本：去首尾空格、全角转半角、统一大小写。 */
function norm(s: string): string {
  return s
    .trim()
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ')
    .toLowerCase()
}

function totalScore(paper: Paper): number {
  return paper.sections.reduce((n, s) => n + s.questions.reduce((m, q) => m + q.score, 0), 0)
}

function scoreOf(q: PaperQuestion): number {
  return q.score
}

/** 判定一题。返回 [得分, 逐空对错]。 */
function judge(q: PaperQuestion, ans: Answer): [number, boolean[]] {
  const blanks = q.type === 'fill' ? q.answers.length : 1
  switch (q.type) {
    case 'fill': {
      const vals = Array.isArray(ans) ? ans : []
      const per = q.score / blanks
      const flags = q.answers.map((opts, i) => opts.some((o) => norm(o) === norm(String(vals[i] ?? ''))))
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
      // 操作题由孩子自己确认完成，点「我做完了」即算完成。
      return [ans === 'done' ? q.score : 0, [ans === 'done']]
  }
}

function isCorrect(q: PaperQuestion, ans: Answer): boolean {
  const [, flags] = judge(q, ans)
  return flags.length > 0 && flags.every(Boolean)
}

/** 把一道题的可读答案转成文本，用于写进错题本。 */
function answerText(q: PaperQuestion, ans: Answer): string {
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
      return ans === 'done' ? '已完成动手操作' : '未作答'
  }
}

function correctText(q: PaperQuestion): string {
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
      return '完成动手操作'
  }
}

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
  onFinish: (score: number, total: number, newWrongs: WrongItem[], fixedKeys: string[]) => void
}) {
  // 答案按「大题索引-小题索引」存放
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [checked, setChecked] = useState(false)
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
    () => visible.reduce((n, s) => n + s.questions.reduce((m, x) => m + scoreOf(x.q), 0), 0),
    [visible],
  )
  const questionCount = visible.reduce((n, s) => n + s.questions.length, 0)
  const flat = useMemo(
    () => visible.flatMap((sec) => sec.questions.map((x) => ({ ...x, section: sec.title }))),
    [visible],
  )
  const safeCur = Math.min(cur, Math.max(0, flat.length - 1))
  const current = flat[safeCur]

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

  const score = visible.reduce((n, s) => {
    return n + s.questions.reduce((m, { q, key }) => m + judge(q, answers[key] ?? null)[0], 0)
  }, 0)

  const check = () => {
    setChecked(true)
    const newWrongs: WrongItem[] = []
    const fixedKeys: string[] = []
    for (const sec of visible) {
      for (const { q, key } of sec.questions) {
        const ans = answers[key] ?? null
        if (isCorrect(q, ans)) {
          if (mode === 'wrong') fixedKeys.push(key)
        } else {
          newWrongs.push({
            subject: paper.subject,
            gradeId,
            paperId: paper.id,
            key,
            q: q.q,
            answer: correctText(q),
            mine: answerText(q, ans),
            explain: q.explain,
            at: new Date().toISOString(),
            times: 1,
          })
        }
      }
    }
    onFinish(Math.round(score * 2) / 2, total, newWrongs, fixedKeys)
  }

  const redo = () => {
    setAnswers({})
    setChecked(false)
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
              得分 <strong>{Math.round(score * 2) / 2}</strong> / {total}
              {score === total ? ' 🎉 满分！' : ' 💪 继续加油！'}
            </div>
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
  const correct = flags.length > 0 && flags.every(Boolean)
  return (
    <div className={`paper-q ${checked ? (correct ? 'q-right' : 'q-wrong') : ''}`}>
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
        <div className={`qexplain ${correct ? 'ok' : 'no'}`}>
          {correct ? '✅ 答对了！' : `❌ 再想想看——正确答案：${correctText(q)}。`}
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
      return (
        <div className="paper-draw">
          {q.guide ? <div className="draw-guide">🖍 {q.guide}</div> : null}
          <button className={`btn ${done ? 'primary' : 'ghost'}`} onClick={() => onChange(done ? null : 'done')} disabled={checked}>
            {done ? '✓ 我做完了' : '我做完了'}
          </button>
        </div>
      )
    }
  }
}
