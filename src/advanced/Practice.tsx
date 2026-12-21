import { flushSync } from 'react-dom'
import { useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, Lightbulb, RotateCcw, BookOpen, Clock3, Check } from 'lucide-react'
import { Formula, Text } from '../ui'
import { models, sequence, problem, type Challenge } from './data'
import { grade, tip } from './answers'
import type { Props, Entry } from './Record'
import { wait } from './Record'

export function MathAnswer({
  kind,
  value,
  change,
}: {
  kind: Challenge['kind']
  value: string
  change: (s: string) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  function insert(s: string) {
    const el = ref.current!,
      start = el.selectionStart ?? value.length,
      end = el.selectionEnd ?? start
    if (value.length >= 120 && start === end) return
    // Position the caret before the next hardware or IME input can arrive.
    flushSync(() => change(value.slice(0, start) + s + value.slice(end)))
    el.focus({ preventScroll: true })
    el.setSelectionRange(start + s.length, start + s.length)
  }
  return (
    <div className="math-entry">
      <input
        ref={ref}
        aria-label="填写答案"
        autoComplete="off"
        spellCheck={false}
        inputMode={kind === 'set' ? 'text' : 'decimal'}
        maxLength={120}
        value={value}
        onChange={(e) => change(e.target.value)}
        placeholder={
          kind === 'set' ? '请用区间表示答案' : kind === 'pair' ? '两个数，用逗号隔开' : '填写数字'
        }
      />
      <div className="keys">
        {(kind === 'set'
          ? ['(', ')', '[', ']', ',', '−', '∞', '∪']
          : kind === 'pair'
            ? ['−', ',']
            : ['−']
        ).map((k) => (
          <button onMouseDown={(e) => e.preventDefault()} key={k} onClick={() => insert(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  )
}
function Attempt({
  q,
  w,
  write,
  paper = false,
  sent,
}: {
  q: Challenge
  w: Entry
  write: (e: Entry) => void
  paper?: boolean
  sent?: () => void
}) {
  const v = w.input || '',
    count = w.hints || 0,
    ok = w.result === 'right',
    bad = w.result === 'wrong'
  const [err, setError] = useState('')
  const edit = (input: string) => {
    setError('')
    write({ input, result: undefined })
  }
  function submit() {
    if (paper && !w.note?.trim()) {
      setError('请先在纸上作答，并留下自己的思路。暂时不会也可以写明卡在哪里。')
      return
    }
    const result = grade(q.kind, v, q.answer)
    if (result === 'invalid') {
      setError(
        q.kind === 'set'
          ? '请检查区间格式。两端用括号，数字间用逗号，多段可用 ∪ 连接。无穷一侧用圆括号。'
          : q.kind === 'pair'
            ? '需要填写两个数，中间用逗号隔开。'
            : '请先填写或选择答案。',
      )
      return
    }
    setError('')
    write({
      result,
      attempts: [
        ...(w.attempts || []),
        { at: Date.now(), answer: v, notes: w.note || '', hints: count, correct: result === 'right' },
      ],
    })
    sent?.()
  }
  return (
    <div className="solve">
      {!paper && (
        <h3>
          <Text text={q.prompt} />
        </h3>
      )}
      {!ok && paper && (
        <label className="explain">
          纸笔作答后，简述你的思路
          <textarea
            value={w.note || ''}
            rows={2}
            maxLength={700}
            onChange={(e) => {
              setError('')
              write({ note: e.target.value })
            }}
            placeholder="写下关键推理，保留纸上的完整过程。"
          />
        </label>
      )}
      {ok ? (
        <p className="feedback ok" role="status">
          <strong>{paper ? '结果正确。' : '这一步正确。'}</strong> {q.options?.[+q.answer] || q.answer}　
          <Text text={q.why} />
        </p>
      ) : (
        <>
          {q.options ? (
            <div className="options">
              {q.options.map((s, i) => (
                <button key={s} aria-pressed={v === String(i)} onClick={() => edit(String(i))}>
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <MathAnswer kind={q.kind} value={v} change={edit} />
          )}
          <div className="qbuttons">
            <button className="primary check-answer" onClick={submit}>
              {paper ? '提交本题' : '检查这一步'}
            </button>
            {!paper && count < q.hints.length && (
              <button className="hint" onClick={() => write({ hints: count + 1 })}>
                <Lightbulb size={17} />
                提示 {count}/{q.hints.length}
              </button>
            )}
          </div>
          {!paper &&
            q.hints.slice(0, count).map((s) => (
              <div className="tip" key={s}>
                {s}
              </div>
            ))}
          {!paper && count === q.hints.length && (
            <button className="rewind demonstration" onClick={() => write({ hints: count + 1 })}>
              仍然卡住？展开这一步的示范
            </button>
          )}
          {!paper && count > q.hints.length && (
            <div className="note-box">
              <b>对照示范 · 已记录使用提示</b>
              <Text text={q.why} />
              <p>本步填写　{q.options?.[+q.answer] || q.answer}</p>
            </div>
          )}
          {err && (
            <p className="feedback" role="alert">
              {err}
            </p>
          )}
          {bad && !err && (
            <p role="status" className="feedback">
              {paper ? '这次结果还不正确。先独立检查，再次提交会保留首答。' : tip(q, v)}
            </p>
          )}
        </>
      )}
    </div>
  )
}
export function Guided({ p, set, go }: Props) {
  const m = models[p.model],
    steps = sequence(m),
    i = p.step[p.model],
    q = steps[i],
    key = m.id + '.' + q.id,
    w = p.entries[key] || {}
  function position(n: number) {
    set({ step: p.step.map((v, k) => (k === p.model ? n : v)) })
    window.scrollTo(0, 0)
  }
  const reset = () => set({ entries: { ...p.entries, [key]: { attempts: w.attempts } } })
  return (
    <>
      <div className="segments">
        {models.slice(0, 2).map((a, n) => (
          <button key={a.id} aria-pressed={p.model === n} onClick={() => set({ model: n })}>
            {a.name}
          </button>
        ))}
      </div>
      <p>求所有使下面不等式成立的实数 x。</p>
      <div className="hero-formula">
        <Formula value={problem(m)} />
      </div>
      <div className="steps-track">
        {steps.map((s, n) => (
          <button
            key={s.id}
            aria-current={i === n ? 'step' : undefined}
            aria-label={'第' + (n + 1) + '步'}
            onClick={() => position(n)}
          >
            {p.entries[m.id + '.' + s.id]?.result === 'right' ? <Check size={15} /> : n + 1}
          </button>
        ))}
      </div>
      <h2>{q.title}</h2>
      {i > 0 && (
        <details className="history">
          <summary>查看前面的计算</summary>
          {steps.slice(0, i).map((s) => (
            <p key={s.id}>
              {s.title}　
              {p.entries[m.id + '.' + s.id]?.result === 'right' ? <Text text={s.why} /> : '尚未通过'}
            </p>
          ))}
        </details>
      )}
      <Attempt
        key={key}
        q={q}
        w={w}
        write={(e) => set({ entries: { ...p.entries, [key]: { ...w, ...e } } })}
      />
      {i === 5 && w.result === 'right' && (
        <div className="note-box">
          <b>从 t 的三个端点回到 x</b>
          <Formula
            value={p.model === 0 ? '1=2^0,\\quad 2=2^1,\\quad 4=2^2' : '2=2^1,\\quad 4=2^2,\\quad 8=2^3'}
          />
          <p>t 越接近 0，x 就越小。例如 x 每减少 1，t 只会减半，不会变成 0。所以最左边没有有限端点。</p>
          <Formula
            value={
              p.model === 0
                ? 'x\\le0\\quad \\text{或}\\quad1\\le x\\le2'
                : 'x\\le1\\quad \\text{或}\\quad2\\le x\\le3'
            }
          />
        </div>
      )}
      <div className="aux">
        <button onClick={() => go(1, { foundation: q.skill, back: 3 })}>
          <BookOpen size={16} />
          回看前置知识
        </button>
        {w.result === 'right' && (
          <button onClick={reset}>
            <RotateCcw size={16} />
            重算
          </button>
        )}
      </div>
      <div className="bottom">
        <button className="prev" onClick={() => (i ? position(i - 1) : go(2))}>
          <ChevronLeft size={17} />
          上一步
        </button>
        <button
          className="primary proceed"
          disabled={w.result !== 'right'}
          onClick={() => (i < 5 ? position(i + 1) : p.model === 0 ? go(3, { model: 1 }) : go(4))}
        >
          {i < 5 ? '下一步' : p.model === 0 ? '试试变式' : '去独立测试'}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}
const checks = [
  '我的纸上写明了为什么这样换元。',
  '我写出了新变量的限制和两条边界。',
  '我检查了回代方向和端点。',
]
export function Independent({ p, set, go, now }: { now: number } & Props) {
  const recall = p.page === 5
  const m = models[recall ? 4 : 2 + p.exam],
    w = p.entries[m.id] || {}
  const marked = w.checks || []
  const write = (e: Entry) => set({ entries: { ...p.entries, [m.id]: { ...w, ...e } } })
  if (recall && (!p.due || now < p.due))
    return (
      <div className="pending">
        <Clock3 size={42} />
        <h2>{p.due ? '留一点时间再做' : '先完成两道独立题'}</h2>
        <p>
          {p.due
            ? '开放时间为 ' +
              new Date(p.due).toLocaleString('zh-CN', { hour12: false }) +
              '。到时重新打开本页即可。'
            : '两题都首次提交后，间隔 24 小时开放一道新题。先前的对错不会阻止复习。'}
        </p>
        <button className="primary" onClick={() => go(p.due ? 3 : 4)}>
          {p.due ? '返回分步训练' : '去独立测试'}
          <ArrowRight size={17} />
        </button>
      </div>
    )
  const q: Challenge = {
    id: m.id,
    kind: 'set',
    title: m.name,
    prompt: '',
    answer: m.answer,
    skill: 2,
    why: '',
    hints: [],
  }
  return (
    <>
      {!recall && (
        <div className="segments">
          {models.slice(2, 4).map((a, i) => (
            <button key={a.id} aria-pressed={p.exam === i} onClick={() => go(4, { exam: i })}>
              {i + 1}　{a.name}
            </button>
          ))}
        </div>
      )}
      <h2 className="paper-title">{recall ? '隔日独立练习' : '纸笔独立作答'}</h2>
      <p>求满足下列条件的所有实数 x。请先在纸上完整解答，再输入结果。</p>
      <div className="hero-formula">
        <Formula value={problem(m)} />
      </div>
      <Attempt
        key={m.id}
        q={q}
        w={w}
        write={write}
        paper
        sent={() => {
          if (!recall && !p.due && p.entries[models[3 - p.exam].id]?.attempts?.length)
            set({ due: Date.now() + wait })
        }}
      />
      {w.attempts?.length ? (
        <p className="subtle">
          首答{w.attempts[0].correct ? '正确' : '不正确'} · 已提交 {w.attempts.length}{' '}
          次。仅核对区间，书写过程待自查。
        </p>
      ) : null}
      {w.result === 'wrong' && (
        <button className="outline" onClick={() => go(0, { back: p.page })}>
          暂停测试，做基础诊断
        </button>
      )}
      {w.result === 'right' && (
        <div className="self">
          <p>我的思路　{w.note}</p>
          <h3>对照纸上的过程</h3>
          {m.proof.map((line) => (
            <p key={line}>
              <Text text={line} />
            </p>
          ))}
          {checks.map((label, i) => (
            <label key={label}>
              <input
                type="checkbox"
                checked={marked.includes(i)}
                onChange={() =>
                  write({ checks: marked.includes(i) ? marked.filter((n) => n !== i) : [...marked, i] })
                }
              />
              {label}
            </label>
          ))}
        </div>
      )}
      <div className="bottom">
        {w.result === 'right' && (
          <button
            className="outline"
            onClick={() => write({ input: '', result: undefined, note: '', checks: [] })}
          >
            <RotateCcw size={16} />
            重新作答
          </button>
        )}
        {!recall && (
          <button
            className="primary proceed"
            onClick={() =>
              p.exam === 0
                ? go(4, { exam: 1 })
                : p.entries.paper?.attempts?.length
                  ? go(5)
                  : go(4, { exam: 0 })
            }
          >
            {p.exam === 0 ? '去迁移题' : p.entries.paper?.attempts?.length ? '查看复习' : '去填空题'}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </>
  )
}
