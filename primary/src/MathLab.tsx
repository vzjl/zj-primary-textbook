import { useMemo, useState } from 'react'
import { NumberPad } from './TapAnswer'
import { getMathLab, saveMathLab, type LabLevel, type LabMeasures, type MathLabState } from './progress'
import { LAB_LEVEL_NAME, isIndependentCorrect, isReviewIndependentPass, labSummary, markLabUnit } from './mathlabModel'

/**
 * 数学实验室：二上 8 个单元各 1 个「动手操作 → 算式同步」演示。
 * 交互形态参考 xiaoxue-math-viz（直接操作 + 算式联动）与 QiMath（SVG 尺/钟/角），
 * 内容按 2024 新版人教版二上目录自编，不复制第三方代码或题目。
 */

const UNITS: { no: number; title: string }[] = [
  { no: 1, title: '分类与整理' },
  { no: 2, title: '1～6 的表内乘法' },
  { no: 3, title: '1～6 的表内除法' },
  { no: 4, title: '校园小导游（方向）' },
  { no: 5, title: '厘米和米' },
  { no: 6, title: '身体上的尺子' },
  { no: 7, title: '7～9 的表内乘、除法' },
  { no: 8, title: '复习与关联' },
]

type MarkFn = (level: LabLevel) => void

/**
 * 算式同步：先动手操作，再自己算出结果填进去。
 * 未检查前只显示带 □ 的算式骨架；第一次填错给思路提示，第二次填错才一起核对。
 */
function Eq({ hiddenLines, shownLines, answer, note, hint, onReveal, onCorrect }: {
  hiddenLines: string[]
  shownLines: string[]
  answer?: number
  note?: string
  hint?: string
  onReveal?: () => void
  /** 只有第一次尝试就答对才触发；提示后答对只算练习完成 */
  onCorrect?: () => void
}) {
  const [val, setVal] = useState('')
  const [attempts, setAttempts] = useState(0)
  const [state, setState] = useState<'idle' | 'wrong' | 'solved' | 'revealed'>('idle')
  const done = state === 'solved' || state === 'revealed'
  const submit = () => {
    if (done || answer === undefined) return
    const text = val.trim()
    if (!text) return
    if (Number(text) === answer) {
      setState('solved')
      onReveal?.()
      if (isIndependentCorrect(attempts, true)) onCorrect?.()
      return
    }
    const next = attempts + 1
    setAttempts(next)
    if (next >= 2) {
      setState('revealed')
      onReveal?.()
    } else {
      setState('wrong')
    }
  }
  return (
    <div className={`ml-eq ${done ? 'solved' : ''}`} aria-live="polite">
      <div className="ml-eq-title">🧮 算式同步</div>
      {(done ? shownLines : hiddenLines).map((l, i) => <div key={i} className="ml-eq-line">{l}</div>)}
      {!done && answer !== undefined ? (
        <div className="ml-eq-check">
          <div className="calc-answer-box" aria-label="算式的结果">{val || '?'}</div>
          <NumberPad value={val} onChange={setVal} maxLen={4} />
          <button className="btn primary" onClick={submit} disabled={!val.trim()}>检查算式</button>
        </div>
      ) : null}
      {state === 'wrong' ? <div className="ml-eq-hint">💡 {hint || '再动手数一数、摆一摆，然后重新算一次。'}</div> : null}
      {state === 'revealed' ? <div className="ml-eq-hint">📖 一起核对上面的算式，看看每一步是怎么来的。</div> : null}
      {(done || answer === undefined) && note ? <div className="ml-eq-note">{note}</div> : null}
    </div>
  )
}

function DemoFrame({ title, prompt, children, level }: { title: string; prompt: string; children: React.ReactNode; level: LabLevel | null }) {
  return (
    <div className="ml-demo">
      <div className="ml-head">
        <div>
          <div className="ml-title">{title}</div>
          <div className="ml-prompt">{prompt}</div>
        </div>
        {level ? <span className={`ml-done ${level === 'practiced' ? 'practiced' : ''}`}>{level === 'checked' ? '✓ ' : ''}{LAB_LEVEL_NAME[level]}</span> : null}
      </div>
      {children}
    </div>
  )
}

