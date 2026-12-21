import { useEffect, useRef, useState } from 'react'
import type { Lesson, Quiz, Subject } from './types'
import { SUBJECT_NAME, SUBJECT_TAGLINE, forSubject, findLesson, unitsOf } from './content'
import { allRecs, exportRecs, getRec, importRecs, previewRecs, resetRecs, saveRec } from './progress'
import { HandsView } from './Hands'

type View = { kind: 'home' } | { kind: 'subject'; subject: Subject } | { kind: 'lesson'; id: string }

const SUBJECT_ICON: Record<Subject, string> = { math: '🧮', chinese: '📖' }

export function App() {
  const [view, setView] = useState<View>({ kind: 'home' })
  const [, setTick] = useState(0)
  const bump = () => setTick((t) => t + 1)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  if (view.kind === 'home') return <Home onPick={(subject) => setView({ kind: 'subject', subject })} onChange={bump} />
  if (view.kind === 'subject') {
    return (
      <SubjectView
        subject={view.subject}
        onHome={() => setView({ kind: 'home' })}
        onSwitch={(s) => setView({ kind: 'subject', subject: s })}
        onOpen={(id) => setView({ kind: 'lesson', id })}
      />
    )
  }
  const lesson = findLesson(view.id)
  if (!lesson) return <div className="page">没有找到这一节内容。</div>
  return (
    <LessonView
      key={lesson.id}
      lesson={lesson}
      onBack={() => setView({ kind: 'subject', subject: lesson.subject })}
      onOpen={(id) => setView({ kind: 'lesson', id })}
      onChange={bump}
    />
  )
}

function ProgressBadge({ subject }: { subject: Subject }) {
  const ls = forSubject(subject)
  const recs = allRecs()
  const done = ls.filter((l) => recs[l.id]?.done).length
  return (
    <span className="badge">
      已完成 {done}/{ls.length}
    </span>
  )
}

function Home({ onPick, onChange }: { onPick: (s: Subject) => void; onChange: () => void }) {
  return (
    <div className="page home">
      <header className="hero">
        <div className="logo">拾阶小学</div>
        <h1>二年级上册 · 互动教材</h1>
        <p className="sub">会讲解 · 能动手 · 纯离线</p>
      </header>
      <div className="subject-cards">
        {(Object.keys(SUBJECT_NAME) as Subject[]).map((s) => (
          <button key={s} className={`subject-card ${s}`} onClick={() => onPick(s)}>
            <span className="sc-icon">{SUBJECT_ICON[s]}</span>
            <span className="sc-name">{SUBJECT_NAME[s]}</span>
            <span className="sc-tag">{SUBJECT_TAGLINE[s]}</span>
            <ProgressBadge subject={s} />
          </button>
        ))}
      </div>
      <p className="footnote">进度保存在本机浏览器里，不上传网络；换电脑或清浏览器数据会清空进度。</p>
      <BackupPanel onChange={onChange} />
    </div>
  )
}

/** 进度备份与恢复：导出为本机 JSON 文件，换设备/清缓存前先存一份。 */
function BackupPanel({ onChange }: { onChange: () => void }) {
  const [msg, setMsg] = useState('')
  const [pending, setPending] = useState<{ raw: string; count: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const save = () => {
    try {
      const raw = exportRecs()
      const a = document.createElement('a')
      const d = new Date()
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
      a.download = `拾阶小学-学习进度-${stamp}.json`
      a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      setMsg('已生成进度备份文件，请保存到“文件”或电脑里。')
    } catch {
      setMsg('导出失败。请确认浏览器允许下载文件。')
    }
  }

  const pick = async (file?: File) => {
    setMsg('')
    setPending(null)
    if (!file) return
    try {
      if (file.size > 512 * 1024) throw new Error('备份文件超过 512 KB，不像是本教材的进度备份。')
      const raw = await file.text()
      const count = previewRecs(raw)
      setPending({ raw, count })
      setMsg(`校验通过，共 ${count} 条记录。导入后会替换本机全部学习进度。`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '无法读取这个文件。')
    }
  }

  const confirmImport = () => {
    if (!pending) return
    try {
      const n = importRecs(pending.raw)
      setPending(null)
      setMsg(`已导入 ${n} 条学习记录，进度已更新。`)
      onChange()
    } catch (e) {
      setPending(null)
      setMsg(e instanceof Error ? e.message : '导入失败。')
    }
  }

  return (
    <details className="backup">
      <summary>进度与备份</summary>
      <p>进度只存在这台设备的浏览器里。换设备、清理浏览器数据或重置前，先导出备份；导入会替换本机全部进度。</p>
      <div className="backup-actions">
        <button type="button" className="btn ghost" onClick={save}>
          导出进度
        </button>
        <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
          导入进度
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void pick(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {pending && (
        <div className="backup-confirm">
          <button type="button" className="btn primary" onClick={confirmImport}>
            确认导入
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setPending(null)
              setMsg('已取消，进度未更改。')
            }}
          >
            取消
          </button>
        </div>
      )}
      {msg ? (
        <p className="backup-msg" role="status">
          {msg}
        </p>
      ) : null}
    </details>
  )
}

