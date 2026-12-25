import { useEffect, useRef, useState } from 'react'
import type { Lesson, Quiz, Subject } from './types'
import {
  SUBJECT_NAME, SUBJECT_TAGLINE, forSubject, findLesson, findPaper, papersOf, unitsOf,
  grades, plannedGrades, DEFAULT_GRADE, GradeInfo,
} from './content'
import {
  allRecs, exportRecs, getRec, importRecs, previewRecs, resetRecs, saveRec,
  allWrong, wrongOf, wrongCount, addWrong, resetWrong, WrongItem,
  markWrongRight, setWrongStage, FAIL_STAGE_NAME, FailStage,
} from './progress'
import { HandsView } from './Hands'
import { Stem } from './Stem'
import { PaperView } from './Paper'
import { D0View, LearningMap } from './DiagView'
import { NineStepView } from './NineStep'
import { V1PaperView, V1MapView, V1ManualView } from './V1View'
import { MathLabView } from './MathLab'
import { CnPracticeView } from './ChinesePractice'
import type { V1Phase } from './v1Model'
import { Figure, LessonScene } from './visuals'
import { findD0, kpsOfLesson } from './diagContent'
import { localDate, recordAnswer } from './diagnosis'
import { chooseOption, createFlow, summarize, type QuizFlow, type QuizSummary } from './quizFlow'

type PaperMode = 'full' | 'wrong'
type View =
  | { kind: 'home' }
  | { kind: 'subject'; subject: Subject }
  | { kind: 'lesson'; id: string }
  | { kind: 'paper'; id: string; mode: PaperMode }
  | { kind: 'wrongbook'; subject?: Subject }
  | { kind: 'diag' }
  | { kind: 'd0'; id: string }
  | { kind: 'nine'; kpId: string }
  | { kind: 'v1paper'; subject: Subject; phase: V1Phase }
  | { kind: 'v1map' }
  | { kind: 'v1manual' }
  | { kind: 'mathlab'; unit?: number }
  | { kind: 'cnpractice' }

const SUBJECT_ICON: Record<Subject, string> = { math: '🧮', chinese: '📖' }
const GRADE_KEY = 'zj-primary-grade'

function loadGrade(): string {
  try {
    const v = localStorage.getItem(GRADE_KEY)
    if (v && grades.some((g) => g.id === v)) return v
  } catch { /* ignore */ }
  return DEFAULT_GRADE
}

function gradeName(id: string): string {
  return grades.find((g) => g.id === id)?.name || id
}

function gradeOf(id: string): GradeInfo {
  return grades.find((g) => g.id === id) || grades[0]
}

