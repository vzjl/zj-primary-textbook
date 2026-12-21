import JXG from 'jsxgraph'
import { useLayoutEffect, useRef, useId } from 'react'
import type { Lab } from './course'
import { Formula } from './ui'
const teal = '#12785f',
  orange = '#dd7120',
  blue = '#476dd3',
  grey = '#69827e'
const round = (n: number) => Number(n.toFixed(4))
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x))
const fnum = (n: number) => String(round(n))
const xy = (x: number, y: number) => '(' + fnum(x) + ', ' + fnum(y) + ')'
type Pair = [number, number]
function poly(a: number, b: number, c: number) {
  return (
    'y=' +
    ([a, b, c]
      .map((v, i) =>
        v === 0
          ? ''
          : (v > 0 ? '+' : '-') + (Math.abs(v) === 1 && i < 2 ? '' : Math.abs(v)) + ['x^2', 'x', ''][i],
      )
      .join('')
      .replace(/^\+/, '') || '0')
  )
}
import { features } from './quadratic'
export function Slider({
  min,
  max,
  step = 1,
  label,
  value,
  set,
}: {
  min: number
  max: number
  step?: number
  label: string
  value: number
  set: (n: number) => void
}) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
        style={{
          background:
            'linear-gradient(to right,#218366 ' +
            ((value - min) / (max - min)) * 100 +
            '%,#dce5df 0) center / 100% 6px no-repeat',
        }}
      />
      <output>{fnum(value)}</output>
    </label>
  )
}
export default function Graph({
  kind,
  v,
  change,
}: {
  kind: Lab
  v: number[]
  change: (v: number[]) => void
}) {
  const id = 'jx' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const container = useRef<HTMLDivElement>(null)
  const quad = kind === 'quadratic',
    read = kind === 'recognize',
    sq = kind === 'square',
    rise = kind === 'slope',
    sec = kind === 'secant'
  const [a, b, c] = quad || read ? v : [1, 0, 0],
    { t, top, roots } = features(a, b, c)
  const x = rise ? 0 : v[0],
    y = x * x,
    u = rise ? v[0] : (v[1] ?? 0),
    z = rise ? v[1] : u * u
  const h = round(u - x),
    k = rise ? z / u : x + u,
    same = sec && h === 0
  const box = rise ? [-1, 5, 6, -4] : quad || read ? [-6, 9, 6, -9] : [-3.6, 10.5, 3.6, -1.8]
  const [l, up, r, down] = box
  const live = useRef({ a, b, c, x, y, u, z, k, t, top, roots })
  const board = useRef<JXG.Board | null>(null)
  useLayoutEffect(() => {
    const g = JXG.JSXGraph.initBoard(id, {
      boundingbox: box as [number, number, number, number],
      showNavigation: false,
      showCopyright: false,
      axis: false,
      grid: false,
      pan: { enabled: false },
      zoom: { wheel: false },
    })
    board.current = g
    const get = () => live.current
    const options = { fixed: true, highlight: false, withLabel: false }
    function segment(
      p: Pair | (() => Pair),
      q: Pair | (() => Pair),
      color: string,
      width = 1,
      dash = 0,
      arrow = false,
    ) {
      const pt = (point: Pair | (() => Pair)) =>
        typeof point === 'function' ? [() => point()[0], () => point()[1]] : point
      g.create('segment', [pt(p), pt(q)], {
        ...options,
        strokeColor: color,
        strokeWidth: width,
        dash,
        lastArrow: arrow,
      })
    }
    function label(X: number, Y: number, s: string) {
      g.create('text', [X, Y, s], {
        ...options,
        fontSize: 12,
        strokeColor: '#526865',
        anchorX: 'middle',
        anchorY: 'middle',
        display: 'internal',
      })
    }
    g.suspendUpdate()
    for (let i = Math.ceil(l); i < r; i++) {
      segment([i, up], [i, down], '#e4ece9')
      if (i && i > l && i < r - 0.4) label(i, -(up - down) * 0.051, String(i))
    }
    for (let i = Math.ceil(down); i < up; i++) {
      segment([l, i], [r, i], '#e4ece9')
      if (i && i > down && i < up - 0.65 && (up - down < 12 || i % 2 === 0))
        label(-(r - l) * 0.04, i, String(i))
    }
    segment([l, 0], [r, 0], grey, 1.6, 0, true)
    segment([0, down], [0, up], grey, 1.6, 0, true)
    label((l - r) * 0.032, -(up - down) * 0.05, '0')
    label(r - (r - l) * 0.03, (up - down) * 0.055, 'x')
    label((r - l) * 0.034, up - (up - down) * 0.05, 'y')
    const curve = (
      fn: (X: number) => number,
      color: string,
      dash = 0,
      width = 2.8,
      visible: () => boolean = () => true,
    ) =>
      g.create('functiongraph', [fn, l, r], {
        ...options,
        strokeColor: color,
        strokeWidth: width,
        dash,
        visible,
      })
    const dot = (X: () => number, Y: () => number, color: string, vis: () => boolean = () => true) =>
      g.create('point', [X, Y], {
        ...options,
        size: 4,
        strokeWidth: 1.6,
        strokeColor: 'white',
        fillColor: color,
        visible: vis,
      })
    if (!rise) curve((X) => get().a * X * X + get().b * X + get().c, sec ? blue : teal)
    if (quad) {
      segment(
        () => [get().t, get().a ? up : down],
        () => [get().t, down],
        orange,
        1.8,
        2,
      )
      for (const i of [0, 1])
        dot(
          () => get().roots[i] ?? 0,
          () => 0,
          blue,
          () => get().roots[i] !== undefined,
        )
      dot(
        () => 0,
        () => get().c,
        teal,
      )
      dot(
        () => get().t,
        () => get().top,
        orange,
        () => !!get().a,
      )
    }
    if (sq) {
      segment(
        () => [get().x, 0],
        () => [get().x, get().y],
        orange,
        2,
        2,
      )
      segment(
        () => [0, get().y],
        () => [get().x, get().y],
        orange,
        2,
        2,
      )
      dot(
        () => get().x,
        () => get().y,
        orange,
      )
    }
    if (sec || rise) {
      segment(
        () => [get().x, get().y],
        () => [get().u, get().y],
        blue,
        2,
        2,
      )
      segment(
        () => [get().u, get().y],
        () => [get().u, get().z],
        orange,
        2,
        2,
      )
      if (sec) curve((X) => 2 * get().x * X - get().y, teal, 2, 2.6)
      curve(
        (X) => get().y + get().k * (X - get().x),
        orange,
        0,
        2.6,
        () => get().x !== get().u,
      )
      if (rise)
        dot(
          () => 0,
          () => 0,
          teal,
        )
    }
    g.unsuspendUpdate()
    return () => {
      JXG.JSXGraph.freeBoard(g)
      board.current = null
    }
  }, [kind, id])
  useLayoutEffect(() => {
    live.current = { a, b, c, x, y, u, z, k, t, top, roots }
    board.current?.update()
  })
  const direction = h === 0 ? (x === 3 ? -1 : 1) : Math.sign(h)
  function set(i: number, n: number) {
    if (v[i] === round(n)) return
    change(v.map((val, j) => (i === j ? round(n) : val)))
  }
  function handle(i: number, X: number, Y: number) {
    const name = i ? 'Q' : 'P'
    return (
      <button
        aria-label={'拖动点 ' + name}
        aria-hidden={same && i === 1}
        tabIndex={same && i === 1 ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            set(
              rise ? 0 : i,
              clamp(
                X + (e.key === 'ArrowLeft' ? -1 : 1) * (rise ? 1 : 0.1),
                rise ? 1 : -3,
                rise ? 5 : 3,
              ),
            )
          }
        }}
        className={'point ' + name}
        style={{ left: ((X - l) / (r - l)) * 100 + '%', top: ((up - Y) / (up - down)) * 100 + '%' }}
        onPointerDown={(e) => {
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const rect = container.current!.getBoundingClientRect()
          const pos = l + ((e.clientX - rect.left) / rect.width) * (r - l)
          if (rise)
            change([
              clamp(Math.round(pos), 1, 5),
              clamp(Math.round(up - ((e.clientY - rect.top) / rect.height) * (up - down)), -3, 4),
            ])
          else set(i, clamp(Math.round(pos * 10) / 10, -3, 3))
        }}
      >
        <span>{same ? 'P = Q' : name}</span>
      </button>
    )
  }
  return (
    <div className="plot">
      <div className="equation">
        {read ? (
          '观察图像'
        ) : (
          <Formula
            value={
              rise
                ? 'k=' + z + '\\div ' + u + (round(k) === k ? '=' : '\\approx ') + fnum(k)
                : poly(a, b, c)
            }
          />
        )}
      </div>
      <div className="graph">
        <div id={id} className="board" ref={container} />
        {sec && handle(0, x, y)}
        {(rise || sec) && handle(1, u, z)}
      </div>
      {sq && (
        <>
          <Slider label="输入 x" value={x} min={-3} max={3} set={(n) => set(0, n)} />
          <div className="data">
            输入 {x}　→　输出 {y}　→　点 {xy(x, y)}
          </div>
        </>
      )}
      {quad && (
        <>
          {['a', 'b', 'c'].map((label, i) => (
            <Slider
              key={i}
              label={label}
              value={v[i]}
              min={i ? -4 : -2}
              max={i ? 4 : 2}
              set={(n) => set(i, n)}
            />
          ))}
          <div className="data">
            {a !== 0 ? (
              <>
                <span>
                  {a > 0 ? '开口向上' : '开口向下'}
                  {Math.abs(a) > 1 ? '，比平方函数的开口窄' : ''}
                </span>
                <span className="orange">顶点 {xy(t, top)}</span>
                <span>对称轴 x = {fnum(t)}</span>
              </>
            ) : (
              <span>a = 0，图像是直线，没有抛物线顶点。</span>
            )}
            <span className="blue">
              横轴交点{' '}
              {a === 0 && b === 0 && c === 0
                ? '整条横轴'
                : roots.length
                  ? roots.map((n) => xy(n, 0)).join('、')
                  : '无'}
            </span>
            <span>竖轴交点 {xy(0, c)}</span>
          </div>
          {roots.some((n) => round(n) !== n) && <small>非整除坐标显示近似值，最多四位小数。</small>}
        </>
      )}
      {(rise || sec) && (
        <>
          <div className="data">
            <span className="blue">水平距离 {fnum(Math.abs(h))}</span>
            <span className="orange">
              {z === y ? '高差' : z > y ? '上升' : '下降'} {fnum(Math.abs(z - y))}
            </span>
            <strong>
              {same ? '切线' : sec ? '割线' : '直线'}斜率 {round(k) !== k ? '≈ ' : ''}
              {fnum(k)}
            </strong>
          </div>
          {rise ? (
            <>
              <Slider label="向右" value={u} min={1} max={5} set={(n) => set(0, n)} />
              <Slider label="高差" value={z} min={-3} max={4} set={(n) => set(1, n)} />
            </>
          ) : (
            <>
              <div className="legend">
                <span>
                  P {xy(x, y)}　Q {xy(u, z)}
                </span>
                {!same && <span className="orange">━ 割线</span>}
                <span>┄ 切线</span>
              </div>
              <Slider label="P 横坐标" value={x} min={-3} max={3} step={0.1} set={(n) => set(0, n)} />
              <Slider
                label="横向间隔"
                value={Math.abs(h)}
                min={0}
                max={round(3 - direction * x)}
                step={0.01}
                set={(n) => set(1, x + direction * n)}
              />
              <div className="zones">
                {[0.5, 0.1, 0.01, 0].map((n) => (
                  <button
                    key={n}
                    onClick={() => set(1, x + (n <= 3 - direction * x ? direction : -direction) * n)}
                  >
                    {n || '重合'}
                  </button>
                ))}
              </div>
              {same ? (
                <p className="ok feedback">
                  两点重合，不能用 0 做除数。橙色割线已隐藏，只看绿色切线，斜率为 {fnum(2 * x)}
                  。拉开间隔可再分开两点。
                </p>
              ) : (
                <p className="calc">
                  高度变化 ÷ 横坐标变化 = {fnum(z - y)} ÷ ({fnum(h)}) = {fnum(k)}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