/* ---------- 1. 分类与整理 ---------- */
const SORT_CARDS = [
  { id: 1, label: '🍎', color: '红', shape: '圆' },
  { id: 2, label: '🍅', color: '红', shape: '圆' },
  { id: 3, label: '🔴', color: '红', shape: '圆' },
  { id: 4, label: '🟥', color: '红', shape: '方' },
  { id: 5, label: '🫐', color: '蓝', shape: '圆' },
  { id: 6, label: '🔵', color: '蓝', shape: '圆' },
  { id: 7, label: '🟦', color: '蓝', shape: '方' },
  { id: 8, label: '💙', color: '蓝', shape: '圆' },
]

function SortDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [mode, setMode] = useState<'color' | 'shape'>('color')
  const [placed, setPlaced] = useState<Record<number, string>>({})
  const [sel, setSel] = useState<number | null>(null)
  const bins = mode === 'color' ? ['红', '蓝'] : ['圆', '方']
  const binOf = (c: (typeof SORT_CARDS)[number]) => (mode === 'color' ? c.color : c.shape)
  const counts = bins.map((b) => SORT_CARDS.filter((c) => placed[c.id] === b).length)
  const allPlaced = Object.keys(placed).length === SORT_CARDS.length
  const right = allPlaced && SORT_CARDS.every((c) => placed[c.id] === binOf(c))
  const place = (b: string) => {
    if (sel === null) return
    const next = { ...placed, [sel]: b }
    setPlaced(next)
    setSel(null)
    const all = Object.keys(next).length === SORT_CARDS.length
    if (all && SORT_CARDS.every((c) => next[c.id] === binOf(c))) onDone('practiced')
  }
  const remove = (id: number) => {
    const next = { ...placed }
    delete next[id]
    setPlaced(next)
  }
  return (
    <DemoFrame title="按标准分一分" prompt="先点一张卡片，再点它该去的筐；放错了点筐里的卡片就能放回。换一个分类标准，结果会怎样？" level={level}>
      <div className="ml-actions">
        <button className={`btn ${mode === 'color' ? 'primary' : 'ghost'}`} onClick={() => { setMode('color'); setPlaced({}); setSel(null) }}>按颜色分</button>
        <button className={`btn ${mode === 'shape' ? 'primary' : 'ghost'}`} onClick={() => { setMode('shape'); setPlaced({}); setSel(null) }}>按形状分</button>
      </div>
      <div className="ml-pool">
        {SORT_CARDS.filter((c) => placed[c.id] === undefined).map((c) => (
          <button key={c.id} className={`ml-card ${sel === c.id ? 'sel' : ''}`} onClick={() => setSel(c.id)} aria-label={`${c.color}色 ${c.shape}形`}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="ml-bins">
        {bins.map((b, i) => (
          <div key={b} className={`ml-bin ${sel !== null ? 'ready' : ''}`}>
            <button className="ml-bin-drop" onClick={() => place(b)}>
              <strong>{b}</strong>
              <span className="ml-bin-count">{counts[i]} 个</span>
            </button>
            <span className="ml-bin-items">
              {SORT_CARDS.filter((c) => placed[c.id] === b).map((c) => (
                <button key={c.id} className="chip-item" aria-label={`把 ${c.label} 放回待分类`} onClick={() => remove(c.id)}>
                  {c.label} ×
                </button>
              ))}
            </span>
          </div>
        ))}
      </div>
      <Eq
        key={`${mode}-${placed ? Object.keys(placed).length : 0}`}
        hiddenLines={[`${bins[0]} ${counts[0]} 个 + ${bins[1]} ${counts[1]} 个 = □ 个`]}
        shownLines={[`${bins[0]} ${counts[0]} 个 + ${bins[1]} ${counts[1]} 个 = ${counts[0] + counts[1]} 个`]}
        answer={allPlaced ? counts[0] + counts[1] : undefined}
        hint="把两个筐里的个数加起来，数一数一共有几个。"
        onCorrect={() => { if (right) onDone('checked') }}
        note={right ? '分类标准不同，每类的数量不同，但总数都是 8 个。' : '每张卡片放进一个筐，再读一读算式。'}
      />
    </DemoFrame>
  )
}

/* ---------- 2. 表内乘法：阵列 ---------- */
function ArrayDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [rows, setRows] = useState(3)
  const [cols, setCols] = useState(4)
  const [filled, setFilled] = useState<Set<string>>(new Set())
  const total = rows * cols
  const all = filled.size === total
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
  const change = (dr: number, dc: number) => {
    setRows((r) => clamp(r + dr, 1, 6))
    setCols((c) => clamp(c + dc, 1, 6))
    setFilled(new Set())
  }
  return (
    <DemoFrame title="点一点，摆出阵列" prompt="每行摆几个、摆几行？点小圆点涂色，摆满后算出总数。" level={level}>
      <div className="ml-actions">
        <span>行数</span>
        <button className="btn ghost" onClick={() => change(-1, 0)} aria-label="少一行">−</button>
        <strong>{rows}</strong>
        <button className="btn ghost" onClick={() => change(1, 0)} aria-label="多一行">+</button>
        <span>每行个数</span>
        <button className="btn ghost" onClick={() => change(0, -1)} aria-label="每行少一个">−</button>
        <strong>{cols}</strong>
        <button className="btn ghost" onClick={() => change(0, 1)} aria-label="每行多一个">+</button>
      </div>
      <div className="ml-array" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: total }, (_, i) => {
          const key = String(i)
          const on = filled.has(key)
          return (
            <button
              key={key}
              className={`ml-dot ${on ? 'on' : ''}`}
              aria-label={`第 ${Math.floor(i / cols) + 1} 行第 ${(i % cols) + 1} 个`}
              onClick={() => {
                const next = new Set(filled)
                if (next.has(key)) next.delete(key)
                else next.add(key)
                setFilled(next)
                if (next.size === total) onDone('practiced')
              }}
            />
          )
        })}
      </div>
      <Eq
        key={`${rows}-${cols}`}
        hiddenLines={[`${cols} × ${rows} = □`, `${Array.from({ length: rows }, () => cols).join(' + ')} = □`]}
        shownLines={[`${cols} × ${rows} = ${total}`, `${Array.from({ length: rows }, () => cols).join(' + ')} = ${total}`]}
        answer={all ? total : undefined}
        hint="每行有几个、一共有几行？也可以先数一数涂色的圆点。"
        onCorrect={() => onDone('checked')}
        note={`已涂 ${filled.size} 个。${rows} 个 ${cols} 相加，用乘法算式 ${cols} × ${rows} 更简便。`}
      />
    </DemoFrame>
  )
}