export function App() {
  const [view, setView] = useState<View>({ kind: 'home' })
  const [gradeId, setGradeId] = useState<string>(loadGrade)
  const [, setTick] = useState(0)
  const bump = () => setTick((t) => t + 1)

  const pickGrade = (id: string) => {
    setGradeId(id)
    try { localStorage.setItem(GRADE_KEY, id) } catch { /* ignore */ }
    setView({ kind: 'home' })
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view, gradeId])

  if (view.kind === 'home')
    return (
      <Home
        gradeId={gradeId}
        onGrade={pickGrade}
        onPick={(subject) => setView({ kind: 'subject', subject })}
        onOpenPaper={(id, mode = 'full') => setView({ kind: 'paper', id, mode })}
        onWrongBook={(subject) => setView({ kind: 'wrongbook', subject })}
        onDiag={() => setView({ kind: 'diag' })}
        onChange={bump}
      />
    )
  if (view.kind === 'diag') {
    return (
      <LearningMap
        gradeId={gradeId}
        onStartD0={(id) => setView({ kind: 'd0', id })}
        onOpenLesson={(id) => setView({ kind: 'lesson', id })}
        onStartNine={(kpId) => setView({ kind: 'nine', kpId })}
        onOpenV1Paper={(subject, phase) => setView({ kind: 'v1paper', subject, phase })}
        onOpenV1Map={() => setView({ kind: 'v1map' })}
        onOpenV1Manual={() => setView({ kind: 'v1manual' })}
        onBack={() => setView({ kind: 'home' })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'v1paper') {
    return (
      <V1PaperView
        key={`${view.subject}-${view.phase}`}
        subject={view.subject}
        phase={view.phase}
        onBack={() => setView({ kind: 'diag' })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'v1map') {
    return (
      <V1MapView
        onBack={() => setView({ kind: 'diag' })}
        onOpenPaper={(subject, phase) => setView({ kind: 'v1paper', subject, phase })}
        onStartNine={(kpId) => setView({ kind: 'nine', kpId })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'mathlab') {
    return (
      <MathLabView
        initialUnit={view.unit}
        onBack={() => setView({ kind: 'subject', subject: 'math' })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'cnpractice') {
    return (
      <CnPracticeView
        onBack={() => setView({ kind: 'subject', subject: 'chinese' })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'v1manual') {
    return <V1ManualView onBack={() => setView({ kind: 'diag' })} />
  }
  if (view.kind === 'nine') {
    return (
      <NineStepView
        key={view.kpId}
        gradeId={gradeId}
        kpId={view.kpId}
        onExit={() => setView({ kind: 'diag' })}
        onOpenLesson={(id) => setView({ kind: 'lesson', id })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'd0') {
    const paper = findD0(view.id)
    if (!paper) return <div className="page">没有找到这张摸底卷。</div>
    return (
      <D0View
        key={paper.id}
        paper={paper}
        gradeId={gradeId}
        onDone={bump}
        onBack={() => setView({ kind: 'diag' })}
      />
    )
  }
  if (view.kind === 'wrongbook') {
    return (
      <WrongBookView
        gradeId={gradeId}
        initialSubject={view.subject}
        onHome={() => setView({ kind: 'home' })}
        onOpenPaper={(id) => setView({ kind: 'paper', id, mode: 'wrong' })}
        onChange={bump}
      />
    )
  }
  if (view.kind === 'subject') {
    return (
      <SubjectView
        gradeId={gradeId}
        subject={view.subject}
        onHome={() => setView({ kind: 'home' })}
        onSwitch={(s) => setView({ kind: 'subject', subject: s })}
        onOpen={(id) => setView({ kind: 'lesson', id })}
        onOpenPaper={(id, mode) => setView({ kind: 'paper', id, mode: mode ?? 'full' })}
        onWrongBook={() => setView({ kind: 'wrongbook', subject: view.subject })}
        onOpenLab={(unit) => setView({ kind: 'mathlab', unit })}
        onOpenCnPractice={() => setView({ kind: 'cnpractice' })}
      />
    )
  }
  if (view.kind === 'paper') {
    const paper = findPaper(view.id, gradeId)
    if (!paper) return <div className="page">没有找到这张卷子。</div>
    const wrongs = wrongOf(paper.subject, gradeId).filter((w) => w.paperId === paper.id)
    if (view.mode === 'wrong' && wrongs.length === 0) {
      return (
        <div className="page">
          <TopBar onHome={() => setView({ kind: 'subject', subject: paper.subject })} title="重做错题" />
          <div className="intro-card"><span className="mascot">🎉</span><p>这张卷子暂时没有错题，不需要重做。</p></div>
        </div>
      )
    }
    return (
      <PaperView
        key={`${paper.id}-${view.mode}`}
        paper={paper}
        gradeId={gradeId}
        mode={view.mode}
        wrongItems={wrongs}
        onBack={() => setView({ kind: 'subject', subject: paper.subject })}
        onFinish={(score, total, newWrongs, fixedKeys) => {
          saveRec(paper.id, { done: true, paperScore: score, paperTotal: total })
          if (view.mode === 'wrong') {
            for (const key of fixedKeys) markWrongRight(paper.subject, gradeId, paper.id, key)
          } else {
            for (const w of newWrongs) addWrong(w)
          }
          bump()
        }}
      />
    )
  }
  const lesson = findLesson(view.id, gradeId)
  if (!lesson) return <div className="page">没有找到这一节内容。</div>
  return (
    <LessonView
      key={lesson.id}
      gradeId={gradeId}
      lesson={lesson}
      onBack={() => setView({ kind: 'subject', subject: lesson.subject })}
      onOpen={(id) => setView({ kind: 'lesson', id })}
      onOpenPaper={(id, mode) => setView({ kind: 'paper', id, mode: mode ?? 'full' })}
      onOpenLab={(unit) => setView({ kind: 'mathlab', unit })}
      onChange={bump}
    />
  )
}

function ProgressBadge({ subject, gradeId }: { subject: Subject; gradeId: string }) {
  const ls = forSubject(subject, gradeId)
  const recs = allRecs()
  const done = ls.filter((l) => recs[l.id]?.done).length
  return <span className="badge">已完成 {done}/{ls.length}</span>
}

function PaperList({ gradeId, onOpenPaper }: { gradeId: string; onOpenPaper: (id: string, mode?: PaperMode) => void }) {
  const list = papersOf('math', gradeId).concat(papersOf('chinese', gradeId))
  if (list.length === 0) return null
  const recs = allRecs()
  return (
    <section className="paper-entry">
      <h3>📝 闯关测评卷</h3>
      <div className="paper-entry-list">
        {list.map((p) => {
          const r = recs[p.id] || {}
          const n = wrongOf(p.subject, gradeId).filter((w) => w.paperId === p.id).length
          return (
            <div key={p.id} className={`paper-entry-card ${r.done ? 'done' : ''}`}>
              <button className="pe-open" onClick={() => onOpenPaper(p.id)}>
                <span className="pe-icon">📄</span>
                <span className="pe-main">
                  <span className="pe-title">{p.title}</span>
                  <span className="pe-sub">
                    {SUBJECT_NAME[p.subject]}
                    {r.done ? ` · 得分 ${r.paperScore}/${r.paperTotal}` : ' · 还没做'}
                    {n > 0 ? ` · ❌ 错题 ${n}` : ''}
                  </span>
                </span>
                <span className="lc-state">{r.done ? '✓' : '›'}</span>
              </button>
              {n > 0 ? (
                <button className="pe-redo" onClick={() => onOpenPaper(p.id, 'wrong')}>只重做 {n} 道错题</button>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Home({ gradeId, onGrade, onPick, onOpenPaper, onWrongBook, onDiag, onChange }: {
  gradeId: string
  onGrade: (id: string) => void
  onPick: (s: Subject) => void
  onOpenPaper: (id: string, mode?: PaperMode) => void
  onWrongBook: (subject?: Subject) => void
  onDiag: () => void
  onChange: () => void
}) {
  const g = gradeOf(gradeId)
  const wrongTotal = g.subjects.reduce((n, s) => n + wrongCount(s, gradeId), 0)
  return (
    <div className="page home">
      <header className="hero">
        <div className="logo">拾阶小学</div>
        <h1>{g.name} · 互动教材</h1>
        <p className="sub">会讲解 · 能动手 · 纯离线</p>
      </header>
      {grades.length > 1 && (
        <div className="grade-switch">
          <span className="grade-label">年级学期 · 当前可选</span>
          <div className="grade-chips">
            {grades.map((x) => (
              <button key={x.id} className={`chip grade-chip ${x.id === gradeId ? 'active' : ''}`} onClick={() => onGrade(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
          {plannedGrades.length > 0 && (
            <div className="grade-future">
              <span className="grade-future-label">未来规划（暂未开课）</span>
              <div className="grade-future-chips">
                {plannedGrades.map((x) => (
                  <span key={x.id} className="chip grade-chip planned" title={`${x.name}：内容制作中`}>
                    {x.short} · 规划中
                  </span>
                ))}
              </div>
              <p className="grade-future-note">教材按年级学期分册制作；新增一册后，这里会出现可点击的入口，学习进度按年级独立保存。</p>
            </div>
          )}
        </div>
      )}
      <div className="subject-cards">
        {g.subjects.map((s) => (
          <button key={s} className={`subject-card ${s}`} onClick={() => onPick(s)}>
            <span className="sc-icon">{SUBJECT_ICON[s]}</span>
            <span className="sc-name">{SUBJECT_NAME[s]}</span>
            <span className="sc-tag">{SUBJECT_TAGLINE[s]}</span>
            <ProgressBadge subject={s} gradeId={gradeId} />
            {wrongCount(s, gradeId) > 0 ? <span className="badge wrong-badge">错题 {wrongCount(s, gradeId)}</span> : null}
          </button>
        ))}
      </div>
      <div className="home-quick">
        <button className="btn primary" onClick={onDiag}>🧭 我的学习地图（摸底 · 今日任务 · 复习 · 周报）</button>
        <button className="btn ghost" onClick={() => onWrongBook()}>📕 我的错题本{wrongTotal > 0 ? `（${wrongTotal}）` : ''}</button>
      </div>
      <PaperList gradeId={gradeId} onOpenPaper={onOpenPaper} />
      <p className="footnote">进度保存在本机浏览器里，不上传网络；换电脑或清浏览器数据会清空进度。</p>
      <BackupPanel onChange={onChange} gradeId={gradeId} />
    </div>
  )
}

/** 进度备份、恢复与重置。 */
function BackupPanel({ onChange, gradeId }: { onChange: () => void; gradeId: string }) {
  const [msg, setMsg] = useState('')
  const [pending, setPending] = useState<{ raw: string; count: number } | null>(null)
  const [resetTarget, setResetTarget] = useState<string | null>(null)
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
      const info = previewRecs(raw)
      setPending({ raw, count: info.records })
      setMsg(`校验通过，共 ${info.records} 条学习记录、${info.wrong} 条错题。导入后会替换本机全部进度。`)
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

  const doReset = () => {
    const t = resetTarget
    setResetTarget(null)
    if (!t) return
    if (t === 'all') {
      resetRecs()
      resetWrong()
      setMsg('已清空全部学习进度和错题本。')
    } else if (t === 'allWrong') {
      resetWrong()
      setMsg('已清空全部错题本。')
    } else if (t.startsWith('subject:')) {
      const s = t.slice(8) as Subject
      resetRecs(forSubject(s, gradeId).map((l) => l.id).concat(papersOf(s, gradeId).map((p) => p.id)))
      resetWrong(s)
      setMsg(`已清空${SUBJECT_NAME[s]}的进度和错题。`)
    } else if (t.startsWith('subjectWrong:')) {
      const s = t.slice(13) as Subject
      resetWrong(s)
      setMsg(`已清空${SUBJECT_NAME[s]}的错题本。`)
    }
    onChange()
  }

  const g = gradeOf(gradeId)
  const resetOptions: { id: string; label: string }[] = [
    { id: 'allWrong', label: '清空全部错题本' },
    ...g.subjects.map((s) => ({ id: `subjectWrong:${s}`, label: `清空${SUBJECT_NAME[s]}错题` })),
    ...g.subjects.map((s) => ({ id: `subject:${s}`, label: `重置${SUBJECT_NAME[s]}全部进度` })),
    { id: 'all', label: '重置全部进度（含错题本）' },
  ]

  return (
    <details className="backup">
      <summary>进度与备份</summary>
      <p>进度只存在这台设备的浏览器里。换设备、清理浏览器数据或重置前，先导出备份；导入会替换本机全部进度。</p>
      <div className="backup-actions">
        <button type="button" className="btn ghost" onClick={save}>导出进度</button>
        <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>导入进度</button>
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
          <button type="button" className="btn primary" onClick={confirmImport}>确认导入</button>
          <button type="button" className="btn ghost" onClick={() => { setPending(null); setMsg('已取消，进度未更改。') }}>取消</button>
        </div>
      )}
      <div className="reset-list">
        <span className="reset-label">重置进度</span>
        {resetOptions.map((o) => (
          <button key={o.id} type="button" className="linklike danger" onClick={() => setResetTarget(o.id)}>{o.label}</button>
        ))}
      </div>
      {resetTarget && (
        <div className="backup-confirm">
          <span>确定要执行吗？此操作不能撤销。</span>
          <button type="button" className="btn danger" onClick={doReset}>确定重置</button>
          <button type="button" className="btn ghost" onClick={() => setResetTarget(null)}>取消</button>
        </div>
      )}
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </details>
  )
}

function SubjectView(props: {
  gradeId: string
  subject: Subject
  onHome: () => void
  onSwitch: (s: Subject) => void
  onOpen: (id: string) => void
  onOpenPaper: (id: string, mode?: PaperMode) => void
  onWrongBook: () => void
  onOpenLab: (unit?: number) => void
  onOpenCnPractice: () => void
}) {
  const { gradeId, subject, onHome, onSwitch, onOpen, onOpenPaper, onWrongBook, onOpenLab, onOpenCnPractice } = props
  const units = unitsOf(subject, gradeId)
  const recs = allRecs()
  const papers = papersOf(subject, gradeId)
  const wrongN = wrongCount(subject, gradeId)
  return (
    <div className="page">
      <TopBar
        onHome={onHome}
        right={
          <div className="switch">
            {gradeOf(gradeId).subjects.map((s) => (
              <button key={s} className={`chip ${s === subject ? 'active' : ''}`} onClick={() => onSwitch(s)}>{SUBJECT_NAME[s]}</button>
            ))}
          </div>
        }
      />
      <div className={`subject-head ${subject}`}>
        <div>
          <h2>{SUBJECT_ICON[subject]} {SUBJECT_NAME[subject]} · {gradeName(gradeId)}</h2>
          <p>{SUBJECT_TAGLINE[subject]}</p>
        </div>
        <ProgressBadge subject={subject} gradeId={gradeId} />
      </div>
      {wrongN > 0 ? (
        <button className="wrongbook-strip" onClick={onWrongBook}>
          📕 本科错题本有 <strong>{wrongN}</strong> 道题，点此重做 →
        </button>
      ) : null}
      {subject === 'math' ? (
        <button className="lab-strip" onClick={() => onOpenLab()}>
          🧪 数学实验室：8 个单元「动手做 → 算式同步」演示 →
        </button>
      ) : (
        <button className="lab-strip" onClick={onOpenCnPractice}>
          ✍️ 语文练习角：朗读 · 背诵 · 写字 · 扩句 →
        </button>
      )}
      {units.map((u) => (
        <section key={u.unitNo} className="unit">
          <h3><span className="unit-no">{u.unitNo}</span>{u.unit}</h3>
          <div className="lesson-grid">
            {u.lessons.map((l) => {
              const r = recs[l.id] || {}
              return (
                <button key={l.id} className={`lesson-card ${r.done ? 'done' : ''}`} onClick={() => onOpen(l.id)}>
                  <span className="lc-no">{l.no}</span>
                  <span className="lc-main">
                    <span className="lc-title">{l.title}</span>
                    <span className="lc-sub">{l.page ? `教材第 ${l.page} 页` : ''}{r.hands ? ' · ✋ 已动手' : ''}</span>
                  </span>
                  <span className="lc-state">{r.done ? '✓' : '›'}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
      {papers.length > 0 ? (
        <section className="unit">
          <h3><span className="unit-no">📝</span>闯关测评卷</h3>
          <div className="lesson-grid">
            {papers.map((p) => {
              const r = recs[p.id] || {}
              const n = wrongOf(subject, gradeId).filter((w) => w.paperId === p.id).length
              return (
                <div key={p.id} className={`paper-card ${r.done ? 'done' : ''}`}>
                  <button className="lesson-card-inner" onClick={() => onOpenPaper(p.id)}>
                    <span className="lc-no">卷</span>
                    <span className="lc-main">
                      <span className="lc-title">{p.title}</span>
                      <span className="lc-sub">{r.done ? `得分 ${r.paperScore}/${r.paperTotal}` : '还没做 · 点我闯关'}{n > 0 ? ` · ❌ ${n} 道错题` : ''}</span>
                    </span>
                    <span className="lc-state">{r.done ? '✓' : '›'}</span>
                  </button>
                  {n > 0 ? <button className="pe-redo" onClick={() => onOpenPaper(p.id, 'wrong')}>只重做 {n} 道错题</button> : null}
                </div>
              )
            })}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function WrongBookView({ gradeId, initialSubject, onHome, onOpenPaper, onChange }: {
  gradeId: string
  initialSubject?: Subject
  onHome: () => void
  onOpenPaper: (id: string) => void
  onChange: () => void
}) {
  const subjects = gradeOf(gradeId).subjects
  const [subject, setSubject] = useState<Subject>(initialSubject && subjects.includes(initialSubject) ? initialSubject : subjects[0])
  const [confirmClear, setConfirmClear] = useState(false)
  const items = wrongOf(subject, gradeId)
  const byPaper = new Map<string, WrongItem[]>()
  for (const w of items) {
    if (!byPaper.has(w.paperId)) byPaper.set(w.paperId, [])
    byPaper.get(w.paperId)!.push(w)
  }
  const clear = () => {
    setConfirmClear(false)
    resetWrong(subject, gradeId)
    onChange()
  }
  return (
    <div className="page">
      <TopBar onHome={onHome} title="📕 我的错题本" />
      <div className="subject-head">
        <div>
          <h2>📕 我的错题本</h2>
          <p>{gradeName(gradeId)} · 做错的试卷题会收在这里，按科目分开保存。</p>
        </div>
      </div>
      <div className="switch wrongbook-switch">
        {subjects.map((s) => (
          <button key={s} className={`chip ${s === subject ? 'active' : ''}`} onClick={() => setSubject(s)}>
            {SUBJECT_ICON[s]} {SUBJECT_NAME[s]}（{wrongCount(s, gradeId)}）
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <div className="intro-card"><span className="mascot">🎉</span><p>{SUBJECT_NAME[subject]}还没有错题。做闯关卷时答错的题会自动收进这里。</p></div>
      ) : (
        <>
          {[...byPaper.entries()].map(([paperId, list]) => {
            const paper = findPaper(paperId, gradeId)
            return (
              <section key={paperId} className="unit">
                <h3><span className="unit-no">📄</span>{paper?.title || paperId}</h3>
                <button className="btn primary redo-wrong-btn" onClick={() => onOpenPaper(paperId)}>只重做这 {list.length} 道错题 →</button>
                <div className="wrong-list">
                  {list.map((w) => (
                    <div key={w.key} className="wrong-item">
                      <div className="wrong-q"><span className="qno">{w.key.split('-')[1]}</span>{w.q}</div>
                      <div className="wrong-ans">我的答案：<span className="bad">{w.mine}</span> · 正确答案：<span className="good">{w.answer}</span></div>
                      <div className="wrong-explain">{w.explain}</div>
                      <div className="wrong-stage">
                        <span>错在哪一步：</span>
                        <select
                          value={w.failStage || 'answer'}
                          aria-label="错在哪一步"
                          onChange={(e) => { setWrongStage(subject, gradeId, paperId, w.key, e.target.value as FailStage); onChange() }}
                        >
                          {(Object.keys(FAIL_STAGE_NAME) as FailStage[]).map((st) => (
                            <option key={st} value={st}>{FAIL_STAGE_NAME[st]}</option>
                          ))}
                        </select>
                        <span className="wrong-streak">再独立答对 {Math.max(0, 2 - (w.rightStreak ?? 0))} 次出本</span>
                      </div>
                      <div className="wrong-meta">做错 {w.times} 次 · {new Date(w.at).toLocaleString('zh-CN')}</div>
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </>
      )}
      {items.length > 0 ? (
        <div className="wrongbook-foot">
          {confirmClear ? (
            <>
              <span>确定清空{SUBJECT_NAME[subject]}的全部错题吗？</span>
              <button className="btn danger" onClick={clear}>确定清空</button>
              <button className="btn ghost" onClick={() => setConfirmClear(false)}>取消</button>
            </>
          ) : (
            <button className="linklike danger" onClick={() => setConfirmClear(true)}>清空{SUBJECT_NAME[subject]}错题本</button>
          )}
        </div>
      ) : null}
    </div>
  )
}

function TopBar({ onHome, right, title }: { onHome: () => void; right?: React.ReactNode; title?: string }) {
  return (
    <div className="topbar">
      <button className="back" onClick={onHome}>← 首页</button>
      {title && <span className="topbar-title">{title}</span>}
      <span style={{ flex: 1 }} />
      {right}
    </div>
  )
}

function LessonView(props: {
  gradeId: string
  lesson: Lesson
  onBack: () => void
  onOpen: (id: string) => void
  onOpenPaper: (id: string, mode?: PaperMode) => void
  onOpenLab: (unit?: number) => void
  onChange: () => void
}) {
  const { gradeId, lesson, onBack, onOpen, onOpenLab, onChange } = props
  const [step, setStep] = useState(0)
  const rec = getRec(lesson.id)
  const list = forSubject(lesson.subject, gradeId)
  const idx = list.findIndex((l) => l.id === lesson.id)
  const next = list[idx + 1]
  const [quizScore, setQuizScore] = useState<{ right: number; total: number; hinted: number; missed: number } | null>(null)
  const [selfOpen, setSelfOpen] = useState(false)
  const [selfNote, setSelfNote] = useState('')
  const handsDone = !!rec.hands

  return (
    <div className="page lesson-page">
      <TopBar onHome={onBack} title={`${SUBJECT_NAME[lesson.subject]} · ${lesson.unit}`} />
      <div className="lesson-head">
        <div className="lh-no">{lesson.no}</div>
        <div>
          <h2>{lesson.title}</h2>
          <p>{lesson.unit}{lesson.page ? ` · 教材第 ${lesson.page} 页` : ''}</p>
        </div>
      </div>
      {step === 0 ? <LessonScene lesson={lesson} /> : null}
      <ol className="steps">
        {['讲解', '动手', '检测'].map((t, i) => (
          <li key={t}>
            <button
              className={`step-tab ${step === i ? 'active' : ''} ${i === 0 ? 'ok' : ''} ${i === 2 && !handsDone ? 'locked' : ''}`}
              disabled={i === 2 && !handsDone}
              title={i === 2 && !handsDone ? '先完成动手，再解锁检测' : undefined}
              onClick={() => { if (i === 2 && !handsDone) return; setStep(i) }}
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
          <div className="intro-card"><span className="mascot">🦉</span><p>{lesson.intro}</p></div>
          {lesson.story.map((s, i) => <p key={i} className="story">{s}</p>)}
          {lesson.explain.map((b, i) => (
            <div key={i} className={`eblock kind-${b.kind || 'why'}`}>
              <div className="eb-title">{blockLabel(b.kind)} {b.title}</div>
              {b.text ? <p>{b.text}</p> : null}
              {b.table ? (
                <div className="table-wrap">
                  <table>
                    <thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
                    <tbody>{b.table.rows.map((row, j) => <tr key={j}>{row.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ))}
          {lesson.tip ? <div className="tip">💡 {lesson.tip}</div> : null}
          <div className="self-explain">
            <button className="btn ghost" onClick={() => setSelfOpen((v) => !v)}>
              🤔 {selfOpen ? '收起' : '合上讲解，试着说给自己听'}
            </button>
            {selfOpen ? (
              <div className="self-box">
                <p>
                  {lesson.subject === 'math'
                    ? '不看上面的讲解，说说这个方法是怎么想的：先做什么，为什么这样做？'
                    : '不看课文，用自己的话说说：这段话或这件事讲了什么？你是从哪句话知道的？'}
                </p>
                <textarea
                  value={selfNote}
                  onChange={(e) => setSelfNote(e.target.value)}
                  rows={3}
                  placeholder="用自己的话说一说（不会写的字可以用拼音）"
                />
                <small>这一步只帮你整理思路，不计入掌握证据，也不会被评分。</small>
              </div>
            ) : null}
          </div>
          <div className="actions">
            <button className="btn primary" onClick={() => setStep(1)}>我会了，去动手 →</button>
            {lesson.subject === 'math' ? (
              <button className="btn ghost" onClick={() => onOpenLab(lesson.unitNo)}>🧪 打开本单元数学实验室</button>
            ) : null}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="panel hands">
          <HandsView
            key={lesson.id}
            hands={lesson.hands}
            onDone={() => { saveRec(lesson.id, { hands: true }); onChange() }}
          />
          <div className="actions">
            <button className="btn ghost" onClick={() => setStep(0)}>← 再看讲解</button>
            <button className="btn primary" disabled={!handsDone} onClick={() => setStep(2)}>去检测 →</button>
          </div>
          {!handsDone ? <p className="unlock-tip">先完成上面的动手任务，检测就会解锁。</p> : null}
        </div>
      )}

      {step === 2 && (
        <QuizView
          key={`${lesson.id}-quiz`}
          subject={lesson.subject}
          quiz={lesson.quiz}
          done={!!rec.done}
          onFinish={(res) => {
            setQuizScore({ right: res.first, total: res.total, hinted: res.hinted, missed: res.missed })
            saveRec(lesson.id, { done: true, score: res.first, hinted: res.hinted > 0 })
            // 写入诊断层：把本节检测题按知识点记录作答（第一题基础，最后一题变式）
            const kps = kpsOfLesson(lesson.id)
            const qs = lesson.quiz
            if (kps.length > 0) {
              qs.forEach((q, qi) => {
                const kpId = q.kpId
                const difficulty = qi === qs.length - 1 && qs.length > 1 ? 'variant' : 'basic'
                recordAnswer({
                  gradeId,
                  subject: lesson.subject,
                  kpId,
                  lessonId: lesson.id,
                  questionKey: `${lesson.id}-q${qi}`,
                  correct: res.outcomes[qi] === 'first',
                  tags: { hinted: res.outcomes[qi] === 'hinted' },
                  difficulty,
                  estSec: 30,
                  today: localDate(),
                })
              })
            }
            onChange()
          }}
        />
      )}

      {step === 2 && quizScore && (
        <div className="result">
          <div className="result-score">首次答对 {quizScore.right} / {quizScore.total} 题 🎉</div>
          <p className="result-detail">
            {quizScore.hinted || quizScore.missed
              ? `提示后完成 ${quizScore.hinted} 题${quizScore.missed ? ` · 还需练习 ${quizScore.missed} 题` : ''}。${quizScore.missed ? '没关系，回到讲解和动手再看一遍。' : '记住方法，下次争取一次就答对。'}`
              : '全部一次答对，真棒！'}
          </p>
          <div className="actions">
            <button className="btn ghost" onClick={() => setStep(1)}>← 再动手</button>
            {next && next.subject === lesson.subject ? (
              <button className="btn primary" onClick={() => onOpen(next.id)}>下一节：{next.title} →</button>
            ) : (
              <button className="btn primary" onClick={onBack}>本科目学完了，回目录</button>
            )}
          </div>
        </div>
      )}

      <div className="lesson-foot">
        <button
          className="linklike"
          onClick={() => {
            if (confirm(`清空${SUBJECT_NAME[lesson.subject]}的学习进度？另一科不受影响。`)) {
              resetRecs(forSubject(lesson.subject, gradeId).map((l) => l.id))
              onChange()
            }
          }}
        >重置进度</button>
      </div>
    </div>
  )
}

function blockLabel(kind?: string) {
  switch (kind) {
    case 'why': return '🤔 为什么'
    case 'how': return '🧭 怎么做'
    case 'note': return '📌 记一记'
    case 'poem': return '🖋'
    case 'table': return '📊'
    case 'method': return '🔑 好方法'
    default: return '💬'
  }
}

function QuizView({ quiz, done, subject, onFinish }: { quiz: Quiz[]; done: boolean; subject: Subject; onFinish: (res: QuizSummary) => void }) {
  const [flow, setFlow] = useState<QuizFlow>(() => createFlow(quiz.length))
  const [idx, setIdx] = useState(0)

  const choose = (qi: number, oi: number) => {
    const res = chooseOption(flow, qi, oi, quiz[qi].answer)
    if (res.flow === flow) return
    setFlow(res.flow)
  }

  const q = quiz[idx]
  const it = flow.items[idx]
  const isLast = idx === quiz.length - 1
  const summary = summarize(flow)

  return (
    <div className="panel quiz">
      {done ? <div className="tip">这一节你已经做过了，再来复习一遍吧！</div> : null}
      <div className="q-progress">
        <span className="q-page">第 {idx + 1} / {quiz.length} 题</span>
        <span className="q-dots">
          {quiz.map((_, qi) => <i key={qi} className={flow.items[qi].solved ? 'done' : qi === idx ? 'cur' : ''} />)}
        </span>
      </div>
      <div key={idx} className="qcard single">
        <div className="qtitle"><span className="qno">{idx + 1}</span><Stem text={q.q} /></div>
        <Figure text={q.q} subject={subject} />
        <div className="options">
          {q.options.map((o, oi) => {
            let cls = 'option'
            if (it.solved) {
              if (oi === q.answer) cls += ' right'
              else if (it.wrong.includes(oi)) cls += ' wrong'
              cls += ' locked'
            } else if (it.wrong.includes(oi)) {
              cls += ' wrong locked'
            }
            return (
              <button key={oi} className={cls} onClick={() => choose(idx, oi)} disabled={it.solved || it.wrong.includes(oi)}>
                <span className="opt-key">{'ABCD'[oi]}</span>{o}
              </button>
            )
          })}
        </div>
        {!it.solved && it.wrong.length === 1 ? (
          <div className="qhint">💡 {q.hint || '再读一遍题目，想一想课上讲的方法，再试一次。'}</div>
        ) : null}
        {it.solved && (
          <div className={`qexplain ${it.outcome === 'first' ? 'ok' : 'no'}`}>
            {it.outcome === 'first'
              ? '✅ 第一次就答对了！'
              : it.outcome === 'hinted'
                ? '👍 提示后答对了，记住这个方法。'
                : `📖 正确答案是 ${'ABCD'[q.answer]}。`}{q.explain}
          </div>
        )}
      </div>
      {!it.solved && it.wrong.length === 1 ? <p className="q-feedback">再点一个选项试试看。</p> : null}
      <div className="q-nav">
        {idx > 0 && !it.solved ? <button className="btn ghost" onClick={() => setIdx(idx - 1)}>← 上一题</button> : null}
        {it.solved && !isLast ? <button className="btn primary" onClick={() => setIdx(idx + 1)}>下一题 →</button> : null}
        {it.solved && isLast ? (
          <button className="btn primary" onClick={() => onFinish(summary)}>全部答完，看成绩 →</button>
        ) : null}
      </div>
    </div>
  )
}
