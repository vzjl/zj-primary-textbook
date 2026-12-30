import { useMemo, useRef, useState } from 'react'
import type { Subject } from './types'
import { SUBJECT_NAME } from './content'
import manualMd from './content/grades/g2-t1/diagnosis/v1-manual.md?raw'
import { Stem } from './Stem'
import { kpInLessons } from './diagContent'
import {
  V1_DOMAIN_NAME, v1Kp, v1KpName, v1Map, v1PaperOf, v1PaperSubjects, v1Points,
  type V1Item, type V1Paper, type V1Point,
} from './v1Content'
import {
  addWrongChar, buildItemRecord, compareProgress, getV1, initialRun, kpProgressOf, latestRun,
  recordV1Run, removeWrongChar, reviewWrongChar, runsOf, V1_ERROR_CODES, V1_KP_STATUS_NAME, wrongCharReady,
  dueWrongChars, WC_STATUS_NAME,
  type V1KpStatus,
} from './v1Diag'
import {
  V1_ERROR_ACTION, V1_ERROR_NAME,
  type V1ErrorCode, type V1ItemRecord, type V1Observation, type V1Phase, type V1Run,
} from './v1Model'
import { localDate } from './diagnosis'
import { Figure } from './visuals'
import { TapFill } from './TapAnswer'

// ---------- 小工具 ----------
const round1 = (n: number) => Math.round(n * 10) / 10

function scoreLevel(pct: number): string {
  if (pct >= 90) return '熟练（保留间隔复习，适当迁移）'
  if (pct >= 80) return '基本掌握（练习变式补薄弱）'
  if (pct >= 60) return '部分掌握（针对性讲解 + 专项训练）'
  if (pct >= 40) return '掌握不足（回基础概念重新教学）'
  return '尚未建立（检查前置知识，分步教学）'
}

const LEVEL_KEYS: V1KpStatus[] = ['mastered', 'partial', 'unmastered', 'untested']

function startOfWeek(d: Date): string {
  const t = new Date(d)
  const day = t.getDay() || 7
  t.setDate(t.getDate() - (day - 1))
  return localDate(t)
}
void startOfWeek

// ---------- 初诊卷 / 复测卷 ----------
interface Draft {
  raw: string
  /** 0 = 独立完成；1/2/3 = 提示次数 */
  hints: number
  explain: string
  prompt: string
  evidence: string
  level: number
}

const emptyDraft = (): Draft => ({ raw: '', hints: 0, explain: '', prompt: '', evidence: '', level: -1 })

function V1ChoiceView({ item, value, onChange }: { item: V1Item; value: string; onChange: (v: string) => void }) {
  return (
    <div className="v1-options">
      {(item.options || []).map((opt, i) => {
        const key = String.fromCharCode(65 + i)
        const on = value.trim().toUpperCase() === key
        return (
          <button key={key} type="button" className={`v1-option ${on ? 'on' : ''}`} onClick={() => onChange(key)}>
            <span className="v1-opt-key">{key}</span>
            <span>{opt}</span>
          </button>
        )
      })}
    </div>
  )
}

function V1ItemInput({ item, draft, onPatch }: { item: V1Item; draft: Draft; onPatch: (p: Partial<Draft>) => void }) {
  if (item.type === 'choice') {
    return <V1ChoiceView item={item} value={draft.raw} onChange={(v) => onPatch({ raw: v })} />
  }
  if (item.type === 'fill') {
    const n = item.answers?.length ?? 1
    const parts = draft.raw ? draft.raw.split('；') : []
    return (
      <TapFill
        answers={item.answers ?? [['']]}
        choices={item.choices}
        value={Array.from({ length: n }, (_, k) => parts[k] ?? '')}
        onChange={(arr) => onPatch({ raw: arr.join('；') })}
        extra={item.stem}
      />
    )
  }
  return (
    <div className="v1-open">
      {item.rubric ? <details className="v1-rubric"><summary>评分标准（家长评）</summary><p>{item.rubric}</p></details> : null}
      <div className="v1-levels">
        {(item.levels || []).map((lv, i) => (
          <label key={i} className={`v1-level ${draft.level === i ? 'on' : ''}`}>
            <input type="radio" name={`lv-${item.id}`} checked={draft.level === i} onChange={() => onPatch({ level: i })} />
            <span>{lv.label}</span>
            <strong>{lv.points} 分</strong>
          </label>
        ))}
      </div>
      <details className="v1-more">
        <summary>孩子口头回答的补充记录（可选，不用打字也能评）</summary>
        <textarea
          rows={2}
          value={draft.raw}
          onChange={(e) => onPatch({ raw: e.target.value })}
          placeholder="家长代记孩子的原话（可选）"
        />
      </details>
    </div>
  )
}