/* ---------- 3. 表内除法：平均分 ---------- */
function DivideDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const total = 12
  const [per, setPer] = useState<number | null>(null)
  const groups = per ? total / per : 0
  const choose = (p: number) => {
    setPer(p)
    onDone('practiced')
  }
  return (
    <DemoFrame title="平均分一分" prompt="12 个苹果，每份分得同样多。选「每份几个」，再独立算出能分成几份。" level={level}>
      <div className="ml-actions">
        {[2, 3, 4, 6].map((p) => (
          <button key={p} className={`btn ${per === p ? 'primary' : 'ghost'}`} onClick={() => choose(p)}>每份 {p} 个</button>
        ))}
      </div>
      {per ? (
        <div className="ml-groups">
          {Array.from({ length: groups }, (_, g) => (
            <div key={g} className="ml-group">
              {Array.from({ length: per }, (_, i) => <span key={i} className="ml-apple">🍎</span>)}
            </div>
          ))}
        </div>
      ) : <p className="muted">先选一种分法。</p>}
      <Eq
        key={per ? `${per}` : 'none'}
        hiddenLines={per ? [`${total} ÷ ${per} = □（份）`, `${per} × □ = ${total}`] : [`${total} 个苹果，每份同样多`]}
        shownLines={per ? [`${total} ÷ ${per} = ${groups}（份）`, `${per} × ${groups} = ${total}`] : [`${total} 个苹果，每份同样多`]}
        answer={per ? groups : undefined}
        hint="每份 2 个，12 里面有几个 2？用乘法口诀想一想。"
        onCorrect={() => onDone('checked')}
        note={per ? '每份同样多，这样的分法叫平均分。' : '先选一种分法。'}
      />
    </DemoFrame>
  )
}