function SubjectView(props: { subject: Subject; onHome: () => void; onSwitch: (s: Subject) => void; onOpen: (id: string) => void }) {
  const { subject, onHome, onSwitch, onOpen } = props
  const units = unitsOf(subject)
  const recs = allRecs()
  return (
    <div className="page">
      <TopBar
        onHome={onHome}
        right={
          <div className="switch">
            {(Object.keys(SUBJECT_NAME) as Subject[]).map((s) => (
              <button key={s} className={`chip ${s === subject ? 'active' : ''}`} onClick={() => onSwitch(s)}>
                {SUBJECT_NAME[s]}
              </button>
            ))}
          </div>
        }
      />
      <div className={`subject-head ${subject}`}>
        <div>
          <h2>
            {SUBJECT_ICON[subject]} {SUBJECT_NAME[subject]} · 二年级上册
          </h2>
          <p>{SUBJECT_TAGLINE[subject]}</p>
        </div>
        <ProgressBadge subject={subject} />
      </div>
      {units.map((u) => (
        <section key={u.unitNo} className="unit">
          <h3>
            <span className="unit-no">{u.unitNo}</span>
            {u.unit}
          </h3>
          <div className="lesson-grid">
            {u.lessons.map((l) => {
              const r = recs[l.id] || {}
              return (
                <button key={l.id} className={`lesson-card ${r.done ? 'done' : ''}`} onClick={() => onOpen(l.id)}>
                  <span className="lc-no">{l.no}</span>
                  <span className="lc-main">
                    <span className="lc-title">{l.title}</span>
                    <span className="lc-sub">
                      {l.page ? `教材第 ${l.page} 页` : ''}
                      {r.hands ? ' · ✋ 已动手' : ''}
                    </span>
                  </span>
                  <span className="lc-state">{r.done ? '✓' : '›'}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function TopBar({ onHome, right, title }: { onHome: () => void; right?: React.ReactNode; title?: string }) {
  return (
    <div className="topbar">
      <button className="back" onClick={onHome}>
        ← 首页
      </button>
      {title && <span className="topbar-title">{title}</span>}
      <span style={{ flex: 1 }} />
      {right}
    </div>
  )
}

function LessonView(props: { lesson: Lesson; onBack: () => void; onOpen: (id: string) => void; onChange: () => void }) {
  const { lesson, onBack, onOpen, onChange } = props
  const [step, setStep] = useState(0)
  const rec = getRec(lesson.id)
  const list = forSubject(lesson.subject)
  const idx = list.findIndex((l) => l.id === lesson.id)
  const next = list[idx + 1]
  const [quizScore, setQuizScore] = useState<{ right: number; total: number } | null>(null)

  return (
    <div className="page lesson-page">
      <TopBar onHome={onBack} title={`${SUBJECT_NAME[lesson.subject]} · ${lesson.unit}`} />
      <div className="lesson-head">
        <div className="lh-no">{lesson.no}</div>
        <div>
          <h2>{lesson.title}</h2>
          <p>
            {lesson.unit}
            {lesson.page ? ` · 教材第 ${lesson.page} 页` : ''}
          </p>
        </div>
      </div>
      <ol className="steps">
        {['讲解', '动手', '检测'].map((t, i) => (
          <li key={t}>
            <button
              className={`step-tab ${step === i ? 'active' : ''} ${i === 0 && true ? 'ok' : ''}`}
              onClick={() => setStep(i)}
            >
              <span className="step-dot">{i + 1}</span>
              <span>{t}</span>
              {i === 1 && rec.hands ? <span className="mini-check">✓</span> : null}
              {i === 2 && rec.done ? <span className="mini-check">✓</span> : null}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="panel explain">
          <div className="intro-card">
            <span className="mascot">🦉</span>
            <p>{lesson.intro}</p>
          </div>
          {lesson.story.map((s, i) => (
            <p key={i} className="story">
              {s}
            </p>
          ))}
          {lesson.explain.map((b, i) => (
            <div key={i} className={`eblock kind-${b.kind || 'why'}`}>
              <div className="eb-title">{blockLabel(b.kind)} {b.title}</div>
              {b.text ? <p>{b.text}</p> : null}
              {b.table ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        {b.table.head.map((h, j) => (
                          <th key={j}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.table.rows.map((row, j) => (
                        <tr key={j}>
                          {row.map((c, k) => (
                            <td key={k}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ))}
          {lesson.tip ? <div className="tip">💡 {lesson.tip}</div> : null}
          <div className="actions">
            <button className="btn primary" onClick={() => setStep(1)}>
              我会了，去动手 →
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="panel hands">
          <HandsView
            key={lesson.id}
            hands={lesson.hands}
            onDone={() => {
              saveRec(lesson.id, { hands: true })
              onChange()
            }}
          />
          <div className="actions">
            <button className="btn ghost" onClick={() => setStep(0)}>
              ← 再看讲解
            </button>
            <button className="btn primary" onClick={() => setStep(2)}>
              去检测 →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <QuizView
          quiz={lesson.quiz}
          done={!!rec.done}
          onFinish={(right, total) => {
            setQuizScore({ right, total })
            saveRec(lesson.id, { done: true, score: right })
            onChange()
          }}
        />
      )}

      {step === 2 && quizScore && (
        <div className="result">
          <div className="result-score">
            答对 {quizScore.right} / {quizScore.total} 题 🎉
          </div>
          <div className="actions">
            <button className="btn ghost" onClick={() => setStep(1)}>
              ← 再动手
            </button>
            {next && next.subject === lesson.subject ? (
              <button className="btn primary" onClick={() => onOpen(next.id)}>
                下一节：{next.title} →
              </button>
            ) : (
              <button className="btn primary" onClick={onBack}>
                本科目学完了，回目录
              </button>
            )}
          </div>
        </div>
      )}

      <div className="lesson-foot">
        <button
          className="linklike"
          onClick={() => {
            if (confirm(`清空${SUBJECT_NAME[lesson.subject]}的学习进度？另一科不受影响。`)) {
              resetRecs(forSubject(lesson.subject).map((l) => l.id))
              onChange()
            }
          }}
        >
          重置进度
        </button>
      </div>
    </div>
  )
}

function blockLabel(kind?: string) {
  switch (kind) {
    case 'why':
      return '🤔 为什么'
    case 'how':
      return '🧭 怎么做'
    case 'note':
      return '📌 记一记'
    case 'poem':
      return '🖋'
    case 'table':
      return '📊'
    case 'method':
      return '🔑 好方法'
    default:
      return '💬'
  }
}

function QuizView({ quiz, done, onFinish }: { quiz: Quiz[]; done: boolean; onFinish: (right: number, total: number) => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  const [finished, setFinished] = useState(false)

  const all = quiz.length
  const answered = Object.keys(picked).length

  const choose = (qi: number, oi: number) => {
    if (picked[qi] !== undefined) return
    const next = { ...picked, [qi]: oi }
    setPicked(next)
    if (Object.keys(next).length === all && !finished) {
      setFinished(true)
      const right = quiz.reduce((n, q, i) => n + (next[i] === q.answer ? 1 : 0), 0)
      onFinish(right, all)
    }
  }

  return (
    <div className="panel quiz">
      {done && !finished ? <div className="tip">这一节你已经做过了，再来复习一遍吧！</div> : null}
      {quiz.map((q, qi) => {
        const p = picked[qi]
        return (
          <div key={qi} className="qcard">
            <div className="qtitle">
              <span className="qno">{qi + 1}</span>
              {q.q}
            </div>
            <div className="options">
              {q.options.map((o, oi) => {
                let cls = 'option'
                if (p !== undefined) {
                  if (oi === q.answer) cls += ' right'
                  else if (oi === p) cls += ' wrong'
                  cls += ' locked'
                }
                return (
                  <button key={oi} className={cls} onClick={() => choose(qi, oi)} disabled={p !== undefined}>
                    <span className="opt-key">{'ABCD'[oi]}</span>
                    {o}
                  </button>
                )
              })}
            </div>
            {p !== undefined && (
              <div className={`qexplain ${p === q.answer ? 'ok' : 'no'}`}>
                {p === q.answer ? '✅ 答对了！' : '❌ 再想想看——'}
                {q.explain}
              </div>
            )}
          </div>
        )
      })}
      {answered === all && !finished && <div className="tip">全部答完了。</div>}
    </div>
  )
}
