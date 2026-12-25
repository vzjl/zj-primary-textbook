import { useState } from 'react'
import type { Subject } from './types'
import { d0Papers, kpName, kpSubject, kpsOfLesson, lessonKp, type D0Item, type D0Paper } from './diagContent'
import {
  ERROR_TAG_ACTION, ERROR_TAG_NAME, STATE_NAME, DIFF_NAME, recordAnswer, getMastery, reviewOf,
  localDate, type ErrorTag, type Mastery,
} from './diagnosis'
import { findLesson } from './content'
import { Figure } from './visuals'
import { TapFill } from './TapAnswer'
import { Stem } from './Stem'

function norm(s: string): string {
  return s.trim().replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/　/g, ' ').replace(/\s+/g, '').toLowerCase()
}

/** 从 D0 题库中取某知识点的题（按档位）。 */
function bankOf(kpId: string): { paper: D0Paper; items: D0Item[] } {
  const subject: Subject = kpSubject(kpId)
  const paper = d0Papers[subject]
  return { paper, items: paper.items.filter((it) => it.kpId === kpId && !it.oral) }
}

/** 找一节承载该知识点的课时（用于讲解/示范）。 */
function lessonOfKp(kpId: string): string | undefined {
  const subject = kpSubject(kpId)
  for (const [lid, kps] of Object.entries(lessonKp[subject])) if (kps.includes(kpId)) return lid
  return undefined
}

export type StepKey = 'review' | 'diagnose' | 'attribute' | 'explain' | 'demo' | 'practice' | 'feedback' | 'transfer' | 'plan'
const STEP_NAME: Record<StepKey, string> = {
  review: '复习', diagnose: '诊断', attribute: '归因', explain: '讲解', demo: '示范',
  practice: '练习', feedback: '反馈', transfer: '迁移', plan: '计划',
}
const STEP_ICON: Record<StepKey, string> = {
  review: '🔁', diagnose: '🔍', attribute: '🧩', explain: '📖', demo: '👩‍🏫',
  practice: '✏️', feedback: '💬', transfer: '🚀', plan: '🗓',
}

type Answer = string | string[] | number | null

function QCard({ item, paper, answer, onChange, checked, correct, index }: {
  item: D0Item
  paper: D0Paper
  answer: Answer
  onChange: (v: Answer) => void
  checked: boolean
  correct?: boolean | null
  index?: number
}) {
  const passage = item.passage ? paper.passages.find((p) => p.id === item.passage) : undefined
  const vals: string[] = item.type === 'fill' ? (Array.isArray(answer) ? (answer as string[]) : []) : []
  return (
    <div className={`paper-q d0-q ${checked ? (correct ? 'q-right' : 'q-wrong') : ''}`}>
      <div className="paper-q-title">
        {index ? <span className="qno">{index}</span> : null}
        <span className="d0-tier">{DIFF_NAME[item.tier]}</span>
        <Stem text={item.stem} />
      </div>
      {passage ? (
        <details className="d0-passage" open>
          <summary>{passage.title}</summary>
          {passage.text.split('\n').map((line, i) => <p key={i}>{line}</p>)}
        </details>
      ) : null}
      <Figure text={item.stem} subject={paper.subject} />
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
                <span className="opt-key">{'ABCD'[oi]}</span>{o}
              </button>
            )
          })}
        </div>
      ) : null}
      {item.type === 'fill' ? (
        <TapFill answers={item.answers} choices={item.choices} value={vals}
          onChange={(next) => onChange(next)} disabled={checked} extra={item.stem} />
      ) : null}
      {item.type === 'open' ? (
        <div className="tap-open">
          <button type="button" className={`btn ${typeof answer === 'string' && answer.trim() ? 'primary' : 'ghost'} big`}
            disabled={checked} onClick={() => onChange(typeof answer === 'string' && answer.trim() ? '' : '口头作答')}>
            {typeof answer === 'string' && answer.trim() ? '✓ 我说好了' : '🎤 我说好了（说给家长听）'}
          </button>
          <details className="v1-more">
            <summary>家长补充记录（可选）</summary>
            <textarea className="fill-input d0-open" rows={2}
              value={typeof answer === 'string' && answer !== '口头作答' ? answer : ''} disabled={checked}
              onChange={(e) => onChange(e.target.value)} />
          </details>
        </div>
      ) : null}
      {checked ? (
        <div className={`qexplain ${correct ? 'ok' : 'no'}`}>
          {correct === true ? '✅ 答对了！' : '❌ 再想想看——'}
          {item.type === 'open' ? <>参考答案：{item.answer}。评分要点：{item.rubric}</> : item.type === 'choice' ? <>{item.explain}</> : <>正确答案：{item.answers.map((a) => a[0]).join('、')}。{item.explain}</>}
        </div>
      ) : null}
    </div>
  )
}