/* ---------- 4. 校园小导游：方向 ---------- */
const MAP_SIZE = 5
const TARGET = { x: 2, y: 1 }
const DIRS: { id: string; label: string; dx: number; dy: number }[] = [
  { id: 'e', label: '东 →', dx: 1, dy: 0 },
  { id: 'w', label: '← 西', dx: -1, dy: 0 },
  { id: 'n', label: '北 ↑', dx: 0, dy: 1 },
  { id: 's', label: '南 ↓', dx: 0, dy: -1 },
]

function DirectionDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [steps, setSteps] = useState<string[]>([])
  const [east, setEast] = useState(0)
  const [north, setNorth] = useState(0)
  const move = (d: (typeof DIRS)[number]) => {
    const nx = Math.min(MAP_SIZE - 1, Math.max(0, pos.x + d.dx))
    const ny = Math.min(MAP_SIZE - 1, Math.max(0, pos.y + d.dy))
    if (nx === pos.x && ny === pos.y) return
    setPos({ x: nx, y: ny })
    setSteps([...steps, d.label])
    if (d.dx === 1) setEast((v) => v + 1)
    if (d.dx === -1) setEast((v) => v - 1)
    if (d.dy === 1) setNorth((v) => v + 1)
    if (d.dy === -1) setNorth((v) => v - 1)
    if (nx === TARGET.x && ny === TARGET.y) onDone('practiced')
  }
  const reached = pos.x === TARGET.x && pos.y === TARGET.y
  return (
    <DemoFrame title="带小客人去图书馆" prompt="图书馆在大门向东 2 格、向北 1 格的位置。按方向键走到图书馆，再算出走的格数。" level={level}>
      <div className="ml-actions">
        {DIRS.map((d) => <button key={d.id} className="btn ghost" onClick={() => move(d)}>{d.label}</button>)}
        <button className="btn ghost" onClick={() => { setPos({ x: 0, y: 0 }); setSteps([]); setEast(0); setNorth(0) }}>回到大门</button>
      </div>
      <div className="ml-map" role="img" aria-label="校园地图">
        {Array.from({ length: MAP_SIZE }, (_, row) => {
          const y = MAP_SIZE - 1 - row
          return Array.from({ length: MAP_SIZE }, (_, x) => {
            const here = pos.x === x && pos.y === y
            const target = x === TARGET.x && y === TARGET.y
            const gate = x === 0 && y === 0
            return (
              <div key={`${x}-${y}`} className={`ml-map-cell ${here ? 'here' : ''}`}>
                {here ? '🧒' : target ? '📚' : gate ? '🚪' : ''}
              </div>
            )
          })
        })}
      </div>
      <Eq
        key={reached ? 'reached' : 'walking'}
        hiddenLines={[`向东 ${Math.max(0, east)} 格 + 向北 ${Math.max(0, north)} 格 = □ 格`]}
        shownLines={[`向东 ${Math.max(0, east)} 格 + 向北 ${Math.max(0, north)} 格 = ${Math.max(0, east) + Math.max(0, north)} 格`]}
        answer={reached ? Math.max(0, east) + Math.max(0, north) : undefined}
        hint="数一数从大门到图书馆，向东走了几格、向北走了几格，再加起来。"
        onCorrect={() => onDone('checked')}
        note={reached ? '到图书馆啦！从大门向东走 2 格，再向北走 1 格。' : `路线：${steps.length ? steps.join(' → ') : '从大门出发'}`}
      />
    </DemoFrame>
  )
}

