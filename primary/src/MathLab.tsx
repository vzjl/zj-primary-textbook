import { useMemo, useState } from 'react'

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

const LAB_KEY = 'zj-primary-mathlab-v1'

function loadDone(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LAB_KEY) || '[]')
    if (Array.isArray(raw)) return raw.filter((n) => typeof n === 'number' && n >= 1 && n <= 8)
  } catch { /* ignore */ }
  return []
}

/**
 * 算式同步：先动手操作，再自己算出结果填进去。
 * 未检查前只显示带 □ 的算式骨架；第一次填错给思路提示，第二次填错才一起核对。
 */
function Eq({ hiddenLines, shownLines, answer, note, hint, onReveal }: {
  hiddenLines: string[]
  shownLines: string[]
  answer?: number
  note?: string
  hint?: string
  onReveal?: () => void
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
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
            inputMode="numeric"
            aria-label="算式的结果"
            placeholder="先动手，再填结果"
          />
          <button className="btn primary" onClick={submit} disabled={!val.trim()}>检查算式</button>
        </div>
      ) : null}
      {state === 'wrong' ? <div className="ml-eq-hint">💡 {hint || '再动手数一数、摆一摆，然后重新算一次。'}</div> : null}
      {state === 'revealed' ? <div className="ml-eq-hint">📖 一起核对上面的算式，看看每一步是怎么来的。</div> : null}
      {(done || answer === undefined) && note ? <div className="ml-eq-note">{note}</div> : null}
    </div>
  )
}

function DemoFrame({ title, prompt, children, done }: { title: string; prompt: string; children: React.ReactNode; done: boolean }) {
  return (
    <div className="ml-demo">
      <div className="ml-head">
        <div>
          <div className="ml-title">{title}</div>
          <div className="ml-prompt">{prompt}</div>
        </div>
        {done ? <span className="ml-done">✓ 已通关</span> : null}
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

function SortDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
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
    setPlaced({ ...placed, [sel]: b })
    setSel(null)
  }
  if (right && !done) onDone()
  return (
    <DemoFrame title="按标准分一分" prompt="先点一张卡片，再点它该去的筐。换一个分类标准，结果会怎样？" done={done}>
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
          <button key={b} className={`ml-bin ${sel !== null ? 'ready' : ''}`} onClick={() => place(b)}>
            <strong>{b}</strong>
            <span className="ml-bin-items">{SORT_CARDS.filter((c) => placed[c.id] === b).map((c) => c.label).join(' ')}</span>
            <span className="ml-bin-count">{counts[i]} 个</span>
          </button>
        ))}
      </div>
      <Eq
        key={`${mode}-${counts[0] + counts[1]}`}
        hiddenLines={[`${bins[0]} ${counts[0]} 个 + ${bins[1]} ${counts[1]} 个 = □ 个`]}
        shownLines={[`${bins[0]} ${counts[0]} 个 + ${bins[1]} ${counts[1]} 个 = ${counts[0] + counts[1]} 个`]}
        answer={counts[0] + counts[1]}
        hint="把两个筐里的个数加起来，数一数一共有几个。"
        note={right ? '分类标准不同，每类的数量不同，但总数都是 8 个。' : '每张卡片放进一个筐，再读一读算式。'}
      />
    </DemoFrame>
  )
}

/* ---------- 2. 表内乘法：阵列 ---------- */
function ArrayDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [rows, setRows] = useState(3)
  const [cols, setCols] = useState(4)
  const [filled, setFilled] = useState<Set<string>>(new Set())
  const total = rows * cols
  const all = filled.size === total
  if (all && !done) onDone()
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
  const change = (dr: number, dc: number) => {
    setRows((r) => clamp(r + dr, 1, 6))
    setCols((c) => clamp(c + dc, 1, 6))
    setFilled(new Set())
  }
  return (
    <DemoFrame title="点一点，摆出阵列" prompt="每行摆几个、摆几行？点小圆点涂色，看看一共几个。" done={done}>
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
              }}
            />
          )
        })}
      </div>
      <Eq
        key={`${rows}-${cols}`}
        hiddenLines={[`${cols} × ${rows} = □`, `${Array.from({ length: rows }, () => cols).join(' + ')} = □`]}
        shownLines={[`${cols} × ${rows} = ${total}`, `${Array.from({ length: rows }, () => cols).join(' + ')} = ${total}`]}
        answer={total}
        hint="每行有几个、一共有几行？也可以先数一数涂色的圆点。"
        note={`已涂 ${filled.size} 个。${rows} 个 ${cols} 相加，用乘法算式 ${cols} × ${rows} 更简便。`}
      />
    </DemoFrame>
  )
}