function judge(it: D0Item, a: Answer): boolean | null {
  if (it.type === 'choice') return a === it.answer
  if (it.type === 'fill') {
    const vals = Array.isArray(a) ? a : []
    return it.answers.every((opts, i) => opts.some((o) => norm(o) === norm(String(vals[i] ?? ''))))
  }
  return null
}

/** 第一次答错时给的线索（不揭示答案） */
function d0Hint(it: D0Item): string {
  if (it.type === 'choice') return '回题目或短文里找一找关键句，再把选项一个一个比一比。'
  if (it.type === 'fill') return '再读一遍题目，检查数字、单位或字形，再试一次。'
  return '再想一想，试着用自己的话说一说。'
}

/**
 * 九步教学模板（方案 §8）：复习→诊断→归因→讲解→示范→练习→反馈→迁移→计划。
 * 数据全部来自本地：D0 题库、课时讲解、诊断层。
 */
export function NineStepView({ gradeId, kpId, reviewSessionId, onExit, onOpenLesson, onChange }: {
  gradeId: string
  kpId: string
  /** 仅当从「今日任务 / 到期复习」进入时传入；普通学习不推进复习阶段 */
  reviewSessionId?: string
  onExit: () => void
  onOpenLesson: (id: string) => void
  onChange: () => void
}) {
  const subject = kpSubject(kpId)
  const bank = bankOf(kpId)
  const lessonId = lessonOfKp(kpId)
  const lesson = lessonId ? findLesson(lessonId, gradeId) : undefined
  const basicItems = bank.items.filter((i) => i.tier === 'basic')
  const variantItems = bank.items.filter((i) => i.tier === 'variant')
  const transferItems = bank.items.filter((i) => i.tier === 'transfer')

  const [step, setStep] = useState<StepKey>('review')
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [attempts, setAttempts] = useState<Record<string, number>>({})
  const [selfAssess, setSelfAssess] = useState<Record<string, boolean>>({})
  const [lastError, setLastError] = useState<ErrorTag | undefined>(undefined)
  const [mastery, setMastery] = useState<Mastery | undefined>(() => getMastery(gradeId, kpId))
  const [quizRight, setQuizRight] = useState(0)
  const [quizTotal, setQuizTotal] = useState(0)
  const [pracIdx, setPracIdx] = useState(0)

  const steps: StepKey[] = ['review', 'diagnose', 'attribute', 'explain', 'demo', 'practice', 'feedback', 'transfer', 'plan']
  const stepIdx = steps.indexOf(step)
  const go = (s: StepKey) => { setStep(s); window.scrollTo(0, 0) }
  const nextStep = () => { const i = steps.indexOf(step); if (i < steps.length - 1) go(steps[i + 1]) }

  const submitItem = (it: D0Item) => {
    const a = answers[it.id] ?? null
    const ok = judge(it, a)
    if (ok === null) { setChecked((c) => ({ ...c, [it.id]: true })); return } // 开放题由自评决定
    const tries = attempts[it.id] || 0
    if (!ok && tries === 0) {
      // 第一次答错：只给线索，不公布答案，也不写入作答记录
      setAttempts((n) => ({ ...n, [it.id]: 1 }))
      return
    }
    setChecked((c) => ({ ...c, [it.id]: true }))
    const res = recordAnswer({
      gradeId,
      subject,
      kpId,
      questionKey: it.id,
      correct: ok,
      difficulty: it.tier,
      estSec: it.estSec,
      today: localDate(),
      tags: ok && tries > 0 ? { hinted: true } : undefined,
      readMiss: !ok && it.errorTags.includes('READ_MISS'),
      calcCopy: !ok && it.errorTags.includes('CALC_COPY'),
      expressWeak: !ok && it.errorTags.includes('EXPRESS_WEAK'),
      evaluator: 'system',
      reviewSessionId,
    })
    setMastery(res.mastery)
    if (!ok) setLastError(res.errorTag)
    setQuizTotal((n) => n + 1)
    if (ok) setQuizRight((n) => n + 1)
    onChange()
  }

  const selfJudge = (it: D0Item, ok: boolean) => {
    setSelfAssess((s) => ({ ...s, [it.id]: ok }))
    setChecked((c) => ({ ...c, [it.id]: true }))
    // 开放题自评只作反思记录：evaluator=child 不写入掌握度、不推进复习
    recordAnswer({
      gradeId, subject, kpId, questionKey: it.id, correct: ok, difficulty: it.tier, estSec: it.estSec, today: localDate(),
      evaluator: 'child',
    })
    onChange()
  }

  const renderItem = (it: D0Item, idx?: number) => {
    const done = !!checked[it.id]
    const tries = attempts[it.id] || 0
    const ok = it.type === 'open' ? selfAssess[it.id] : judge(it, answers[it.id] ?? null)
    return (
      <div key={it.id} className="ns-item">
        <QCard item={it} paper={bank.paper} answer={answers[it.id] ?? null} index={idx}
          onChange={(v) => setAnswers((a) => ({ ...a, [it.id]: v }))} checked={done} correct={done ? ok : undefined} />
        {!done ? (
          <>
            {tries > 0 ? <div className="qhint">💡 {d0Hint(it)}</div> : null}
            <div className="actions">
              <button className="btn primary" onClick={() => submitItem(it)}>{tries > 0 ? '再试一次' : '检查'}</button>
            </div>
          </>
        ) : it.type === 'open' && selfAssess[it.id] === undefined ? (
          <div className="d0-self">
            <span>对照参考答案，说说自己做到了哪一步（仅作记录，不计入掌握度）：</span>
            <button className="btn ghost" onClick={() => selfJudge(it, true)}>👍 我说清楚了</button>
            <button className="btn ghost" onClick={() => selfJudge(it, false)}>📝 还需要再练</button>
          </div>
        ) : null}
      </div>
    )
  }

  const reviewItem = reviewOf(gradeId).find((r) => r.kpId === kpId)
  const noBank = bank.items.length === 0

  return (
    <div className="page ns-page">
      <div className="topbar">
        <button className="back" onClick={onExit}>← 返回学习地图</button>
        <span className="topbar-title">九步学习 · {kpName(kpId)}</span>
      </div>
      <ol className="ns-steps">
        {steps.map((s) => (
          <li key={s}>
            <button className={`ns-step ${s === step ? 'active' : ''} ${steps.indexOf(s) < stepIdx ? 'done' : ''}`} onClick={() => go(s)}>
              <span className="ns-step-dot">{STEP_ICON[s]}</span>
              <span className="ns-step-name">{STEP_NAME[s]}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 'review' && (
        <section className="diag-card">
          <h3>第 1 步 · 复习</h3>
          <p>知识点：<strong>{kpName(kpId)}</strong>（{subject === 'chinese' ? '语文' : '数学'}）</p>
          <p>当前掌握度：{mastery ? `${STATE_NAME[mastery.state]} · ${mastery.score} 分` : '未接触'}</p>
          <p>{reviewItem && reviewItem.dueDate ? (reviewItem.dueDate <= localDate() ? `🔔 今天到期复习（原定 ${reviewItem.dueDate}）` : `下次复习日期：${reviewItem.dueDate}`) : '还没有复习安排，完成本次学习后会自动安排。'}</p>
          {lesson ? <p>相关课时：{lesson.no}《{lesson.title}》</p> : null}
          <div className="actions">
            <button className="btn primary" onClick={nextStep}>开始诊断 →</button>
          </div>
        </section>
      )}

      {step === 'diagnose' && (
        <section className="diag-card">
          <h3>第 2 步 · 诊断</h3>
          {noBank ? (
            <p>
              这个知识点暂时没有诊断题。可以先到相关课时学习，再来做检测。
              {lessonId ? <button className="linklike" onClick={() => onOpenLesson(lessonId)}>去学这一课 →</button> : null}
            </p>
          ) : (
            <>
              <p>先做 1 道基础题，看看现在会不会。</p>
              {renderItem(basicItems[0] ?? bank.items[0], 1)}
            </>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('review')}>← 上一步</button>
            <button className="btn primary" onClick={nextStep}>下一步：归因 →</button>
          </div>
        </section>
      )}

      {step === 'attribute' && (
        <section className="diag-card">
          <h3>第 3 步 · 归因</h3>
          {lastError ? (
            <>
              <p>刚才的错题，最可能的原因是：<strong className="ns-tag">{ERROR_TAG_NAME[lastError]}</strong></p>
              <p>接下来可以这样做：{ERROR_TAG_ACTION[lastError]}</p>
            </>
          ) : (
            <p>刚才的题答对了，或者还没有做诊断题。如果做错了，这里会告诉你可能的原因和下一步怎么做。</p>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('diagnose')}>← 上一步</button>
            <button className="btn primary" onClick={nextStep}>下一步：讲解 →</button>
          </div>
        </section>
      )}

      {step === 'explain' && (
        <section className="diag-card">
          <h3>第 4 步 · 讲解</h3>
          {lesson ? (
            <>
              <div className="intro-card"><span className="mascot">🦉</span><p>{lesson.intro}</p></div>
              {lesson.story.map((s, i) => <p key={i} className="story">{s}</p>)}
              {lesson.explain.slice(0, 3).map((b, i) => (
                <div key={i} className={`eblock kind-${b.kind || 'why'}`}>
                  <div className="eb-title">{b.title}</div>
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
            </>
          ) : (
            <p>这个知识点暂时没有对应的课时讲解。可以先看学习地图里状态相近的知识点，或做下面的练习。</p>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('attribute')}>← 上一步</button>
            {lesson ? <button className="btn ghost" onClick={() => onOpenLesson(lesson.id)}>打开完整课时 →</button> : null}
            <button className="btn primary" onClick={nextStep}>下一步：示范 →</button>
          </div>
        </section>
      )}

      {step === 'demo' && (
        <section className="diag-card">
          <h3>第 5 步 · 示范</h3>
          {bank.items.length > 0 ? (
            <>
              <p>老师先示范一道题，边看边想“为什么这样做”：</p>
              {(() => {
                const demo = bank.items[0]
                return (
                  <div className="ns-demo">
                    <div className="paper-q-title"><span className="d0-tier">{DIFF_NAME[demo.tier]}</span><Stem text={demo.stem} /></div>
                    <div className="qexplain ok">✅ 答案：{demo.type === 'choice' ? demo.options[demo.answer] : demo.type === 'fill' ? demo.answers.map((a) => a[0]).join('、') : demo.answer}</div>
                    <div className="qexplain">{demo.type === 'open' ? demo.rubric : demo.explain}</div>
                  </div>
                )
              })()}
            </>
          ) : (
            <p>没有现成的示范题。可以请大人用生活里的例子讲一遍，再开始练习。</p>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('explain')}>← 上一步</button>
            <button className="btn primary" onClick={nextStep}>下一步：练习 →</button>
          </div>
        </section>
      )}

      {step === 'practice' && (
        <section className="diag-card">
          <h3>第 6 步 · 练习</h3>
          {noBank ? (
            <p>这个知识点暂时没有练习题。</p>
          ) : (
            (() => {
              const list = [...basicItems.slice(0, 1), ...variantItems.slice(0, 2)]
              const items = list.length > 0 ? list : [bank.items[0]]
              const i = Math.min(pracIdx, items.length - 1)
              const it = items[i]
              const solved = !!checked[it.id]
              return (
                <>
                  <p>一次做一道题：第 {i + 1} / {items.length} 题（从基础到变式）。</p>
                  {renderItem(it, i + 1)}
                  <div className="q-nav">
                    {i > 0 ? <button className="btn ghost" onClick={() => setPracIdx(i - 1)}>← 上一题</button> : <span />}
                    {i < items.length - 1 ? (
                      <button className="btn primary" disabled={!solved} onClick={() => setPracIdx(i + 1)}>
                        {solved ? '下一题 →' : '先做完这一题'}
                      </button>
                    ) : (
                      <button className="btn primary" disabled={!solved} onClick={nextStep}>下一步：反馈 →</button>
                    )}
                  </div>
                </>
              )
            })()
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('demo')}>← 上一步</button>
          </div>
        </section>
      )}

      {step === 'feedback' && (
        <section className="diag-card">
          <h3>第 7 步 · 反馈</h3>
          <p>刚才一共做了 <strong>{quizTotal}</strong> 道题，答对 <strong>{quizRight}</strong> 道。</p>
          <p className="ns-encourage">
            {quizTotal === 0 ? '还没有作答记录。回到诊断或练习做一做吧。' : quizRight === quizTotal ? '你已经会啦！继续保持。' : '这里再看一下，再试试就会更熟练。'}
          </p>
          {lastError ? <p>错因提示：<strong>{ERROR_TAG_NAME[lastError]}</strong> —— {ERROR_TAG_ACTION[lastError]}</p> : null}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('practice')}>← 上一步</button>
            <button className="btn primary" onClick={nextStep}>下一步：迁移 →</button>
          </div>
        </section>
      )}

      {step === 'transfer' && (
        <section className="diag-card">
          <h3>第 8 步 · 迁移</h3>
          {transferItems.length > 0 ? (
            <>
              <p>换一种问法，看看能不能用上刚才学的方法。</p>
              {renderItem(transferItems[0], 1)}
            </>
          ) : (
            <p>这个知识点暂时没有迁移题。可以打开相关课时，完成课时的“动手”和“检测”作为迁移练习。</p>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => go('feedback')}>← 上一步</button>
            <button className="btn primary" onClick={nextStep}>下一步：计划 →</button>
          </div>
        </section>
      )}

      {step === 'plan' && (
        <section className="diag-card">
          <h3>第 9 步 · 计划</h3>
          <p>今天的学习完成了。</p>
          <p>当前掌握度：{mastery ? `${STATE_NAME[mastery.state]} · ${mastery.score} 分` : '未接触'}</p>
          <p>下次复习：{reviewItem && reviewItem.dueDate ? reviewItem.dueDate : '完成一次作答后会自动安排（1 / 3 / 7 / 14 天）。'}</p>
          <p>今日用时（估算）：约 {Math.max(1, Math.round((quizTotal * 40) / 60))} 分钟。</p>
          <div className="actions">
            <button className="btn primary" onClick={onExit}>回学习地图 →</button>
          </div>
        </section>
      )}
    </div>
  )
}