/* ---------- 5. 厘米和米：尺子（非 0 起点） ---------- */
function RulerDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [start, setStart] = useState(3)
  const [end, setEnd] = useState(8)
  const len = end - start
  const touch = () => onDone('practiced')
  const setS = (v: number) => { setStart(Math.min(14, Math.max(0, v))); touch() }
  const setE = (v: number) => { setEnd(Math.min(15, Math.max(start + 1, v))); touch() }
  return (
    <DemoFrame title="断尺量物体" prompt="小棒不是从 0 刻度开始的。移动起点和终点，再自己算出小棒长几厘米。" level={level}>
      <div className="ml-actions">
        <span>起点</span>
        <button className="btn ghost" onClick={() => setS(start - 1)} aria-label="起点左移">−</button>
        <strong>{start} cm</strong>
        <button className="btn ghost" onClick={() => setS(start + 1)} aria-label="起点右移">+</button>
        <span>终点</span>
        <button className="btn ghost" onClick={() => setE(end - 1)} aria-label="终点左移">−</button>
        <strong>{end} cm</strong>
        <button className="btn ghost" onClick={() => setE(end + 1)} aria-label="终点右移">+</button>
      </div>
      <div className="ml-ruler" role="img" aria-label={`小棒从 ${start} 厘米到 ${end} 厘米`}>
        <div className="ml-ruler-bar">
          <div className="ml-ruler-obj" style={{ left: `${(start / 15) * 100}%`, width: `${(len / 15) * 100}%` }} />
        </div>
        {Array.from({ length: 16 }, (_, i) => (
          <div key={i} className="ml-tick" style={{ left: `${(i / 15) * 100}%` }}>
            <span className="ml-tick-line" />
            <span className="ml-tick-num">{i}</span>
          </div>
        ))}
      </div>
      <Eq
        key={`${start}-${end}`}
        hiddenLines={[`${end} − ${start} = □（厘米）`]}
        shownLines={[`${end} − ${start} = ${len}（厘米）`]}
        answer={len}
        hint="用终点刻度减去起点刻度，数一数中间有几厘米。"
        onCorrect={() => onDone('checked')}
        note="从刻度几开始量，就用终点刻度减去起点刻度。"
      />
    </DemoFrame>
  )
}

/* ---------- 6. 身体上的尺子 ---------- */
const BODY_UNITS: { id: keyof LabMeasures; label: string; hint: string }[] = [
  { id: 'zha', label: '一拃', hint: '张开手掌，从大拇指尖到中指尖' },
  { id: 'bu', label: '一步', hint: '正常走一步，从后脚尖到前脚尖' },
  { id: 'jiao', label: '一脚', hint: '脚后跟到脚尖' },
]