/* ---------- 3. 表内除法：平均分 ---------- */
function DivideDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const total = 12
  const [per, setPer] = useState<number | null>(null)
  const groups = per ? total / per : 0
  const choose = (p: number) => {
    setPer(p)
    if (!done) onDone()
  }
  return (
    <DemoFrame title="平均分一分" prompt="12 个苹果，每份分得同样多。选「每份几个」，看看能分成几份。" done={done}>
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

function DirectionDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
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
    if (nx === TARGET.x && ny === TARGET.y) onDone()
  }
  const reached = pos.x === TARGET.x && pos.y === TARGET.y
  return (
    <DemoFrame title="带小客人去图书馆" prompt="图书馆在大门向东 2 格、向北 1 格的位置。按方向键走一走。" done={done}>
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
        note={reached ? '到图书馆啦！从大门向东走 2 格，再向北走 1 格。' : `路线：${steps.length ? steps.join(' → ') : '从大门出发'}`}
      />
    </DemoFrame>
  )
}

/* ---------- 5. 厘米和米：尺子（非 0 起点） ---------- */
function RulerDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [start, setStart] = useState(3)
  const [end, setEnd] = useState(8)
  const len = end - start
  const touch = () => { if (!done) onDone() }
  const setS = (v: number) => { setStart(Math.min(14, Math.max(0, v))); touch() }
  const setE = (v: number) => { setEnd(Math.min(15, Math.max(start + 1, v))); touch() }
  return (
    <DemoFrame title="断尺量物体" prompt="小棒不是从 0 刻度开始的。移动起点和终点，看长度怎么算。" done={done}>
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
        note="从刻度几开始量，就用终点刻度减去起点刻度。"
      />
    </DemoFrame>
  )
}

/* ---------- 6. 身体上的尺子 ---------- */
const BODY_UNITS = [
  { id: 'zha', label: '一拃（约 12 厘米）', cm: 12 },
  { id: 'bu', label: '一步（约 50 厘米）', cm: 50 },
  { id: 'jiao', label: '一脚（约 20 厘米）', cm: 20 },
]

function BodyRulerDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [unit, setUnit] = useState(BODY_UNITS[0])
  const [n, setN] = useState(1)
  const total = unit.cm * n
  const pick = (u: typeof BODY_UNITS[number]) => { setUnit(u); if (!done) onDone() }
  const changeN = (v: number) => { setN(Math.min(9, Math.max(1, v))); if (!done) onDone() }
  return (
    <DemoFrame title="用身体尺估一估" prompt="一拃、一步、一脚都能当尺子。选一种，再选量了几次，算一算一共多长。" done={done}>
      <div className="ml-actions">
        {BODY_UNITS.map((u) => (
          <button key={u.id} className={`btn ${unit.id === u.id ? 'primary' : 'ghost'}`} onClick={() => pick(u)}>{u.label}</button>
        ))}
      </div>
      <div className="ml-actions">
        <span>量了</span>
        <button className="btn ghost" onClick={() => changeN(n - 1)} aria-label="少一次">−</button>
        <strong>{n} 次</strong>
        <button className="btn ghost" onClick={() => changeN(n + 1)} aria-label="多一次">+</button>
      </div>
      <Eq
        key={`${unit.id}-${n}`}
        hiddenLines={[`${unit.cm} × ${n} = □（厘米）`, `□ 厘米 和 100 厘米（1 米）比一比`]}
        shownLines={[`${unit.cm} × ${n} = ${total}（厘米）`, `${total} 厘米 ${total < 100 ? '<' : total === 100 ? '=' : '>'} 100 厘米（1 米）`]}
        answer={total}
        hint="用身体尺的长度乘量了几次；100 厘米就是 1 米。"
        note="身体尺是估测，实际长度要用尺子量一量。"
      />
    </DemoFrame>
  )
}

