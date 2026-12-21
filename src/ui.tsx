import { lazy, Suspense, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Lightbulb, Check, ArrowRight, RotateCcw, BookOpen } from 'lucide-react'
import type { Quiz, State, Update } from './course'
const Field = lazy(() => import('./Input'))
export function Formula({ value }: { value: string }) {
  return (
    <span
      className="formula"
      data-latex={value}
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(value, { throwOnError: false, trust: false }),
      }}
    />
  )
}
export function Text({ text }: { text?: string }) {
  const safe = text ?? ''
  const parts = safe.split('$')
  if (parts.length % 2 === 0) return <>{safe}</>
  return <>{parts.map((x, i) => (i % 2 ? <Formula key={i} value={x} /> : x))}</>
}
export function QuizBox({
  quiz: q,
  w,
  update,
  review,
  independent,
}: {
  quiz: Quiz
  w: State
  update: Update
  review: () => void
  independent: boolean
}) {
  const [busy, set] = useState(false),
    [open, diagnose] = useState(false)
  const right = w.result === 'right',
    wrong = w.result === 'wrong',
    hints = w.hint || 0,
    selected = w.choice || [],
    d = q.check
  const clear = { result: undefined, diagnosis: undefined }
  function edit(v: string) {
    update({ ...clear, input: v })
  }
  async function submit() {
    const v = (w.input || '').trim().normalize('NFKC').replaceAll('−', '-')
    if (q.kind === 'math') {
      set(true)
      try {
        const { equivalent } = await import('./grade')
        update({ result: equivalent(v, q.answer as string) })
      } finally {
        set(false)
      }
    } else if (q.kind === 'number')
      update({
        result: !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(v)
          ? 'invalid'
          : Number(v) === q.answer
            ? 'right'
            : 'wrong',
      })
    else
      update({
        result: !selected.length
          ? 'invalid'
          : JSON.stringify([...selected].sort((a, b) => a - b)) === JSON.stringify(q.answer)
            ? 'right'
            : 'wrong',
      })
  }
  return (
    <section className="quiz">
      <div className="qname">
        {
          ({ single: '单选题', multi: '多选题', number: '数字填空', math: '数学表达式' } as const)[
            q.kind
          ]
        }
      </div>
      <h3>
        <Text text={q.prompt} />
      </h3>
      {q.options ? (
        <div className={'options ' + (q.options.every((t) => t.length <= 2) ? 'brief' : '')}>
          {q.options.map((op, i) => (
            <button
              key={i}
              aria-pressed={selected.includes(i)}
              onClick={() =>
                update({
                  ...clear,
                  choice:
                    q.kind === 'single'
                      ? [i]
                      : selected.includes(i)
                        ? selected.filter((n) => n !== i)
                        : [...selected, i],
                })
              }
            >
              <i className={q.kind}>{selected.includes(i) && <Check size={15} />}</i>
              <Text text={op} />
            </button>
          ))}
        </div>
      ) : q.kind === 'number' ? (
        <input
          type="text"
          inputMode="decimal"
          aria-label="数字答案"
          placeholder="在这里输入数字"
          value={w.input || ''}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit()
          }}
        />
      ) : (
        <div className="expression">
          <Formula value="y=" />
          <Suspense fallback="载入输入框…">
            <Field value={w.input || ''} change={edit} />
          </Suspense>
        </div>
      )}
      {!independent &&
        q.hints?.slice(0, hints).map((t, i) => (
          <div className="tip" key={i}>
            <Lightbulb size={18} />
            提示 {i + 1}　{t}
          </div>
        ))}
      <div className="qbuttons">
        {right ? (
          <button
            className="outline"
            onClick={() => {
              update({ ...clear, choice: [], input: '', hint: 0 })
              diagnose(false)
            }}
          >
            <RotateCcw size={16} />
            再练一次
          </button>
        ) : (
          <button className="primary submit" onClick={submit} disabled={busy}>
            检查答案
          </button>
        )}
        {!independent && !right && q.hints && hints < q.hints.length && (
          <button className="hint" onClick={() => update({ hint: hints + 1 })}>
            <Lightbulb size={18} />
            {hints ? '下一条提示' : '给我提示'} ({hints}/{q.hints.length})
          </button>
        )}
      </div>
      {w.result && (
        <div className={'feedback ' + (right ? 'ok' : '')} role="status">
          {right ? (
            <>
              <strong>答对了！</strong>
              <Text text={q.why} />
            </>
          ) : wrong ? (
            '这次还没答对。可以改完再试，也可以先做一个小检查。'
          ) : q.kind === 'math' ? (
            '请输入含 x 的一次式或常数，可用括号和数字分母。请检查是否有空位或除以 0。'
          ) : q.options ? (
            '请先选择答案。'
          ) : (
            '请填写一个数字。'
          )}
          {wrong && !(open || w.diagnosis !== undefined) && (
            <button className="outline" onClick={() => diagnose(true)}>
              做个小检查 <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
      {wrong && (open || w.diagnosis !== undefined) && (
        <div className="diagnosis">
          <b>基础小检查</b>
          <p>
            <Text text={d.prompt} />
          </p>
          <div className="zones">
            {d.options.map((op, i) => (
              <button key={i} aria-pressed={w.diagnosis === i} onClick={() => update({ diagnosis: i })}>
                {op}
              </button>
            ))}
          </div>
          {w.diagnosis !== undefined && (
            <>
              <p>
                {w.diagnosis === d.right
                  ? '这一步答对了。再读一次原题，看看有没有漏掉条件。'
                  : '这里可以再练一练。' + d.explain}
              </p>
              <button className="outline" onClick={review}>
                <BookOpen size={17} />
                回看相关讲解
              </button>
            </>
          )}
        </div>
      )}
    </section>
  )
}