function BodyRulerDemo({ level, onDone, measures, onMeasure }: {
  level: LabLevel | null
  onDone: MarkFn
  measures: LabMeasures
  onMeasure: (key: keyof LabMeasures, value: number) => void
}) {
  const [unitId, setUnitId] = useState<keyof LabMeasures>('zha')
  const [n, setN] = useState(1)
  const unit = BODY_UNITS.find((u) => u.id === unitId)!
  const cm = measures[unitId]
  const total = cm * n
  const pick = (id: keyof LabMeasures) => setUnitId(id)
  const changeN = (v: number) => { setN(Math.min(9, Math.max(1, v))); onDone('practiced') }
  const changeMeasure = (v: string) => {
    if (v.trim() === '') return
    const num = Number(v)
    if (Number.isFinite(num) && num >= 1 && num <= 300) onMeasure(unitId, num)
  }
  return (
    <DemoFrame title="用身体尺估一估" prompt="先用自己的尺量一量一拃、一步、一脚有多长，填进下面的数；再选一种量几次，算出总长。" level={level}>
      <div className="ml-actions">
        {BODY_UNITS.map((u) => (
          <button key={u.id} className={`btn ${unitId === u.id ? 'primary' : 'ghost'}`} onClick={() => pick(u.id)}>{u.label}</button>
        ))}
      </div>
      <div className="ml-actions">
        <label>
          我量的一{unit.label.slice(1)}是
          <input
            className="ml-measure-input"
            type="number"
            inputMode="decimal"
            min={1}
            max={300}
            step={0.5}
            value={cm}
            aria-label={`我量的一${unit.label.slice(1)}长度（厘米）`}
            onChange={(e) => changeMeasure(e.target.value)}
          />{' '}
          厘米
        </label>
        <span className="muted">（{unit.hint}，用尺子量自己的）</span>
      </div>
      <p className="muted">我的{unit.label}约 {cm} 厘米，不是所有小朋友都一样哦。</p>
      <div className="ml-actions">
        <span>量了</span>
        <button className="btn ghost" onClick={() => changeN(n - 1)} aria-label="少一次">−</button>
        <strong>{n} 次</strong>
        <button className="btn ghost" onClick={() => changeN(n + 1)} aria-label="多一次">+</button>
      </div>
      <Eq
        key={`${unitId}-${cm}-${n}`}
        hiddenLines={[`${cm} × ${n} = □（厘米）`, `□ 厘米 和 100 厘米（1 米）比一比`]}
        shownLines={[`${cm} × ${n} = ${total}（厘米）`, `${total} 厘米 ${total < 100 ? '<' : total === 100 ? '=' : '>'} 100 厘米（1 米）`]}
        answer={total}
        hint="用身体尺的长度乘量了几次；100 厘米就是 1 米。"
        onCorrect={() => onDone('checked')}
        note="每个人的身体尺不一样，身体尺是估测工具，实际长度要用标准尺子量一量。"
      />
    </DemoFrame>
  )
}