/* ---------- 7. 7～9 表内乘除法 ---------- */
function MulTableDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [cell, setCell] = useState({ r: 7, c: 8 })
  const [clicks, setClicks] = useState(0)
  const [solvedCells, setSolvedCells] = useState<Set<string>>(new Set())
  const product = cell.r * cell.c
  const pick = (r: number, c: number) => {
    setCell({ r, c })
    setClicks((v) => {
      const next = v + 1
      if (next >= 3 && !done) onDone()
      return next
    })
  }
  return (
    <DemoFrame title="乘法口诀表点一点" prompt="点表格里的任意一格，看乘法算式和对应的两道除法算式。" done={done}>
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
                  const revealed = solvedCells.has(`${r}-${c}`)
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
          setSolvedCells((prev) => (prev.has(key) ? prev : new Set(prev).add(key)))
        }}
        note={`口诀：${cell.r}${cell.c}${product < 10 ? '得' : ''}${product}。${clicks < 3 ? `再点 ${3 - clicks} 格试试。` : ''}`}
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

function ReviewDemo({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [answered, setAnswered] = useState(0)
  const q = REVIEW_QS[idx]
  const choose = (i: number) => {
    if (picked !== null) return
    setPicked(i)
    setAnswered((v) => {
      const next = v + 1
      if (next >= REVIEW_QS.length && !done) onDone()
      return next
    })
  }
  const next = () => {
    setPicked(null)
    setIdx((i) => (i + 1) % REVIEW_QS.length)
  }
  return (
    <DemoFrame title="该用哪种运算？" prompt="先想数量关系，再选算式。不用背「多就加、少就减」。" done={done}>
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
        <span className="muted">已做 {answered} / {REVIEW_QS.length} 题</span>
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
  const [doneUnits, setDoneUnits] = useState<number[]>(loadDone)
  const done = doneUnits.includes(unit)
  const markDone = () => {
    if (doneUnits.includes(unit)) return
    const next = [...doneUnits, unit].sort((a, b) => a - b)
    setDoneUnits(next)
    try { localStorage.setItem(LAB_KEY, JSON.stringify(next)) } catch { /* ignore */ }
    onChange?.()
  }
  const title = useMemo(() => UNITS.find((u) => u.no === unit)?.title || '', [unit])
  return (
    <div className="page mathlab-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">🧪 数学实验室</span>
        <span style={{ flex: 1 }} />
        <span className="muted">已通关 {doneUnits.length} / 8</span>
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
            className={`ml-tab ${unit === u.no ? 'active' : ''} ${doneUnits.includes(u.no) ? 'ok' : ''}`}
            onClick={() => setUnit(u.no)}
          >
            <span className="ml-tab-no">{u.no}</span>
            <span className="ml-tab-title">{u.title}</span>
            {doneUnits.includes(u.no) ? <span className="mini-check">✓</span> : null}
          </button>
        ))}
      </div>
      <h3 className="ml-unit-title">第 {unit} 单元 · {title}</h3>
      {unit === 1 && <SortDemo done={done} onDone={markDone} />}
      {unit === 2 && <ArrayDemo done={done} onDone={markDone} />}
      {unit === 3 && <DivideDemo done={done} onDone={markDone} />}
      {unit === 4 && <DirectionDemo done={done} onDone={markDone} />}
      {unit === 5 && <RulerDemo done={done} onDone={markDone} />}
      {unit === 6 && <BodyRulerDemo done={done} onDone={markDone} />}
      {unit === 7 && <MulTableDemo done={done} onDone={markDone} />}
      {unit === 8 && <ReviewDemo done={done} onDone={markDone} />}
    </div>
  )
}