function V1PaperView({ subject, phase: initialPhase, onBack, onChange }: {
  subject: Subject
  phase: V1Phase
  onBack: () => void
  onChange: () => void
}) {
  const paper: V1Paper = v1PaperOf(subject)
  const [phase, setPhase] = useState<V1Phase>(initialPhase)
  const [step, setStep] = useState<'intro' | 'items'>('intro')
  const [modIdx, setModIdx] = useState(0)
  const [itemIdx, setItemIdx] = useState(0)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [obs, setObs] = useState<Record<string, { level: number; note: string }>>({})
  const [result, setResult] = useState<{ run: V1Run; paired: { item: V1Item; rec: V1ItemRecord }[] } | null>(null)
  const starts = useRef<Record<string, number>>({})

  const modules = paper.modules
  const curMod = modules[Math.min(modIdx, modules.length - 1)]
  const items = useMemo(() => paper.items.filter((it) => it.module === curMod.id), [paper, curMod.id])
  const passageOf = (id?: string) => paper.passages?.find((p) => p.id === id)
  const draftOf = (id: string) => drafts[id] ?? emptyDraft()
  const patch = (id: string, p: Partial<Draft>) => setDrafts((prev) => ({ ...prev, [id]: { ...(prev[id] ?? emptyDraft()), ...p } }))
  const markStart = (id: string) => { if (!starts.current[id]) starts.current[id] = Date.now() }

  const isAnswered = (it: V1Item) => {
    const d = draftOf(it.id)
    if (it.type === 'open') return d.level >= 0
    if (it.type === 'choice') return d.raw.trim() !== ''
    const n = it.answers?.length ?? 1
    const parts = d.raw.split('；')
    return Array.from({ length: n }, (_, k) => parts[k] ?? '').every((v) => v.trim() !== '')
  }
  const answeredInModule = (mid: string) => paper.items.filter((it) => it.module === mid && isAnswered(it)).length
  const totalAnswered = paper.items.filter(isAnswered).length

  const submit = () => {
    const missing = paper.items.length - totalAnswered
    if (missing > 0 && !confirm(`还有 ${missing} 题没有作答或没有评分，仍然交卷吗？`)) return
    const now = Date.now()
    const paired: { item: V1Item; rec: V1ItemRecord }[] = []
    for (const item of paper.items) {
      const d = draftOf(item.id)
      const raw = item.type === 'open' && !d.raw.trim() && d.level >= 0
        ? `【口头作答】${item.levels?.[d.level]?.label ?? ''}`
        : d.raw
      const rec = buildItemRecord(paper, item, {
        raw,
        independent: d.hints === 0,
        hintCount: d.hints,
        elapsedSec: starts.current[item.id] ? (now - starts.current[item.id]!) / 1000 : (isAnswered(item) ? item.estSec : 0),
        explanation: d.explain,
        promptNote: d.prompt,
        evidence: d.evidence,
        openLevelIdx: d.level >= 0 ? d.level : undefined,
      }, phase)
      if (!isAnswered(item)) rec.conclusion = '未作答'
      paired.push({ item, rec })
    }
    const total = round1(paired.reduce((s, p) => s + p.rec.got, 0))
    const max = round1(paper.items.reduce((s, it) => s + it.points, 0))
    const modScores = modules.map((m) => {
      const got = paired.filter((p) => p.item.module === m.id).reduce((s, p) => s + p.rec.got, 0)
      return { id: m.id, name: m.name, points: m.points, got: round1(got) }
    })
    const observations: V1Observation[] = (paper.observations || []).map((def) => {
      const o = obs[def.id] || { level: 0, note: '' }
      const row: V1Observation = { id: def.id, label: def.label, level: Math.max(0, o.level) }
      if (o.note.trim()) row.note = o.note.trim().slice(0, 300)
      return row
    }).filter((o) => o.level > 0 || o.note)
    const run: V1Run = {
      id: `run-${paper.id}-${now}`,
      paperId: paper.id,
      subject: paper.subject,
      gradeId: paper.gradeId,
      at: new Date(now).toISOString(),
      phase,
      total,
      max,
      modules: modScores,
      items: paired.map((p) => p.rec),
    }
    if (observations.length) run.observations = observations
    recordV1Run(run)
    onChange()
    setResult({ run, paired })
    window.scrollTo(0, 0)
  }

  const reset = (nextPhase: V1Phase) => {
    setResult(null)
    setPhase(nextPhase)
    setStep('intro')
    setModIdx(0)
    setDrafts({})
    setObs({})
    starts.current = {}
    window.scrollTo(0, 0)
  }

  // ---------- 结果页 ----------
  if (result) {
    const { run, paired } = result
    const pct = run.max > 0 ? (run.total / run.max) * 100 : 0
    const prog = kpProgressOf([run])
    const kps = Object.values(prog).sort((a, b) => a.kpId.localeCompare(b.kpId))
    const wrong = paired.filter((p) => p.rec.got < p.rec.points - 0.001)
    const obsDefs = paper.observations || []
    return (
      <div className="page v1-page">
        <div className="topbar">
          <button className="back" onClick={onBack}>← 学习地图</button>
          <span className="topbar-title">{SUBJECT_NAME[subject]} · {phase === 'retest' ? '复测卷' : '初诊卷'} V1.0</span>
        </div>
        <section className="diag-card v1-result-head">
          <h2>{SUBJECT_NAME[subject]}{phase === 'retest' ? '复测' : '初诊'}结果</h2>
          <div className="v1-total"><strong>{run.total}</strong> / {run.max} 分</div>
          <p className="v1-level-note">初步筛查：{scoreLevel(pct)}</p>
          <p className="footnote">总分只用于初步筛查，不能凭一道题判定「掌握 / 未掌握」；请结合下面的知识点状态与隔天验证题一起看。</p>
        </section>
        <section className="diag-card">
          <h3>分模块得分</h3>
          <div className="v1-mod-scores">
            {run.modules.map((m) => {
              const p = m.points > 0 ? (m.got / m.points) * 100 : 0
              return (
                <div key={m.id} className="v1-mod-row">
                  <span className="v1-mod-name">{m.id} {m.name}</span>
                  <span className="v1-mod-bar"><i style={{ width: `${Math.max(2, Math.min(100, p))}%` }} /></span>
                  <span className="v1-mod-num">{m.got} / {m.points}</span>
                </div>
              )
            })}
          </div>
        </section>
        <section className="diag-card">
          <h3>知识点诊断结论（{kps.length} 个）</h3>
          <div className="v1-kp-list">
            {kps.map((k) => (
              <span key={k.kpId} className={`v1-kp-tag st-${k.status}`}>
                {v1KpName(k.kpId)} · {V1_KP_STATUS_NAME[k.status]}
                {k.hintCount > 0 ? `（提示 ${k.hintCount} 次）` : ''}
              </span>
            ))}
          </div>
        </section>
        <section className="diag-card">
          <h3>错题与归因（{wrong.length} 题）</h3>
          {wrong.length === 0 ? <p>全对！仍建议隔天做 2 道验证题，确认不是「碰巧会」。</p> : (
            <div className="v1-wrong-list">
              {wrong.map(({ item, rec }) => {
                const ec = rec.errorCode as V1ErrorCode | undefined
                return (
                  <div key={item.id} className="v1-wrong">
                    <div className="v1-wrong-head">
                      <strong>{item.no}</strong>
                      <span>{v1KpName(item.kpId)}</span>
                      <span className="v1-pts">{rec.got} / {rec.points} 分</span>
                    </div>
                    <p className="v1-stem"><Stem text={item.stem} /></p>
                    <div className="v1-wrong-rows">
                      <div><span>孩子答案</span><strong>{rec.firstAnswer || '（未作答）'}</strong></div>
                      <div><span>正确答案</span><strong>{item.type === 'open' ? (item.answerText || item.rubric || '') : rec.correctAnswer}</strong></div>
                      <div><span>诊断结论</span><strong>{rec.conclusion}{rec.independent ? '' : ` · 提示 ${rec.hintCount} 次`}</strong></div>
                      {ec ? <div><span>错误归因</span><strong>{ec} · {V1_ERROR_NAME[ec]}</strong><p className="v1-action">{V1_ERROR_ACTION[ec]}</p></div> : null}
                      {item.explain ? <div><span>讲解</span><strong>{item.explain}</strong></div> : null}
                      {item.commonError ? <div><span>常见错误</span><strong>{item.commonError}</strong></div> : null}
                      {item.remedy ? <div><span>补救建议</span><strong>{item.remedy}</strong></div> : null}
                      {rec.evidence ? <div><span>依据句</span><strong>{rec.evidence}</strong></div> : null}
                      {rec.explanation ? <div><span>口头解释</span><strong>{rec.explanation}</strong></div> : null}
                      {rec.promptNote ? <div><span>提示后表现</span><strong>{rec.promptNote}</strong></div> : null}
                    </div>
                    {(item.probe || []).length ? <details className="v1-probe"><summary>家长追问 / 提示阶梯</summary><ul>{(item.probe || []).map((p, i) => <li key={i}>{p}</li>)}</ul></details> : null}
                  </div>
                )
              })}
            </div>
          )}
        </section>
        {obsDefs.length > 0 && (
          <section className="diag-card">
            <h3>朗读与口头表达观察（不计分）</h3>
            {obsDefs.map((def) => {
              const o = run.observations?.find((x) => x.id === def.id)
              return (
                <div key={def.id} className="v1-obs-row">
                  <strong>{def.label}</strong>
                  <span>{o && o.level > 0 ? def.levels[o.level - 1] : '未记录'}</span>
                  {o?.note ? <small>{o.note}</small> : null}
                </div>
              )
            })}
          </section>
        )}
        <div className="actions v1-result-actions">
          <button className="btn primary" onClick={onBack}>回学习地图 →</button>
          <button className="btn ghost" onClick={() => reset('retest')}>隔天做复测卷</button>
          <button className="btn ghost" onClick={() => reset('initial')}>重新做初诊卷</button>
        </div>
      </div>
    )
  }

  // ---------- 说明页 ----------
  if (step === 'intro') {
    return (
      <div className="page v1-page">
        <div className="topbar">
          <button className="back" onClick={onBack}>← 学习地图</button>
          <span className="topbar-title">{SUBJECT_NAME[subject]} · {phase === 'retest' ? '复测卷' : '初诊卷'} V1.0</span>
        </div>
        <section className="diag-card">
          <h2>{paper.title}</h2>
          <p>{paper.intro}</p>
          {paper.items.some((it) => it.bLayer || !kpInLessons(it.kpId)) ? (
            <p className="paper-track-note supplement">标注「补充 · 不计同步」的题目来自其他版本或衔接内容，只作了解，不计入当前教材的掌握度与复习计划。</p>
          ) : null}
          <div className="v1-intro-grid">
            <div><span>题量</span><strong>{paper.items.length} 题</strong></div>
            <div><span>总分</span><strong>{paper.modules.reduce((s, m) => s + m.points, 0)} 分</strong></div>
            <div><span>预计用时</span><strong>约 {paper.estMin} 分钟（可分 2–3 次）</strong></div>
          </div>
          <h3>卷面结构</h3>
          <div className="v1-table-wrap">
            <table>
              <thead><tr><th>模块</th><th>内容</th><th>分值</th><th>题数</th></tr></thead>
              <tbody>
                {paper.modules.map((m) => (
                  <tr key={m.id}>
                    <td>{m.id}</td>
                    <td>{m.name}<small>（{m.desc}）</small></td>
                    <td>{m.points}</td>
                    <td>{paper.items.filter((it) => it.module === m.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="diag-card">
          <h3>怎么陪孩子做（家长先看）</h3>
          <ol className="v1-howto">
            <li><strong>先记录，不纠正。</strong>孩子怎么答就怎么记；答错也不当场讲，全部交卷后看结果再讲。</li>
            <li><strong>选完成方式。</strong>每题可选「独立完成」或「提示后完成」；用了提示就选提示次数（1–3 次）。</li>
            <li><strong>口头解释。</strong>做完每题可顺手记下孩子「为什么这样想」的原话；阅读题可记下答案来自哪句话。</li>
            <li><strong>观察项不计分。</strong>朗读与口头表达只做观察记录，不影响总分。</li>
            <li><strong>初诊卷做一次即可</strong>；隔天用「复测卷」抽同类题验证，不急着反复刷同一份。</li>
          </ol>
          <div className="actions">
            <button className="btn primary" onClick={() => { setStep('items'); window.scrollTo(0, 0) }}>开始{phase === 'retest' ? '复测卷' : '初诊卷'} →</button>
            {phase === 'initial' && latestRun(getV1(), subject, 'initial') ? (
              <button className="btn ghost" onClick={() => { setPhase('retest'); setStep('items'); window.scrollTo(0, 0) }}>做复测卷</button>
            ) : null}
            {phase === 'retest' ? (
              <button className="btn ghost" onClick={() => { setPhase('initial'); window.scrollTo(0, 0) }}>改做初诊卷</button>
            ) : null}
          </div>
          {latestRun(getV1(), subject, 'initial') ? (
            <p className="footnote">已做过初诊卷（{latestRun(getV1(), subject, 'initial')!.total} / {latestRun(getV1(), subject, 'initial')!.max} 分，{latestRun(getV1(), subject, 'initial')!.at.slice(0, 10)}）。仍可再做一次对比，但一般建议隔天直接做复测卷。</p>
          ) : null}
        </section>
      </div>
    )
  }

  // ---------- 答题页 ----------
  const lastMod = modIdx >= modules.length - 1
  const safeItemIdx = Math.min(itemIdx, Math.max(0, items.length - 1))
  const isLastItem = safeItemIdx >= items.length - 1
  return (
    <div className="page v1-page">
      <div className="topbar">
        <button className="back" onClick={() => { if (totalAnswered === 0 || confirm('离开会丢失本卷未提交的作答，确定回到学习地图吗？')) onBack() }}>← 学习地图</button>
        <span className="topbar-title">{SUBJECT_NAME[subject]} · {phase === 'retest' ? '复测卷' : '初诊卷'} · {curMod.id} {curMod.name}</span>
      </div>
      <div className="v1-progress">
        <div className="v1-progress-bar"><i style={{ width: `${(totalAnswered / paper.items.length) * 100}%` }} /></div>
        <span>已答 {totalAnswered} / {paper.items.length} 题</span>
      </div>
      <div className="diag-tabs">
        {modules.map((m, i) => (
          <button key={m.id} className={`chip ${i === modIdx ? 'active' : ''}`} onClick={() => { setModIdx(i); setItemIdx(0); window.scrollTo(0, 0) }}>
            {m.id} {m.name}（{answeredInModule(m.id)}/{paper.items.filter((it) => it.module === m.id).length}）
          </button>
        ))}
      </div>
      <p className="v1-mod-desc">{curMod.desc} · 本模块 {curMod.points} 分</p>
      <div className="q-progress">
        <span className="q-page">本模块 第 {safeItemIdx + 1} / {items.length} 题</span>
        <span className="q-dots">
          {items.map((it, i) => <i key={it.id} className={isAnswered(it) ? 'done' : i === safeItemIdx ? 'cur' : ''} />)}
        </span>
      </div>
      {items.filter((_, i) => i === safeItemIdx).map((item) => {
        const d = draftOf(item.id)
        const psg = passageOf(item.passage)
        return (
          <section key={item.id} className="diag-card v1-item" onFocusCapture={() => markStart(item.id)} onPointerDownCapture={() => markStart(item.id)}>
            <div className="v1-item-head">
              <span className="v1-no">{item.no}</span>
              <span className="v1-badge">{v1KpName(item.kpId)}</span>
              {item.tag ? <span className="v1-badge soft">{item.tag}</span> : null}
              {item.bLayer || !kpInLessons(item.kpId) ? <span className="v1-badge b">补充 · 不计同步</span> : null}
              <span className="v1-pts">{item.points} 分</span>
            </div>
            {psg ? (
              <details className="v1-passage" open={item.id.endsWith('1') || item.id.endsWith('6')}>
                <summary>短文：{psg.title}</summary>
                <div className="v1-passage-text">{psg.text}</div>
              </details>
            ) : null}
            <p className="v1-stem"><Stem text={item.stem} /></p>
            <Figure text={item.stem} subject={subject} />
            <V1ItemInput item={item} draft={d} onPatch={(p) => patch(item.id, p)} />
            <div className="v1-meta">
              <label>
                完成方式
                <select value={d.hints} onChange={(e) => patch(item.id, { hints: Number(e.target.value) })}>
                  <option value={0}>独立完成</option>
                  <option value={1}>提示后完成（1 次提示）</option>
                  <option value={2}>提示后完成（2 次提示）</option>
                  <option value={3}>提示后完成（3 次及以上）</option>
                </select>
              </label>
            </div>
            <details className="v1-more">
              <summary>补充记录：口头解释 / 提示后表现 / 依据句</summary>
              <label className="v1-field">
                <span>口头解释（孩子怎么说）</span>
                <textarea rows={2} value={d.explain} onChange={(e) => patch(item.id, { explain: e.target.value })} />
              </label>
              <label className="v1-field">
                <span>提示后表现</span>
                <input type="text" value={d.prompt} onChange={(e) => patch(item.id, { prompt: e.target.value })} placeholder="给了什么提示、孩子如何反应" />
              </label>
              {(item.evidence || item.passage) ? (
                <label className="v1-field">
                  <span>依据句（答案来自文中哪句话）</span>
                  <input type="text" value={d.evidence} onChange={(e) => patch(item.id, { evidence: e.target.value })} placeholder="抄下文中那句原话" />
                </label>
              ) : null}
            </details>
            {(item.probe || []).length ? (
              <details className="v1-probe">
                <summary>家长追问 / 提示阶梯（用了就记提示次数）</summary>
                <ol>{(item.probe || []).map((p, i) => <li key={i}>{p}</li>)}</ol>
              </details>
            ) : null}
          </section>
        )
      })}

      {lastMod && isLastItem && (paper.observations || []).length > 0 && (
        <section className="diag-card">
          <h3>朗读与口头表达观察（不计分）</h3>
          <p className="footnote">只做观察记录，不打分、不影响总分；没有观察到可留空。</p>
          {(paper.observations || []).map((def) => {
            const o = obs[def.id] || { level: 0, note: '' }
            return (
              <div key={def.id} className="v1-obs-def">
                <strong>{def.label}</strong>
                <p className="footnote">{def.hint}</p>
                <select
                  value={o.level}
                  onChange={(e) => setObs((prev) => ({ ...prev, [def.id]: { ...o, level: Number(e.target.value) } }))}
                >
                  <option value={0}>未观察</option>
                  {def.levels.map((lv, i) => <option key={i} value={i + 1}>{i + 1}. {lv}</option>)}
                </select>
                <input
                  type="text"
                  value={o.note}
                  placeholder="具体表现（可选，如：漏 2 字、复述有顺序词）"
                  onChange={(e) => setObs((prev) => ({ ...prev, [def.id]: { ...o, note: e.target.value } }))}
                />
              </div>
            )
          })}
        </section>
      )}

      <div className="actions v1-nav">
        {safeItemIdx > 0 ? (
          <button className="btn ghost" onClick={() => { setItemIdx(safeItemIdx - 1); window.scrollTo(0, 0) }}>← 上一题</button>
        ) : modIdx > 0 ? (
          <button className="btn ghost" onClick={() => { setModIdx(modIdx - 1); setItemIdx(0); window.scrollTo(0, 0) }}>← 上一模块</button>
        ) : null}
        {!isLastItem ? (
          <button className="btn primary" onClick={() => { setItemIdx(safeItemIdx + 1); window.scrollTo(0, 0) }}>下一题 →</button>
        ) : !lastMod ? (
          <button className="btn primary" onClick={() => { setModIdx(modIdx + 1); setItemIdx(0); window.scrollTo(0, 0) }}>下一模块 →</button>
        ) : (
          <button className="btn primary" onClick={submit}>交卷并保存 →</button>
        )}
      </div>
    </div>
  )
}

// ---------- 知识点地图 + 错字档案 + 对比 ----------
function V1MapView({ onBack, onOpenPaper, onStartNine, onChange }: {
  onBack: () => void
  onOpenPaper?: (subject: Subject, phase: V1Phase) => void
  onStartNine?: (kpId: string) => void
  onChange: () => void
}) {
  const [subject, setSubject] = useState<'all' | Subject>('all')
  const [domain, setDomain] = useState('all')
  const [textbook, setTextbook] = useState('all')
  const [status, setStatus] = useState<'all' | V1KpStatus>('all')
  const [q, setQ] = useState('')
  const [tick, setTick] = useState(0)
  void tick
  const bump = () => { setTick((t) => t + 1); onChange() }

  const v1 = getV1()
  const progress = kpProgressOf(v1.runs)
  const today = localDate(new Date())
  const dueChars = dueWrongChars(v1, today)
  const statusOf = (p: V1Point): V1KpStatus => progress[p.kpId]?.status ?? 'untested'

  const domains = subject === 'all' ? [] : v1Map.domains[subject]
  const points = v1Points.filter((p) => {
    if (subject !== 'all' && p.subject !== subject) return false
    if (domain !== 'all' && p.domain !== domain) return false
    if (textbook !== 'all' && p.textbook !== textbook) return false
    if (status !== 'all' && statusOf(p) !== status) return false
    if (q.trim()) {
      const t = q.trim()
      if (!`${p.name}${p.kpId}${p.commonError}${p.remedy}${p.domain}`.includes(t)) return false
    }
    return true
  })
  const counts: Record<V1KpStatus, number> = { mastered: 0, partial: 0, unmastered: 0, untested: 0 }
  for (const p of v1Points) counts[statusOf(p)]++

  // 错字档案
  const [wcForm, setWcForm] = useState({ char: '', pinyin: '', kind: '认读', source: '' })
  const addWc = () => {
    if (!wcForm.char.trim()) return
    addWrongChar(wcForm)
    setWcForm({ char: '', pinyin: '', kind: '认读', source: '' })
    bump()
  }

  // 对比
  const compare = (['chinese', 'math'] as Subject[]).filter((s) => v1PaperSubjects.includes(s)).map((s) => {
    const runs = runsOf(v1, s)
    const init = initialRun(v1, s)
    const later = init ? runs.filter((r) => r.id !== init.id) : []
    return { subject: s, init, later, rows: compareProgress(init ? [init] : [], later) }
  }).filter((c) => c.init)

  return (
    <div className="page v1-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 学习地图</button>
        <span className="topbar-title">🗺 知识点地图 V1.0（{v1Points.length} 个知识点）</span>
      </div>

      <section className="diag-card">
        <h3>V1.0 知识点状态总览</h3>
        <div className="state-bars">
          {LEVEL_KEYS.map((st) => (
            <div key={st} className={`state-bar v1-st-${st}`}>
              <span className="sb-name">{V1_KP_STATUS_NAME[st]}</span>
              <span className="sb-num">{counts[st]}</span>
            </div>
          ))}
        </div>
        <div className="v1-mastery-grid" aria-label="知识点掌握度格">
          {(['chinese', 'math'] as Subject[]).map((s) => (
            <div key={s} className="v1-mg-row">
              <span className="v1-mg-label">{SUBJECT_NAME[s]}</span>
              <div className="v1-mg-cells">
                {v1Points.filter((p) => p.subject === s).map((p) => {
                  const st = statusOf(p)
                  return (
                    <button
                      key={p.kpId}
                      type="button"
                      className={`v1-mg-cell st-${st}`}
                      title={`${p.name} · ${V1_KP_STATUS_NAME[st]}`}
                      aria-label={`${p.name}：${V1_KP_STATUS_NAME[st]}`}
                      onClick={() => { setSubject(s); setDomain('all'); setStatus('all'); setQ(p.name) }}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="footnote">掌握度格：每一格是一个知识点（点击可筛选到该点），绿色=已掌握，浅绿=部分掌握，红色=未掌握，灰色=未测。</p>
        <p className="footnote">状态来自 V1.0 初诊卷 / 复测卷：独立做对为「已掌握」，提示后做对或部分得分为「部分掌握」，未答对为「未掌握」；没做过的点为「未测」。单次答题不等于最终结论，以隔天验证与复测为准。</p>
        {onOpenPaper ? (
          <div className="actions">
            {v1PaperSubjects.map((s) => {
              const last = latestRun(v1, s)
              return (
                <button key={s} className="btn primary" onClick={() => onOpenPaper(s, last?.phase === 'initial' ? 'retest' : 'initial')}>
                  {last ? `再做${SUBJECT_NAME[s]}复测卷` : `做${SUBJECT_NAME[s]}初诊卷 V1.0`}
                  {last ? `（上次 ${last.total}/${last.max}）` : ''}
                </button>
              )
            })}
          </div>
        ) : null}
      </section>

      <section className="diag-card">
        <h3>筛选</h3>
        <div className="v1-filters">
          <select value={subject} onChange={(e) => { setSubject(e.target.value as 'all' | Subject); setDomain('all') }}>
            <option value="all">全部学科</option>
            {v1PaperSubjects.map((s) => <option key={s} value={s}>{SUBJECT_NAME[s]}</option>)}
          </select>
          <select value={domain} onChange={(e) => setDomain(e.target.value)} disabled={subject === 'all'}>
            <option value="all">全部领域</option>
            {(domains || []).map((d) => <option key={d.no} value={d.name}>{d.no} {d.name}</option>)}
          </select>
          <select value={textbook} onChange={(e) => setTextbook(e.target.value)}>
            <option value="all">全部教材归属</option>
            <option value="二上">二上</option>
            <option value="二下">二下</option>
            <option value="前置（一上）">前置（一上）</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'all' | V1KpStatus)}>
            <option value="all">全部状态</option>
            {LEVEL_KEYS.map((st) => <option key={st} value={st}>{V1_KP_STATUS_NAME[st]}</option>)}
          </select>
          <input type="search" placeholder="搜索知识点 / 常见错误" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <p className="footnote">当前显示 {points.length} / {v1Points.length} 个知识点。点开每一条可看前置依赖、承载课时、重难点、常见错误与补救。</p>
        <div className="v1-points">
          {points.map((p) => {
            const st = statusOf(p)
            const pr = progress[p.kpId]
            return (
              <details key={p.kpId} className="v1-point">
                <summary>
                  <span className="v1-point-name">{p.name}</span>
                  <span className="v1-point-id">{p.kpId}</span>
                  <span className={`v1-kp-tag st-${st}`}>{V1_KP_STATUS_NAME[st]}</span>
                  <span className="v1-badge soft">{p.subject === 'chinese' ? '语文' : '数学'} · {p.domain} · {p.textbook}</span>
                  {p.track === 'supplement' ? <span className="v1-badge b">补充 · 不计同步</span> : null}
                </summary>
                <div className="v1-point-body">
                  <div className="v1-kv"><span>能力要求</span><strong>{p.ability}{p.status ? ` · 状态：${p.status}` : ''}{p.status === '补齐' ? '（经典版/补充内容，不计入 2025 新版同步诊断）' : ''}</strong></div>
                  {p.prerequisites.length > 0 && (
                    <div className="v1-kv"><span>前置依赖</span><strong>{p.prerequisites.map((id) => `${v1KpName(id)}（${id}）`).join('；')}</strong></div>
                  )}
                  <div className="v1-kv"><span>承载课时</span><strong>{p.chapters.length ? p.chapters.map((c) => `${c.id} ${c.title}`).join('；') : '无直接课时（诊断/补齐点）'}</strong></div>
                  <div className="v1-kv"><span>重难点</span><strong>{p.importance}</strong></div>
                  <div className="v1-kv"><span>常见错误</span><strong>{p.commonError}</strong></div>
                  <div className="v1-kv"><span>补救</span><strong>{p.remedy}</strong></div>
                  {pr ? (
                    <div className="v1-kv"><span>最近作答</span><strong>{pr.lastNo} 题 · {pr.lastGot}/{pr.lastPoints} 分 · {pr.independent ? '独立完成' : `提示 ${pr.hintCount} 次`} · {pr.attempts} 次记录</strong></div>
                  ) : null}
                  {onStartNine ? <div className="actions"><button className="btn ghost" onClick={() => onStartNine(p.kpId)}>用九步法学这个知识点 →</button></div> : null}
                </div>
              </details>
            )
          })}
        </div>
      </section>

      <section className="diag-card">
        <h3>错字档案（{v1.wrongChars.length} 字）</h3>
        <p className="footnote">从 A / B / E 模块写错的字里挑出来登记。抽测规则：答错→马上再复习；答对→1 天后复习；连续答对 3 次→已掌握（7 天后抽查）。每天先复习今天到期的字，再学新字。</p>
        {v1.wrongChars.length > 0 && (
          <p className="v1-wc-due">
            今天该复习：<strong>{dueChars.length}</strong> 字
            {dueChars.length > 0 ? `（${dueChars.slice(0, 8).map((w) => w.char).join(' ')}${dueChars.length > 8 ? ' …' : ''}）` : '，都掌握啦 🎉'}
          </p>
        )}
        <div className="v1-wc-form">
          <input type="text" placeholder="字" value={wcForm.char} onChange={(e) => setWcForm({ ...wcForm, char: e.target.value })} />
          <input type="text" placeholder="拼音（可选）" value={wcForm.pinyin} onChange={(e) => setWcForm({ ...wcForm, pinyin: e.target.value })} />
          <select value={wcForm.kind} onChange={(e) => setWcForm({ ...wcForm, kind: e.target.value })}>
            {['认读', '书写', '形近', '同音', '多音', '词语', '笔顺'].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <input type="text" placeholder="来源（如 B1 / 第 3 课）" value={wcForm.source} onChange={(e) => setWcForm({ ...wcForm, source: e.target.value })} />
          <button className="btn primary" onClick={addWc}>加入档案</button>
        </div>
        {v1.wrongChars.length === 0 ? <p>还没有登记错字。</p> : (
          <div className="v1-wc-list">
            {v1.wrongChars.map((w) => (
              <div key={w.id} className="v1-wc">
                <div className="v1-wc-main">
                  <strong className="v1-wc-char">{w.char}</strong>
                  <span>{w.pinyin || ''}</span>
                  <span className="v1-badge soft">{w.kind}</span>
                  {w.source ? <span className="v1-badge soft">{w.source}</span> : null}
                  {wrongCharReady(w) ? <span className="v1-badge ok">可出档</span> : null}
                  <span className={`v1-badge wc-${w.status || 'learning'}`}>{WC_STATUS_NAME[w.status || 'learning']}</span>
                  <small>
                    连对 {w.correctStreak ?? 0} 次 · 对 {w.right} · 错 {w.wrong}
                    {w.nextReviewAt ? ` · 下次 ${w.nextReviewAt.slice(0, 10)}` : ''}
                  </small>
                </div>
                <div className="v1-wc-actions">
                  <button className="btn ghost" onClick={() => { reviewWrongChar(w.id, true); bump() }}>抽测对</button>
                  <button className="btn ghost" onClick={() => { reviewWrongChar(w.id, false); bump() }}>抽测错</button>
                  <button className="btn ghost" onClick={() => { if (confirm(`把「${w.char}」移出错字档案？`)) { removeWrongChar(w.id); bump() } }}>出档</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {compare.length > 0 && (
        <section className="diag-card">
          <h3>初诊 vs 复测对比</h3>
          {compare.map((c) => (
            <div key={c.subject} className="v1-compare">
              <h4>{SUBJECT_NAME[c.subject]}：初诊 {c.init?.total}/{c.init?.max}（{c.init?.at.slice(0, 10)}）{c.later.length ? ` → 最近 ${c.later[c.later.length - 1].total}/${c.later[c.later.length - 1].max}` : '（还没有复测）'}</h4>
              {c.rows.length === 0 ? <p className="footnote">还没有可对比的知识点。</p> : (
                <div className="v1-table-wrap">
                  <table>
                    <thead><tr><th>知识点</th><th>初诊</th><th>最近</th><th>变化</th></tr></thead>
                    <tbody>
                      {c.rows.map((r) => (
                        <tr key={r.kpId}>
                          <td>{v1KpName(r.kpId)}<small>{r.kpId}</small></td>
                          <td>{V1_KP_STATUS_NAME[r.initial]}</td>
                          <td>{V1_KP_STATUS_NAME[r.latest]}</td>
                          <td>{r.improved ? '↑ 进步' : r.initial === r.latest ? '持平' : '仍待提升'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

// ---------- 六周手册（Markdown 轻量渲染） ----------
function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function inlineMd(s: string): string {
  return escHtml(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}
function mdToHtml(md: string): string {
  const lines = md.split(/\r?\n/)
  const out: string[] = []
  const isSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l)
  const cells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => inlineMd(c.trim()))
  const blockStart = (l: string, i: number) =>
    /^#{1,4}\s/.test(l) || /^---+\s*$/.test(l) || l.startsWith('> ') || /^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l) ||
    (l.includes('|') && i + 1 < lines.length && isSep(lines[i + 1]))
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.includes('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = cells(line)
      i += 2
      const rows: string[] = []
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(`<tr>${cells(lines[i]).map((c) => `<td>${c}</td>`).join('')}</tr>`)
        i++
      }
      out.push(`<div class="v1-table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`)
      continue
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) { const lv = h[1].length; out.push(`<h${lv + 1}>${inlineMd(h[2])}</h${lv + 1}>`); i++; continue }
    if (/^---+\s*$/.test(line)) { out.push('<hr/>'); i++; continue }
    if (line.startsWith('> ')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].startsWith('> ')) { buf.push(inlineMd(lines[i].slice(2))); i++ }
      out.push(`<blockquote>${buf.join('<br/>')}</blockquote>`)
      continue
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { buf.push(`<li>${inlineMd(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`); i++ }
      out.push(`<ul>${buf.join('')}</ul>`)
      continue
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { buf.push(`<li>${inlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`); i++ }
      out.push(`<ol>${buf.join('')}</ol>`)
      continue
    }
    const buf: string[] = []
    while (i < lines.length && lines[i].trim() && !blockStart(lines[i], i)) { buf.push(inlineMd(lines[i])); i++ }
    if (buf.length) out.push(`<p>${buf.join(' ')}</p>`)
    else i++
  }
  return out.join('\n')
}

function V1ManualView({ onBack }: { onBack: () => void }) {
  const html = useMemo(() => mdToHtml(manualMd), [])
  return (
    <div className="page v1-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 学习地图</button>
        <span className="topbar-title">📅 六周家庭教学执行手册 V1.0</span>
      </div>
      <article className="diag-card v1-doc" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  )
}

export { V1PaperView, V1MapView, V1ManualView }
