import { useState } from 'react'
import type { Subject } from './types'
import { d0Papers, kpCatalog, kpInLessons, kpName, kpSubject, type D0Item, type D0Paper } from './diagContent'
import {
  ERROR_TAG_ACTION, ERROR_TAG_NAME, STATE_NAME, DIFF_NAME, STATE_ORDER,
  buildDailyPlan, buildWeeklyReport, getLayer, getProfile, getMastery, localDate, recordAnswer,
  resetLayer, saveProfile, answersOf, reviewOf, allMastery, addDays, evidenceOf,
  type MasteryState, type WeeklyReport,
} from './diagnosis'
import { SUBJECT_NAME, findLesson, subjects as activeSubjects } from './content'
import { getV1, latestRun } from './v1Diag'
import { v1PaperSubjects } from './v1Content'
import { Stem } from './Stem'
import type { V1Phase } from './v1Model'
import { Figure } from './visuals'
import { TapFill } from './TapAnswer'

// ---------- 小工具 ----------
function norm(s: string): string {
  return s
    .trim()
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ')
    .replace(/\s+/g, '')
    .toLowerCase()
}

function fmtMin(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m} 分 ${s} 秒` : `${m} 分钟`
}

// ---------- D0 摸底卷 ----------
type D0Answer = string | string[] | number | null

function D0ItemView({
  item, index, paper, answer, onChange, checked, correct, hint, subject,
}: {
  item: D0Item
  index: number
  paper: D0Paper
  answer: D0Answer
  onChange: (v: D0Answer) => void
  checked: boolean
  correct?: boolean | null
  hint?: string
  subject: Subject
}) {
  const passage = item.passage ? paper.passages.find((p) => p.id === item.passage) : undefined
  const vals: string[] = item.type === 'fill' ? (Array.isArray(answer) ? (answer as string[]) : []) : []
  return (
    <div className={`paper-q d0-q ${checked ? (correct ? 'q-right' : 'q-wrong') : ''}`}>
      <div className="paper-q-title">
        <span className="qno">{item.no}</span>
        <span className="d0-tier">{DIFF_NAME[item.tier]}</span>
        {item.oral ? <span className="d0-tier oral">口语</span> : null}
        {!kpInLessons(item.kpId) ? <span className="d0-tier b">补充 · 不计同步</span> : null}
        <Stem text={item.stem} />
      </div>
      {passage ? (
        <details className="d0-passage" open>
          <summary>{passage.title}</summary>
          {passage.text.split('\n').map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </details>
      ) : null}
      <Figure text={item.stem} subject={subject} />
      {item.type === 'choice' ? (
        <div className="options">
          {item.options.map((o, oi) => {
            const picked = answer === oi
            let cls = 'option'
            if (checked) {
              if (oi === item.answer) cls += ' right'
              else if (picked) cls += ' wrong'
              cls += ' locked'
            } else if (picked) cls += ' picked'
            return (
              <button key={oi} className={cls} onClick={() => !checked && onChange(oi)} disabled={checked}>
                <span className="opt-key">{'ABCD'[oi]}</span>
                {o}
              </button>
            )
          })}
        </div>
      ) : null}
      {item.type === 'fill' ? (
        <TapFill
          answers={item.answers}
          choices={item.choices}
          value={vals}
          onChange={(next) => onChange(next)}
          disabled={checked}
          extra={item.stem}
        />
      ) : null}
      {item.type === 'open' ? (
        <div className="tap-open">
          {(() => {
            const txt = typeof answer === 'string' ? answer : ''
            const done = txt.trim() !== ''
            return (
              <>
                <button
                  type="button"
                  className={`btn ${done ? 'primary' : 'ghost'} big`}
                  disabled={checked}
                  onClick={() => onChange(done ? '' : '口头作答')}
                >
                  {done ? '✓ 我说好了 / 我写好了' : item.oral ? '🎤 我说好了（说给家长听）' : '✏️ 我想好了（说或写都可以）'}
                </button>
                <details className="v1-more">
                  <summary>家长补充记录（可选，不用打字）</summary>
                  <textarea
                    className="fill-input d0-open"
                    rows={2}
                    placeholder="可记下孩子的原话要点"
                    value={txt === '口头作答' ? '' : txt}
                    disabled={checked}
                    onChange={(e) => onChange(e.target.value)}
                  />
                </details>
              </>
            )
          })()}
        </div>
      ) : null}
      {!checked && hint ? <div className="qhint">💡 {hint}</div> : null}
      {checked ? (
        <div className={`qexplain ${correct ? 'ok' : 'no'}`}>
          {correct === true ? '✅ 答对了！' : correct === false ? '❌ 再想想看——' : '📖 对照参考答案：'}
          {item.type === 'open' ? (
            <>
              <div>参考答案：{item.answer}</div>
              <div>评分要点：{item.rubric}</div>
            </>
          ) : item.type === 'choice' ? (
            <>
              正确答案：{item.options[item.answer]}。{item.explain}
            </>
          ) : (
            <>
              正确答案：{item.answers.map((a) => a[0]).join('、')}。{item.explain}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

function D0View({ paper, gradeId, onDone, onBack }: {
  paper: D0Paper
  gradeId: string
  onDone: () => void
  onBack: () => void
}) {
  const [answers, setAnswers] = useState<Record<string, D0Answer>>({})
  const [submitted, setSubmitted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<Record<string, boolean | null>>({})
  const [hints, setHints] = useState<Record<string, string>>({})
  const [attempts, setAttempts] = useState<Record<string, number>>({})

  const answered = (it: D0Item): boolean => {
    const a = answers[it.id]
    if (it.type === 'choice') return typeof a === 'number'
    if (it.type === 'fill') return Array.isArray(a) && a.some((x) => String(x || '').trim() !== '')
    return typeof a === 'string' && a.trim() !== ''
  }

  const hintFor = (it: D0Item): string => {
    if (it.type === 'choice') return '回题目或短文里找一找关键句，再把选项一个一个比一比。'
    if (it.type === 'fill') return '再读一遍题目，检查数字、单位或字形，再试一次。'
    return ''
  }

  const judgeItem = (it: D0Item): boolean | null => {
    const a = answers[it.id]
    if (it.type === 'choice') return a === it.answer
    if (it.type === 'fill') {
      const vals = Array.isArray(a) ? a : []
      return it.answers.every((opts, i) => opts.some((o) => norm(o) === norm(String(vals[i] ?? ''))))
    }
    return null
  }

  const submit = () => {
    const nextResults: Record<string, boolean | null> = { ...results }
    const nextHints: Record<string, string> = { ...hints }
    const nextAttempts: Record<string, number> = { ...attempts }
    const today = localDate()
    for (const it of paper.items) {
      // 开放题（含口语）由孩子/家长对照参考答案自评，暂不写入掌握度
      if (it.type === 'open') {
        if (nextResults[it.id] === undefined) nextResults[it.id] = null
        continue
      }
      if (nextResults[it.id] !== undefined) continue // 已定稿的题不再改
      if (!answered(it)) {
        nextHints[it.id] = '这道题还没作答，先填一填再交卷。'
        continue
      }
      const ok = judgeItem(it) === true
      const tries = nextAttempts[it.id] || 0
      if (ok) {
        recordAnswer({
          gradeId, subject: paper.subject, kpId: it.kpId, questionKey: it.id,
          correct: true, difficulty: it.tier, estSec: it.estSec, today,
          tags: tries > 0 ? { hinted: true } : undefined,
        })
        nextResults[it.id] = true
        delete nextHints[it.id]
      } else if (tries === 0) {
        // 第一次答错：只给线索，不公布答案，也不写入作答记录
        nextAttempts[it.id] = 1
        nextHints[it.id] = hintFor(it)
      } else {
        recordAnswer({
          gradeId, subject: paper.subject, kpId: it.kpId, questionKey: it.id,
          correct: false, difficulty: it.tier, estSec: it.estSec, today,
          readMiss: it.errorTags.includes('READ_MISS'),
          calcCopy: it.errorTags.includes('CALC_COPY'),
          expressWeak: it.errorTags.includes('EXPRESS_WEAK'),
        })
        nextResults[it.id] = false
      }
    }
    setResults(nextResults)
    setHints(nextHints)
    setAttempts(nextAttempts)
    setSubmitted(true)
    onDone()
  }

  // 开放题自评：孩子对照参考答案点“对/再练练”，只作反思记录（evaluator=child），不写入掌握度
  const selfAssess = (it: D0Item, ok: boolean) => {
    setResults((r) => ({ ...r, [it.id]: ok }))
    recordAnswer({
      gradeId,
      subject: paper.subject,
      kpId: it.kpId,
      questionKey: it.id,
      correct: ok,
      difficulty: it.tier,
      estSec: it.estSec,
      today: localDate(),
      evaluator: 'child',
    })
  }

  const total = paper.items.length
  const doneN = paper.items.filter((it) => {
    const a = answers[it.id]
    if (it.type === 'choice') return typeof a === 'number'
    if (it.type === 'fill') return Array.isArray(a) && a.some((x) => String(x || '').trim() !== '')
    return typeof a === 'string' && a.trim() !== ''
  }).length
  const objectivePending = paper.items.some((it) => it.type !== 'open' && results[it.id] === undefined)
  const safeIdx = Math.min(idx, paper.items.length - 1)
  const cur = paper.items[safeIdx]

  return (
    <div className="page d0-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">{paper.title}</span>
      </div>
      <div className="intro-card"><span className="mascot">🦉</span><p>{paper.intro}</p></div>
      {paper.items.some((it) => !kpInLessons(it.kpId)) ? (
        <p className="paper-track-note supplement">标注「补充 · 不计同步」的题目来自其他版本或衔接内容，只作了解，不计入当前教材的掌握度与复习计划。</p>
      ) : null}
      <div className="d0-progress">
        <span>共 {total} 题 · 已作答 {doneN} 题 · 预计 {paper.estMin} 分钟</span>
        <div className="d0-bar"><span style={{ width: `${Math.round((doneN / total) * 100)}%` }} /></div>
      </div>
      <div className="q-progress">
        <span className="q-page">第 {safeIdx + 1} / {total} 题</span>
        <span className="q-dots">
          {paper.items.map((it, i) => {
            const a = answers[it.id]
            const done = it.type === 'choice' ? typeof a === 'number'
              : it.type === 'fill' ? (Array.isArray(a) && a.some((x) => String(x || '').trim() !== ''))
                : (typeof a === 'string' && a.trim() !== '')
            return <i key={it.id} className={done ? 'done' : i === safeIdx ? 'cur' : ''} />
          })}
        </span>
      </div>
      {cur ? (
        <div key={cur.id}>
          <D0ItemView
            item={cur}
            index={safeIdx}
            paper={paper}
            answer={answers[cur.id] ?? null}
            onChange={(v) => setAnswers((a) => ({ ...a, [cur.id]: v }))}
            checked={results[cur.id] !== undefined || (cur.type === 'open' && submitted)}
            correct={results[cur.id] !== undefined ? results[cur.id] : undefined}
            hint={hints[cur.id]}
            subject={paper.subject}
          />
          {submitted && cur.type === 'open' && results[cur.id] === null ? (
            <div className="d0-self">
              <span>对照参考答案，说说自己做到了哪一步（仅作记录，不计入掌握度）：</span>
              <button className="btn ghost" onClick={() => selfAssess(cur, true)}>👍 我说清楚了</button>
              <button className="btn ghost" onClick={() => selfAssess(cur, false)}>📝 还需要再练</button>
            </div>
          ) : null}
          <div className="q-nav">
            {safeIdx > 0 ? <button className="btn ghost" onClick={() => setIdx(safeIdx - 1)}>← 上一题</button> : <span />}
            {safeIdx < total - 1 ? (
              <button className="btn primary" onClick={() => setIdx(safeIdx + 1)}>下一题 →</button>
            ) : !submitted || objectivePending ? (
              <button className="btn primary" onClick={submit}>{submitted ? '再试一次，再交卷 →' : '交卷，看看结果 →'}</button>
            ) : (
              <button className="btn primary" onClick={onBack}>回首页看我的学习地图 →</button>
            )}
          </div>
        </div>
      ) : (
        null
      )}
      <p className="footnote">这一份摸底只用来了解现在的情况，不打分、不排名、不比较。</p>
    </div>
  )
}

// ---------- 学习驾驶舱 ----------
function LearningMap({ gradeId, onStartD0, onOpenLesson, onStartNine, onOpenV1Paper, onOpenV1Map, onOpenV1Manual, onBack, onChange }: {
  gradeId: string
  onStartD0: (id: string) => void
  onOpenLesson: (id: string) => void
  onStartNine: (kpId: string, reviewSessionId?: string) => void
  onOpenV1Paper: (subject: Subject, phase: V1Phase) => void
  onOpenV1Map: () => void
  onOpenV1Manual: () => void
  onBack: () => void
  onChange: () => void
}) {
  const [tab, setTab] = useState<'map' | 'plan' | 'review' | 'report'>('map')
  const [tick, setTick] = useState(0)
  const bump = () => { setTick((t) => t + 1); onChange() }
  void tick
  const today = localDate()
  const profile = getProfile(gradeId)
  const layer = getLayer()
  const masteries = allMastery(gradeId)
  const masteryMap: Record<string, (typeof masteries)[number]> = {}
  for (const m of masteries) masteryMap[`${m.gradeId}|${m.kpId}`] = m
  const plan = reviewOf(gradeId)
  const catalog = kpCatalog.filter((c) => activeSubjects.includes(c.subject))
  const daily = buildDailyPlan({ gradeId, today, profile, mastery: masteryMap, plan, catalog, syncLesson: profile.syncLesson })
  const weekOf = (() => { const d = new Date(); const day = d.getDay() || 7; return addDays(localDate(d), -(day - 1)) })()
  const report: WeeklyReport = buildWeeklyReport(gradeId, weekOf, catalog)

  // D0 是否已完成（以 d0 卷 id 在 profile 里记录）
  const d0Done = profile.d0Done || {}
  const v1 = getV1()

  const startD0 = (id: string) => {
    const p = getProfile(gradeId)
    saveProfile({ ...p, d0Done: { ...(p.d0Done || {}), [id]: true } })
    bump()
    onStartD0(id)
  }

  const setSync = (subject: Subject, lessonId: string) => {
    const p = getProfile(gradeId)
    saveProfile({ ...p, syncLesson: { ...p.syncLesson, [subject]: lessonId } })
    bump()
  }

  const setWeight = (subject: Subject, w: number) => {
    const p = getProfile(gradeId)
    saveProfile({ ...p, subjectWeight: { ...p.subjectWeight, [subject]: w } })
    bump()
  }

  const setBudget = (min: number) => {
    const p = getProfile(gradeId)
    saveProfile({ ...p, dailyBudgetSec: Math.max(900, Math.min(1200, Math.round(min * 60))) })
    bump()
  }

  const stateCounts: Record<MasteryState, number> = { untouched: 0, exposed: 0, learning: 0, proficient: 0, mastered: 0 }
  for (const c of catalog) {
    const m = masteryMap[`${gradeId}|${c.kpId}`]
    stateCounts[m?.state ?? 'untouched']++
  }
  const answeredKps = catalog.filter((c) => masteryMap[`${gradeId}|${c.kpId}`]?.touched)

  return (
    <div className="page diag-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 首页</button>
        <span className="topbar-title">🧭 我的学习地图</span>
      </div>
      <div className="diag-tabs">
        {([
          ['map', '学习地图'],
          ['plan', '今日任务'],
          ['review', '复习计划'],
          ['report', '家长周报'],
        ] as const).map(([k, t]) => (
          <button key={k} className={`chip ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>

      {tab === 'map' && (
        <>
          <section className="diag-card">
            <h3>先做一次摸底</h3>
            <p>摸底卷只用来了解现在的情况，不打分、不排名。建议先做语文和数学各一份，再回来看学习地图。</p>
            <div className="actions">
              {activeSubjects.map((s) => (
                <button key={s} className="btn primary" onClick={() => startD0(d0Papers[s].id)}>
                  {d0Done[d0Papers[s].id] ? '✓ 再做一次' : '开始'} {d0Papers[s].title}
                </button>
              ))}
            </div>
          </section>
          <section className="diag-card">
            <h3>V1.0 初诊卷与六周教学方案</h3>
            <p>《二年级上册语文、数学初始诊断测试卷 V1.0》共 59 题（语文 31 题 / 数学 28 题），每题带知识点、评分细则、错误归因与口头解释记录；配套《知识点地图》（115 点）与《六周家庭教学执行手册》。</p>
            <div className="actions">
              {v1PaperSubjects.map((s) => {
                const last = latestRun(v1, s)
                return (
                  <button key={s} className="btn primary" onClick={() => onOpenV1Paper(s, last?.phase === 'initial' ? 'retest' : 'initial')}>
                    {last ? `再做${SUBJECT_NAME[s]}复测卷` : `开始${SUBJECT_NAME[s]}初诊卷 V1.0`}
                    {last ? `（上次 ${last.total}/${last.max}）` : ''}
                  </button>
                )
              })}
            </div>
            <div className="actions">
              <button className="btn ghost" onClick={onOpenV1Map}>🗺 知识点地图 V1.0</button>
              <button className="btn ghost" onClick={onOpenV1Manual}>📅 六周家庭教学执行手册</button>
            </div>
          </section>
          <section className="diag-card">
            <h3>知识点掌握情况（{answeredKps.length} / {kpCatalog.length} 个已接触）</h3>
            <div className="state-bars">
              {STATE_ORDER.map((st) => (
                <div key={st} className={`state-bar st-${st}`}>
                  <span className="sb-name">{STATE_NAME[st]}</span>
                  <span className="sb-num">{stateCounts[st]}</span>
                </div>
              ))}
            </div>
            {activeSubjects.map((s) => {
              const pts = catalog.filter((c) => c.subject === s)
              return (
                <div key={s} className="kp-group">
                  <h4>{SUBJECT_NAME[s]}</h4>
                  <div className="kp-grid">
                    {pts.map((c) => {
                      const m = masteryMap[`${gradeId}|${c.kpId}`]
                      const st = m?.state ?? 'untouched'
                      const ev = m ? evidenceOf(layer.answers, gradeId, c.kpId) : null
                      return (
                        <button key={c.kpId} type="button" className={`kp-chip st-${st}`} title={`${c.kpId} · ${STATE_NAME[st]}${m ? ` · ${m.score} 分 · 独立答对 ${ev!.independentQuestions} 题 / ${ev!.independentDays} 天 / 迁移 ${ev!.independentTransfer} 题` : ''} · 点我开始九步学习`} onClick={() => onStartNine(c.kpId)}>
                          <span className="kp-name">{c.name}</span>
                          <span className="kp-state">{m ? `${m.score}` : '—'}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </section>
        </>
      )}

      {tab === 'plan' && (
        <>
          <section className="diag-card">
            <h3>每日设置</h3>
            <div className="diag-row">
              <label>今日语文课次
                <select value={profile.syncLesson.chinese} onChange={(e) => setSync('chinese', e.target.value)}>
                  <option value="">不设</option>
                  {Array.from({ length: 35 }, (_, i) => `c${String(i + 1).padStart(2, '0')}`).map((id) => (
                    <option key={id} value={id}>{id}</option>
                  ))}
                </select>
              </label>
              <label>今日数学课次
                <select value={profile.syncLesson.math} onChange={(e) => setSync('math', e.target.value)}>
                  <option value="">不设</option>
                  {Array.from({ length: 26 }, (_, i) => `m${String(i + 1).padStart(2, '0')}`).map((id) => (
                    <option key={id} value={id}>{id}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="diag-row">
              <label>每日时长（分钟）
                <input type="number" min={15} max={20} value={Math.round(profile.dailyBudgetSec / 60)} onChange={(e) => setBudget(Number(e.target.value))} />
              </label>
              <label>语文权重
                <input type="number" min={1} max={3} step={0.1} value={profile.subjectWeight.chinese} onChange={(e) => setWeight('chinese', Number(e.target.value))} />
              </label>
              <label>数学权重
                <input type="number" min={1} max={3} step={0.1} value={profile.subjectWeight.math} onChange={(e) => setWeight('math', Number(e.target.value))} />
              </label>
            </div>
          </section>
          <section className="diag-card">
            <h3>今天的任务（约 {Math.round(daily.totalSec / 60)} 分钟，目标 15–20 分钟）</h3>
            {daily.tasks.length === 0 ? <p>今天还没有安排任务。先做一次摸底，再设定今日课次。</p> : null}
            <div className="task-list">
              {daily.tasks.map((t, i) => (
                <div key={i} className={`task-item track-${t.track}`}>
                  <span className="task-track">{t.track === 'review' ? '🔁 复习' : t.track === 'gap' ? '🎯 补漏' : '📘 同步'}</span>
                  <span className="task-main">
                    {t.kpId ? kpName(t.kpId) : (t.lessonId ? (findLesson(t.lessonId, gradeId)?.title || t.lessonId) : '')}
                    <small>{t.reason} · {fmtMin(t.estSec)}</small>
                  </span>
                  {t.lessonId ? (
                    <button className="btn ghost" onClick={() => onOpenLesson(t.lessonId!)}>去学 →</button>
                  ) : t.kpId ? (
                    <button className="btn ghost" onClick={() => onStartNine(t.kpId!, t.track === 'review' ? `review:${today}:${t.kpId}` : undefined)}>九步学 →</button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'review' && (
        <section className="diag-card">
          <h3>间隔复习计划（1 / 3 / 7 / 14 天）</h3>
          {plan.length === 0 ? <p>还没有复习计划。做过摸底卷或课时检测后，会自动安排复习。</p> : null}
          <div className="review-list">
            {plan
              .slice()
              .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
              .map((p) => {
                const due = p.dueDate !== '' && p.dueDate <= today
                const m = masteryMap[`${p.gradeId}|${p.kpId}`]
                return (
                  <div key={p.kpId} className={`review-item ${due ? 'due' : ''}`}>
                    <span className="review-kp">{kpName(p.kpId)}</span>
                    <span className="review-state">{m ? `${STATE_NAME[m.state]} · ${m.score} 分` : ''}</span>
                    <span className="review-due">{p.stage >= 5 ? '已毕业 🎓' : due ? `今天复习（到期 ${p.dueDate}）` : `下次 ${p.dueDate}`}</span>
                    {due && p.stage < 5 ? (
                      <button className="btn ghost" type="button" onClick={() => onStartNine(p.kpId, `review:${today}:${p.kpId}`)}>开始复习 →</button>
                    ) : null}
                  </div>
                )
              })}
          </div>
        </section>
      )}

      {tab === 'report' && (
        <>
          <section className="diag-card">
            <h3>本周家长周报（{report.weekOf} 起）</h3>
            <p className="report-note">不排名、不与其他孩子比较、不贴标签；只呈现练习量与掌握情况，统一用中性词。</p>
            <div className="report-grid">
              <div><span>语文练习</span><strong>{report.totals.chinese} 题</strong></div>
              <div><span>数学练习</span><strong>{report.totals.math} 题</strong></div>
              <div><span>本周用时</span><strong>{report.totals.minutes} 分钟</strong></div>
            </div>
            <h4>知识点状态分布</h4>
            <div className="state-bars">
              {STATE_ORDER.map((st) => (
                <div key={st} className={`state-bar st-${st}`}>
                  <span className="sb-name">{STATE_NAME[st]}</span>
                  <span className="sb-num">{report.byState[st]}</span>
                </div>
              ))}
            </div>
            <h4>下周可以重点关注</h4>
            {report.focus.length === 0 ? <p>暂无需要特别关注的知识点，继续保持。</p> : (
              <ul className="focus-list">
                {report.focus.map((k) => <li key={k}>{kpName(k)}<small>{kpSubject(k) === 'chinese' ? '语文' : '数学'} · {k}</small></li>)}
              </ul>
            )}
          </section>
          <section className="diag-card">
            <h3>最近答错归因</h3>
            {(() => {
              const wrongs = answersOf(gradeId).filter((a) => !a.correct && a.errorTag).slice(-8).reverse()
              if (wrongs.length === 0) return <p>还没有答错的记录。</p>
              return (
                <div className="err-list">
                  {wrongs.map((a) => (
                    <div key={a.id} className="err-item">
                      <span className="err-tag">{a.errorTag ? ERROR_TAG_NAME[a.errorTag] : ''}</span>
                      <span className="err-main">
                        {kpName(a.kpId)} <small>{a.at.slice(0, 10)} · {DIFF_NAME[a.difficulty]}</small>
                        <div className="err-action">{a.errorTag ? ERROR_TAG_ACTION[a.errorTag] : ''}</div>
                      </span>
                    </div>
                  ))}
                </div>
              )
            })()}
          </section>
          <section className="diag-card">
            <h3>诊断数据</h3>
            <p>作答记录 {layer.answers.length} 条 · 掌握度 {Object.keys(layer.mastery).length} 条 · 复习计划 {layer.reviewPlan.length} 条</p>
            <button className="btn ghost" onClick={() => { if (confirm('清空全部诊断数据（掌握度、作答记录、复习计划）？课时进度不受影响。')) { resetLayer(); bump() } }}>清空诊断数据</button>
          </section>
        </>
      )}
    </div>
  )
}

export { D0View, LearningMap }
