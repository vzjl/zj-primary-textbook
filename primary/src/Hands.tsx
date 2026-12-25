import { useMemo, useRef, useState } from 'react'
import type { Hands } from './types'
import { NumberPad } from './TapAnswer'

export function HandsView({ hands, onDone }: { hands: Hands; onDone: () => void }) {
  switch (hands.type) {
    case 'sort':
      return <SortHands h={hands} onDone={onDone} />
    case 'array':
      return <ArrayHands h={hands} onDone={onDone} />
    case 'groups':
      return <GroupsHands h={hands} onDone={onDone} />
    case 'match':
      return <MatchHands h={hands} onDone={onDone} />
    case 'order':
      return <OrderHands h={hands} onDone={onDone} />
    case 'pick':
      return <PickHands h={hands} onDone={onDone} />
    case 'measure':
      return <MeasureHands h={hands} onDone={onDone} />
    case 'calc':
      return <CalcHands h={hands} onDone={onDone} />
  }
}

function HandsHead({ prompt, hint }: { prompt: string; hint?: string }) {
  return (
    <div className="hands-head">
      <div className="hands-title">✋ {prompt}</div>
      {hint ? <div className="hands-hint">{hint}</div> : null}
    </div>
  )
}

/* ---------- 1. 分类（拖/点） ---------- */
function SortHands({ h, onDone }: { h: Extract<Hands, { type: 'sort' }>; onDone: () => void }) {
  const [placed, setPlaced] = useState<Record<number, string>>({})
  const [sel, setSel] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)

  const pool = h.items.map((it, i) => ({ it, i })).filter(({ i }) => placed[i] === undefined)
  const allPlaced = pool.length === 0
  const wrong = checked ? h.items.filter((it, i) => placed[i] !== undefined && placed[i] !== it.bin).length : 0

  const place = (bin: string) => {
    if (sel === null) return
    setPlaced({ ...placed, [sel]: bin })
    setSel(null)
    setChecked(false)
  }

  const check = () => {
    setChecked(true)
    const ok = h.items.every((it, i) => placed[i] === it.bin)
    if (ok) onDone()
  }

  return (
    <div className="hands">
      <HandsHead prompt={h.prompt} hint={h.hint || '点一个物品，再点它该去的筐子。'} />
      <div className="pool">
        {pool.map(({ it, i }) => (
          <button key={i} className={`pool-item ${sel === i ? 'sel' : ''}`} onClick={() => setSel(i)}>
            {it.emoji ? <span className="pe">{it.emoji}</span> : null}
            {it.label}
          </button>
        ))}
        {pool.length === 0 && <span className="pool-empty">物品都分好啦，点下面的按钮检查。</span>}
      </div>
      <div className="bins" style={{ gridTemplateColumns: `repeat(${Math.min(h.bins.length, 4)}, 1fr)` }}>
        {h.bins.map((b) => (
          <div
            key={b.id}
            className={`bin ${sel !== null ? 'ready' : ''}`}
            onClick={() => place(b.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const idx = Number(e.dataTransfer.getData('text/plain'))
              if (!Number.isNaN(idx)) {
                setPlaced({ ...placed, [idx]: b.id })
                setChecked(false)
              }
            }}
          >
            <div className="bin-label">{b.label}</div>
            <div className="bin-items">
              {h.items.map((it, i) =>
                placed[i] === b.id ? (
                  <button
                    key={i}
                    className={`chip-item ${checked ? (it.bin === b.id ? 'good' : 'bad') : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      const np = { ...placed }
                      delete np[i]
                      setPlaced(np)
                      setChecked(false)
                    }}
                  >
                    {it.emoji ? `${it.emoji} ` : ''}
                    {it.label} ×
                  </button>
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="hands-actions">
        {!allPlaced && <span className="muted">还有 {pool.length} 个没放</span>}
        {allPlaced && (
          <button className="btn primary" onClick={check}>
            {checked ? (wrong === 0 ? '全对啦 ✓' : `再检查（${wrong} 个放错）`) : '检查'}
          </button>
        )}
        {checked && wrong > 0 && (
          <button
            className="btn ghost"
            onClick={() => {
              // 把放错的退回物品区
              const np = { ...placed }
              h.items.forEach((it, i) => {
                if (np[i] !== undefined && np[i] !== it.bin) delete np[i]
              })
              setPlaced(np)
              setChecked(false)
            }}
          >
            退回放错的
          </button>
        )}
        {checked && wrong === 0 && <span className="okmsg">分对了！分类标准清楚，结果就清楚。</span>}
      </div>
    </div>
  )
}

/* ---------- 2. 点阵图 ---------- */
function ArrayHands({ h, onDone }: { h: Extract<Hands, { type: 'array' }>; onDone: () => void }) {
  const { rows, cols } = h.challenge
  const [on, setOn] = useState<Set<string>>(new Set())
  const [done, setDone] = useState(false)
  const key = (r: number, c: number) => `${r}:${c}`
  const total = on.size
  const complete = total === rows * cols

  const toggle = (r: number, c: number) => {
    if (done) return
    const k = key(r, c)
    const next = new Set(on)
    if (next.has(k)) next.delete(k)
    else next.add(k)
    setOn(next)
  }

  const confirm = () => {
    if (!complete) return
    setDone(true)
    onDone()
  }

  return (
    <div className="hands">
      <HandsHead
        prompt={h.prompt}
        hint={h.hint || `把 ${rows} 行 × ${cols} 列的格子一个一个点满：先数每行有几个，再数有几行。`}
      />
      <div className="array-wrap">
        <div className="array-labels-left">
          {h.rowName || '行'}：{rows} 行
        </div>
        <div className="array-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const k = key(r, c)
              return (
                <button
                  key={k}
                  className={`dot-cell ${on.has(k) ? 'on' : ''}`}
                  onClick={() => toggle(r, c)}
                  aria-label={`第${r + 1}行第${c + 1}列`}
                >
                  {on.has(k) ? '●' : ''}
                </button>
              )
            }),
          )}
        </div>
        <div className="array-count">
          已点 {total} 个 / 共 {rows * cols} 个
        </div>
      </div>
      {total > 0 && (
        <div className="eq-line">
          {rows} 行，每行 {cols} 个 → {Array.from({ length: Math.min(rows, 6) })
            .map(() => cols)
            .join(' + ')}
          {rows > 6 ? ' + …' : ''} = {rows} × {cols} = {rows * cols}
        </div>
      )}
      <div className="hands-actions">
        {!complete ? (
          <span className="muted">还差 {rows * cols - total} 个格子没点满</span>
        ) : (
          <button className="btn primary" onClick={confirm} disabled={done}>
            {done ? '完成 ✓' : '数一数：一共几个？'}
          </button>
        )}
        {done && <span className="okmsg">{rows} × {cols} = {rows * cols}，乘法就是“几个几相加”。</span>}
      </div>
    </div>
  )
}

/* ---------- 3. 平均分 ---------- */
function GroupsHands({ h, onDone }: { h: Extract<Hands, { type: 'groups' }>; onDone: () => void }) {
  const [groups, setGroups] = useState<number[]>([])
  const [cur, setCur] = useState(0)
  const [done, setDone] = useState(false)
  const emoji = h.emoji || '🍎'
  const unit = h.unit || '个'
  const left = h.total - groups.reduce((a, b) => a + b, 0)
  const used = groups.reduce((a, b) => a + b, 0)
  const finished = used === h.total
  const perGroup = Math.floor(h.total / h.n)
  const allEqual = finished && groups.length === h.n && h.total % h.n === 0 && groups.every((g) => g === perGroup)

  const add = () => {
    if (done || used >= h.total) return
    const next = [...groups]
    next[cur] = (next[cur] || 0) + 1
    setGroups(next)
    setCur((cur + 1) % h.n)
  }
  const undo = () => {
    if (done) return
    const next = [...groups]
    for (let i = h.n - 1; i >= 0; i--) {
      if ((next[i] || 0) > 0) {
        next[i]--
        setCur(i)
        break
      }
    }
    setGroups(next)
  }
  const check = () => {
    if (!finished) return
    setDone(true)
    if (allEqual) onDone()
  }

  return (
    <div className="hands">
      <HandsHead
        prompt={h.prompt}
        hint={h.hint || `一共 ${h.total} ${unit}，平均分给 ${h.n} 群，每群要一样多。轮流往每群放 1 个，看看每群能分到几个。`}
      />
      <div className="groups-grid" style={{ gridTemplateColumns: `repeat(${Math.min(h.n, 5)}, 1fr)` }}>
        {Array.from({ length: h.n }).map((_, gi) => (
          <div key={gi} className={`group-box ${cur === gi && !done ? 'active' : ''}`}>
            <div className="group-title">第 {gi + 1} 群</div>
            <div className="group-emojis">
              {Array.from({ length: groups[gi] || 0 }).map((__, k) => (
                <span key={k}>{emoji}</span>
              ))}
            </div>
            <div className="group-count">{groups[gi] || 0} {unit}</div>
          </div>
        ))}
      </div>
      <div className="eq-line">还剩 {left} {unit} 没分</div>
      <div className="hands-actions">
        <button className="btn primary" onClick={add} disabled={done || finished}>
          放 1 个到第 {cur + 1} 群
        </button>
        <button className="btn ghost" onClick={undo} disabled={done || used === 0}>
          退 1 个
        </button>
        {finished && (
          <button className="btn primary" onClick={check} disabled={done}>
            分 好 了
          </button>
        )}
        {done && (
          <span className={`okmsg ${allEqual ? '' : 'badmini'}`}>
            {allEqual
              ? `每群 ${perGroup} ${unit}，${h.total} ÷ ${h.n} = ${perGroup}`
              : '每群不一样多，这不是平均分，点“退 1 个”再试。'}
          </span>
        )}
      </div>
    </div>
  )
}

/* ---------- 4. 连线配对 ---------- */
function MatchHands({ h, onDone }: { h: Extract<Hands, { type: 'match' }>; onDone: () => void }) {
  const lefts = useMemo(() => h.pairs.map((p, i) => ({ t: p[0], i })), [h])
  const rights = useMemo(() => shuffle(h.pairs.map((p, i) => ({ t: p[1], i }))), [h])
  const [selL, setSelL] = useState<number | null>(null)
  const [linked, setLinked] = useState<Record<number, number>>({})
  const [wrongFlash, setWrongFlash] = useState<number | null>(null)
  const [done, setDone] = useState(false)

  const clickR = (ri: number) => {
    if (selL === null || done) return
    const l = selL
    if (wrongFlash !== null) return
    if (lefts[l].i === rights[ri].i) {
      const next = { ...linked, [l]: ri }
      setLinked(next)
      setSelL(null)
      if (Object.keys(next).length === h.pairs.length) {
        setDone(true)
        onDone()
      }
    } else {
      setWrongFlash(ri)
      setTimeout(() => setWrongFlash(null), 500)
    }
  }

  return (
    <div className="hands">
      <HandsHead prompt={h.prompt} hint={h.hint || '先点左边一个，再点右边和它对应的一边。'} />
      <div className="match-grid">
        <div className="match-col">
          {lefts.map((l, li) => (
            <button
              key={li}
              className={`match-item ${selL === li ? 'sel' : ''} ${linked[li] !== undefined ? 'linked' : ''}`}
              onClick={() => linked[li] === undefined && setSelL(li)}
              disabled={linked[li] !== undefined}
            >
              {l.t}
              {linked[li] !== undefined && <span className="mcheck"> ✓</span>}
            </button>
          ))}
        </div>
        <div className="match-col">
          {rights.map((r, ri) => {
            const isLinked = Object.values(linked).includes(ri)
            return (
              <button
                key={ri}
                className={`match-item ${wrongFlash === ri ? 'wrongflash' : ''} ${isLinked ? 'linked' : ''}`}
                onClick={() => clickR(ri)}
                disabled={isLinked || done}
              >
                {r.t}
                {isLinked && <span className="mcheck"> ✓</span>}
              </button>
            )
          })}
        </div>
      </div>
      <div className="hands-actions">
        {done ? (
          <span className="okmsg">全部配对成功！</span>
        ) : (
          <span className="muted">已配 {Object.keys(linked).length} / {h.pairs.length} 对</span>
        )}
      </div>
    </div>
  )
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ---------- 5. 排顺序 ---------- */
function OrderHands({ h, onDone }: { h: Extract<Hands, { type: 'order' }>; onDone: () => void }) {
  const target = h.items
  const [picked, setPicked] = useState<number[]>([])
  const [wrong, setWrong] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const pool = useMemo(
    () => shuffle(target.map((t, i) => ({ t, i }))).filter((x) => true),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [h],
  )

  const choose = (i: number) => {
    if (done || picked.includes(i)) return
    // 只允许下一次该选的那个（避免无序点错）
    if (i === picked.length) {
      const next = [...picked, i]
      setPicked(next)
      if (next.length === target.length) {
        setDone(true)
        onDone()
      }
    } else {
      setWrong(i)
      setTimeout(() => setWrong(null), 600)
    }
  }

  return (
    <div className="hands">
      <HandsHead prompt={h.prompt} hint={h.hint || '按正确的顺序，一次点一句/一张。'} />
      <div className="order-built">
        {picked.map((i) => (
          <div key={i} className="order-slot filled">
            {target[i]}
          </div>
        ))}
        {Array.from({ length: target.length - picked.length }).map((_, k) => (
          <div key={k} className="order-slot empty">
            （第 {picked.length + k + 1} 句）
          </div>
        ))}
      </div>
      <div className="order-pool">
        {pool.map((x) => (
          <button
            key={x.i}
            className={`order-card ${picked.includes(x.i) ? 'used' : ''} ${wrong === x.i ? 'wrongflash' : ''}`}
            onClick={() => choose(x.i)}
            disabled={picked.includes(x.i) || done}
          >
            {x.t}
          </button>
        ))}
      </div>
      <div className="hands-actions">
        {done ? <span className="okmsg">顺序排对啦！</span> : <span className="muted">已排 {picked.length} / {target.length}</span>}
        {picked.length > 0 && !done && (
          <button className="btn ghost" onClick={() => setPicked([])}>
            重来
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- 6. 选一选 ---------- */
function PickHands({ h, onDone }: { h: Extract<Hands, { type: 'pick' }>; onDone: () => void }) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  const answered = Object.keys(picked).length
  const correct = h.questions.filter((q, i) => picked[i] === q.answer).length

  const choose = (qi: number, oi: number) => {
    if (picked[qi] !== undefined) return
    const next = { ...picked, [qi]: oi }
    setPicked(next)
    if (Object.keys(next).length === h.questions.length) {
      const ok = h.questions.every((q, i) => next[i] === q.answer)
      if (ok) onDone()
    }
  }

  return (
    <div className="hands">
      <HandsHead prompt={h.prompt} hint={h.hint} />
      {h.questions.map((q, qi) => {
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
                {p === q.answer ? '✅ ' : '❌ '}
                {q.explain}
              </div>
            )}
          </div>
        )
      })}
      <div className="hands-actions">
        <span className="muted">
          已答 {answered}/{h.questions.length}，答对 {correct}
        </span>
        {answered === h.questions.length && correct === h.questions.length && <span className="okmsg">全对！</span>}
        {answered === h.questions.length && correct < h.questions.length && (
          <button className="btn ghost" onClick={() => setPicked({})}>
            再试一次
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- 7. 量一量 ---------- */
function MeasureHands({ h, onDone }: { h: Extract<Hands, { type: 'measure' }>; onDone: () => void }) {
  const max = 15
  const [val, setVal] = useState(0)
  const [done, setDone] = useState(false)
  const start = h.start ?? 0
  const unit = h.unit === 'm' ? '米' : '厘米'
  const ok = val === h.length

  const submit = () => {
    if (!ok) return
    setDone(true)
    onDone()
  }

  return (
    <div className="hands">
      <HandsHead
        prompt={h.prompt}
        hint={h.hint || `看直尺：从 ${start} 刻度量到 ${start + h.length} 刻度，用了多少 ${unit}？`}
      />
      <div className="ruler-wrap">
        <div className="ruler-object" style={{ width: `${h.length * 32}px`, left: `${start * 32}px` }}>
          {h.object || '小棒'}
        </div>
        <div className="ruler">
          {Array.from({ length: max + 1 }).map((_, i) => (
            <div key={i} className="ruler-tick" style={{ left: `${i * 32}px` }}>
              <span className="tick-line" />
              <span className="tick-num">{i}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="slider-row">
        <span>我量得：</span>
        <button type="button" className="btn ghost round" onClick={() => setVal((v) => Math.max(0, v - 1))} disabled={done || val <= 0} aria-label="少一格">−</button>
        <input
          type="range"
          min={0}
          max={max}
          value={val}
          onChange={(e) => setVal(Number(e.target.value))}
          disabled={done}
        />
        <button type="button" className="btn ghost round" onClick={() => setVal((v) => Math.min(max, v + 1))} disabled={done || val >= max} aria-label="多一格">＋</button>
        <strong>
          {val} {unit}
        </strong>
      </div>
      <div className="hands-actions">
        <button className="btn primary" onClick={submit} disabled={done}>
          {done ? '完成 ✓' : '我量好了'}
        </button>
        {done ? (
          <span className="okmsg">
            {h.length} {unit}：从 {start} 到 {start + h.length}，正好 {h.length} 个大格。
          </span>
        ) : val !== 0 && !ok ? (
          <span className="muted">再数一数：两端之间跨了几个大格？</span>
        ) : null}
      </div>
    </div>
  )
}

/* ---------- 8. 算一算 ---------- */
function CalcHands({ h, onDone }: { h: Extract<Hands, { type: 'calc' }>; onDone: () => void }) {
  const [inputs, setInputs] = useState<Record<number, string>>({})
  const [idx, setIdx] = useState(0)
  const [solved, setSolved] = useState<Record<number, boolean>>({})
  const [wrong, setWrong] = useState<Record<number, boolean>>({})
  const i = Math.min(idx, h.questions.length - 1)
  const q = h.questions[i]
  const v = inputs[i] ?? ''
  const allSolved = h.questions.every((_, k) => solved[k])

  const setVal = (next: string) => {
    setInputs((prev) => ({ ...prev, [i]: next }))
    setWrong((prev) => ({ ...prev, [i]: false }))
  }

  const check = () => {
    if (v.trim() === '') return
    const ok = Number(v) === q.answer
    if (!ok) {
      setWrong((prev) => ({ ...prev, [i]: true }))
      return
    }
    const nextSolved = { ...solved, [i]: true }
    setSolved(nextSolved)
    setWrong((prev) => ({ ...prev, [i]: false }))
    if (h.questions.every((_, k) => nextSolved[k])) onDone()
  }

  return (
    <div className="hands">
      <HandsHead prompt={h.prompt} hint={h.hint} />
      <div className="q-progress">
        <span className="q-page">第 {i + 1} / {h.questions.length} 题</span>
        <span className="q-dots">
          {h.questions.map((_, k) => <i key={k} className={solved[k] ? 'done' : k === i ? 'cur' : ''} />)}
        </span>
      </div>
      <div className={`calc-single ${solved[i] ? 'right' : wrong[i] ? 'wrong' : ''}`}>
        <div className="calc-q big">{q.q}</div>
        <div className="calc-answer-box">{v || '?'}</div>
        <NumberPad value={v} onChange={setVal} disabled={!!solved[i]} maxLen={4} />
        {wrong[i] ? <div className="errmsg">✗ 再算算 {q.tip ? `（${q.tip}）` : ''}</div> : null}
        {solved[i] ? <div className="okmsg">✓ 对啦</div> : null}
      </div>
      <div className="hands-actions">
        {!solved[i] ? (
          <button className="btn primary" onClick={check} disabled={v.trim() === ''}>
            {v.trim() === '' ? '先用数字键盘算一算' : '检查答案'}
          </button>
        ) : i < h.questions.length - 1 ? (
          <button className="btn primary" onClick={() => setIdx(i + 1)}>下一题 →</button>
        ) : allSolved ? (
          <span className="okmsg">全部算对！</span>
        ) : (
          <span className="muted">看看前面的题还有没有没做对的。</span>
        )}
      </div>
    </div>
  )
}