/* ---------- 7. 7～9 表内乘除法 ---------- */
function MulTableDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [cell, setCell] = useState({ r: 7, c: 8 })
  const [clicks, setClicks] = useState(0)
  const [revealedCells, setRevealedCells] = useState<Set<string>>(new Set())
  const [correctCells, setCorrectCells] = useState<Set<string>>(new Set())
  const product = cell.r * cell.c
  const pick = (r: number, c: number) => {
    setCell({ r, c })
    const next = clicks + 1
    setClicks(next)
    if (next >= 3) onDone('practiced')
  }
  return (
    <DemoFrame title="乘法口诀表点一点" prompt="点表格里的任意一格，独立算出乘法算式和对应的两道除法算式。算对 3 格才算检测通过。" level={level}>
      <div className="ml-table-wrap">
        <table className="ml-table">
          <thead>
            <tr>
              <th>×</th>
              {Array.from({ length: 9 }, (_, i) => <th key={i}>{i + 1}</th>)}
            </tr>
          </thead>
          <tbody>
            {[7, 8, 9].map((r) => (
              <tr key={r}>
                <th>{r}</th>
                {Array.from({ length: 9 }, (_, i) => {
                  const c = i + 1
                  const on = cell.r === r && cell.c === c
                  const revealed = revealedCells.has(`${r}-${c}`)
                  return (
                    <td key={c}>
                      <button className={`ml-tcell ${on ? 'on' : ''}`} onClick={() => pick(r, c)} aria-label={`${r} 乘 ${c}`}>
                        {revealed ? r * c : '?'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Eq
        key={`${cell.r}-${cell.c}`}
        hiddenLines={[`${cell.r} × ${cell.c} = □`, `□ ÷ ${cell.r} = □`, `□ ÷ ${cell.c} = □`]}
        shownLines={[`${cell.r} × ${cell.c} = ${product}`, `${product} ÷ ${cell.r} = ${cell.c}`, `${product} ÷ ${cell.c} = ${cell.r}`]}
        answer={product}
        hint={`想一想 ${cell.r} 和 ${cell.c} 的乘法口诀，先求出积。`}
        onReveal={() => {
          const key = `${cell.r}-${cell.c}`
          setRevealedCells((prev) => (prev.has(key) ? prev : new Set(prev).add(key)))
        }}
        onCorrect={() => {
          const key = `${cell.r}-${cell.c}`
          const next = new Set(correctCells)
          next.add(key)
          setCorrectCells(next)
          if (next.size >= 3) onDone('checked')
        }}
        note={`口诀：${cell.r}${cell.c}${product < 10 ? '得' : ''}${product}。${correctCells.size < 3 ? `已独立算对 ${correctCells.size} 格，再算对 ${3 - correctCells.size} 格。` : '3 格独立算对，检测通过！'}`}
      />
    </DemoFrame>
  )
}

/* ---------- 8. 复习与关联：选运算 ---------- */
const REVIEW_QS = [
  { q: '每盒 8 支铅笔，5 盒一共多少支？', options: ['8 × 5', '8 + 5', '8 ÷ 5'], ans: 0, eq: '8 × 5 = 40（支）', result: 40, why: '求 5 个 8 是多少，用乘法。' },
  { q: '有 24 个苹果，每袋 4 个，可以装几袋？', options: ['24 × 4', '24 ÷ 4', '24 − 4'], ans: 1, eq: '24 ÷ 4 = 6（袋）', result: 6, why: '把 24 按每份 4 个平均分，用除法。' },
  { q: '小明有 18 张卡片，小红比小明多 6 张，小红有多少张？', options: ['18 + 6', '18 − 6', '18 × 6'], ans: 0, eq: '18 + 6 = 24（张）', result: 24, why: '小红比小明多 6 张，在小明的基础上再加 6。' },
  { q: '63 个桃子平均分给 7 只猴子，每只分几个？', options: ['63 ÷ 7', '63 × 7', '63 − 7'], ans: 0, eq: '63 ÷ 7 = 9（个）', result: 9, why: '平均分，求每份多少，用除法。' },
]

function ReviewDemo({ level, onDone }: { level: LabLevel | null; onDone: MarkFn }) {
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [firstPicks, setFirstPicks] = useState<Record<number, number>>({})
  const q = REVIEW_QS[idx]
  const answers = REVIEW_QS.map((x) => x.ans)
  const answeredCount = Object.keys(firstPicks).length
  const firstCorrectCount = REVIEW_QS.filter((x, i) => firstPicks[i] === x.ans).length
  const choose = (i: number) => {
    if (picked !== null || firstPicks[idx] !== undefined) return
    setPicked(i)
    const next = { ...firstPicks, [idx]: i }
    setFirstPicks(next)
    if (Object.keys(next).length >= REVIEW_QS.length) onDone('practiced')
    if (isReviewIndependentPass(next, answers, REVIEW_QS.length)) onDone('checked')
  }
  const next = () => {
    const nextIdx = (idx + 1) % REVIEW_QS.length
    setIdx(nextIdx)
    setPicked(firstPicks[nextIdx] ?? null)
  }
  return (
    <DemoFrame title="该用哪种运算？" prompt="先想数量关系，再选算式；选错会告诉你怎么想。4 道都独立选对才算检测通过。" level={level}>
      <div className="ml-qcard">
        <div className="ml-q">{idx + 1}. {q.q}</div>
        <div className="ml-options">
          {q.options.map((o, i) => {
            const state = picked === null ? '' : i === q.ans ? 'right' : i === picked ? 'wrong' : ''
            return (
              <button key={i} className={`ml-option ${state}`} onClick={() => choose(i)}>{o}</button>
            )
          })}
        </div>
        {picked !== null ? (
          <div className={`ml-feedback ${picked === q.ans ? 'ok' : 'no'}`}>
            {picked === q.ans ? '✅ 选对了！' : '❌ 再想想：先找「几个几」还是「平均分」。'}
            <div>{q.eq}</div>
            <div className="muted">{q.why}</div>
          </div>
        ) : null}
      </div>
      <div className="ml-actions">
        <button className="btn primary" onClick={next} disabled={picked === null}>下一题 →</button>
        <span className="muted">首答 {answeredCount} 题 · 首答独立选对 {firstCorrectCount} / {REVIEW_QS.length} 题</span>
      </div>
      <Eq
        key={idx}
        hiddenLines={[q.eq.replace(String(q.result), '□')]}
        shownLines={[q.eq]}
        answer={q.result}
        hint="先想清楚：是求几个几，还是把总数平均分？也可以先画一画。"
        note={q.why}
      />
    </DemoFrame>
  )
}

export function MathLabView({ initialUnit, onBack, onChange }: {
  initialUnit?: number
  onBack: () => void
  onChange?: () => void
}) {
  const [unit, setUnit] = useState(initialUnit && initialUnit >= 1 && initialUnit <= 8 ? initialUnit : 1)
  const [lab, setLab] = useState<MathLabState>(getMathLab)
  const unitKey = String(unit)
  const level = lab.units[unitKey] ?? null
  const summary = labSummary(lab)
  const mark = (nextLevel: LabLevel) => {
    const next = markLabUnit(lab, unitKey, nextLevel)
    if (!next) return
    setLab(next)
    saveMathLab(next)
    onChange?.()
  }
  const setMeasure = (key: keyof LabMeasures, value: number) => {
    const next: MathLabState = { ...lab, measures: { ...lab.measures, [key]: value } }
    setLab(next)
    saveMathLab(next)
    onChange?.()
  }
  const title = useMemo(() => UNITS.find((u) => u.no === unit)?.title || '', [unit])
  return (
    <div className="page mathlab-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">🧪 数学实验室</span>
        <span style={{ flex: 1 }} />
        <span className="muted">已体验 {summary.practiced} / 8 · 已检测 {summary.completed} / 8{summary.migrated ? `（含已迁移 ${summary.migrated}）` : ''}</span>
      </div>
      <div className="subject-head math">
        <div>
          <h2>🧪 数学实验室 · 动手做，算式跟着变</h2>
          <p>二上 8 个单元，每个单元一个操作演示：边动手，边看算式怎么表示。</p>
        </div>
      </div>
      <div className="ml-tabs" role="tablist" aria-label="单元选择">
        {UNITS.map((u) => (
          <button
            key={u.no}
            role="tab"
            aria-selected={unit === u.no}
            className={`ml-tab ${unit === u.no ? 'active' : ''} ${lab.units[String(u.no)] === 'checked' || lab.units[String(u.no)] === 'migrated' ? 'ok' : lab.units[String(u.no)] === 'practiced' ? 'practiced' : ''}`}
            onClick={() => setUnit(u.no)}
          >
            <span className="ml-tab-no">{u.no}</span>
            <span className="ml-tab-title">{u.title}</span>
            {lab.units[String(u.no)] === 'checked' || lab.units[String(u.no)] === 'migrated' ? <span className="mini-check">✓</span>
              : lab.units[String(u.no)] === 'practiced' ? <span className="ml-tab-state">体验</span> : null}
          </button>
        ))}
      </div>
      <h3 className="ml-unit-title">第 {unit} 单元 · {title}</h3>
      {unit === 1 && <SortDemo level={level} onDone={mark} />}
      {unit === 2 && <ArrayDemo level={level} onDone={mark} />}
      {unit === 3 && <DivideDemo level={level} onDone={mark} />}
      {unit === 4 && <DirectionDemo level={level} onDone={mark} />}
      {unit === 5 && <RulerDemo level={level} onDone={mark} />}
      {unit === 6 && <BodyRulerDemo level={level} onDone={mark} measures={lab.measures} onMeasure={setMeasure} />}
      {unit === 7 && <MulTableDemo level={level} onDone={mark} />}
      {unit === 8 && <ReviewDemo level={level} onDone={mark} />}
    </div>
  )
}
