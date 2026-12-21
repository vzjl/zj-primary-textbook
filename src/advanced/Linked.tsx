import { useId, useRef, useLayoutEffect } from 'react'
import JXG from 'jsxgraph'
import { Formula } from '../ui'
import { Slider } from '../Graph'
import { RotateCcw } from 'lucide-react'
import { original } from './data'
export type View = { x: number; mode: number; moved: boolean; show: boolean; zoom?: boolean }
export const freshView: View = { x: 0, mode: 2, moved: false, show: false }
const clean = (n: number) => +n.toFixed(4)
const left = -3,
  right = 2.12
const quad = (t: number) => t * t - 3 * t + 3
const rules = [
  ['下界', 'y\\ge1', '(0,1]\\cup[2,+\\infty)', '(-\\infty,0]\\cup[1,+\\infty)'],
  ['上界', 'y\\le7', '(0,4]', '(-\\infty,2]'],
  ['同时满足', '1\\le y\\le7', '(0,1]\\cup[2,4]', '(-\\infty,0]\\cup[1,2]'],
]
function plotData(x: number, mode: number) {
  const t = 2 ** x,
    y = quad(t)
  return { t, y, pass: (mode === 1 || y >= 1) && (mode === 0 || y <= 7) }
}
function Chart({
  transformed: t,
  x,
  mode,
  move,
  zoom,
}: {
  zoom: boolean
  transformed: boolean
  x: number
  mode: number
  move: (n: number) => void
}) {
  const id = 'dual' + useId().replace(/\W/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const lo = t ? -1.17 : -3.25,
    hi = t ? 4.65 : 2.46,
    top = zoom ? 2.05 : 9.55,
    bottom = zoom ? -0.33 : -1.45
  const color = t ? '#475bba' : '#137860',
    value = t ? 2 ** x : x,
    y = quad(2 ** x)
  const relX = (n: number) => ((n - lo) / (hi - lo)) * 100 + '%',
    relY = (n: number) => ((top - n) / (top - bottom)) * 100 + '%'
  useLayoutEffect(() => {
    const b = JXG.JSXGraph.initBoard(id, {
      boundingbox: [lo, top, hi, bottom],
      showCopyright: false,
      showNavigation: false,
      axis: false,
      grid: false,
      pan: { enabled: false },
      zoom: { wheel: false },
    })
    b.suspendUpdate()
    const fixed = { fixed: true, highlight: false, withLabel: false }
    const line = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      c: string,
      width = 1,
      dash = 0,
      layer = 2,
    ) =>
      b.create(
        'segment',
        [
          [x1, y1],
          [x2, y2],
        ],
        { ...fixed, strokeColor: c, strokeWidth: width, dash, layer },
      )
    const text = (a: number, z: number, s: string, c = '#607570') =>
      b.create('text', [a, z, s], {
        ...fixed,
        display: 'internal',
        fontSize: 12,
        anchorX: 'middle',
        anchorY: 'middle',
        strokeColor: c,
      })
    const start = t ? 0 : lo
    for (let i = Math.ceil(lo); i < hi - 0.24; i++) {
      line(i, 0, i, top, '#dce6e2')
      text(i, zoom ? -0.17 : -0.72, String(i))
    }
    for (const k of zoom ? [0.5, 1, 1.5] : [1, 3, 5, 7]) {
      const border = (k === 1 && mode !== 1) || (k === 7 && mode !== 0)
      line(start, k, hi, k, border ? '#599880' : '#dfe9e4', border ? 1.4 : 1, border ? 2 : 0)
      text(zoom ? -0.31 : -0.24, k, String(k))
    }
    line(lo, 0, hi, 0, '#8ca39b', 1.3)
    line(0, 0, 0, top, '#8ca39b', 1.3)
    text(hi - 0.14, zoom ? -0.17 : -0.7, t ? 't' : 'x', color)
    if (t)
      b.create('functiongraph', [quad, lo, 0], {
        ...fixed,
        strokeWidth: 2,
        strokeColor: '#a1a9ac',
        dash: 2,
      })
    b.create('functiongraph', [t ? quad : (a: number) => quad(2 ** a), start, hi], {
      ...fixed,
      strokeColor: color,
      strokeWidth: 2.7,
    })
    const a = t ? 1 : 0,
      c = t ? 2 : 1,
      d = t ? 4 : 2
    for (const [s, e] of mode === 0
      ? [
          [start, a],
          [c, hi],
        ]
      : mode === 1
        ? [[start, d]]
        : [
            [start, a],
            [c, d],
          ]) {
      line(s, 0, e, 0, '#168462', 4, 0, 6)
      for (const z of [s, e])
        if (z !== lo && z !== hi)
          b.create('point', [z, 0], {
            ...fixed,
            size: 2.4,
            strokeWidth: 1.6,
            strokeColor: '#168462',
            fillColor: t && z === 0 ? 'white' : '#168462',
          })
    }
    b.unsuspendUpdate()
    return () => JXG.JSXGraph.freeBoard(b)
  }, [id, t, mode, zoom])
  const seek = (e: React.PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect(),
      n = lo + ((hi - lo) * (e.clientX - rect.left)) / rect.width
    if (t && n <= 0) return
    move(t ? Math.log2(n) : n)
  }
  return (
    <section className="dual-chart" data-axis={t ? 't' : 'x'}>
      <div className="dual-head">
        <b>{t ? '换元后' : '原函数'}</b>
        <Formula value={'y=' + (t ? 't^2-3t+3' : original)} />
      </div>
      <div className="canvas" ref={ref} style={{ '--dot': color } as React.CSSProperties}>
        <div
          className="band"
          style={{
            left: t ? relX(0) : 0,
            top: relY(mode === 0 || zoom ? top : 7),
            bottom: 100 - parseFloat(relY(mode === 1 ? 0 : 1)) + '%',
          }}
        />
        {t && (
          <div className="no-t" style={{ width: relX(0) }}>
            t ≤ 0
          </div>
        )}
        <div id={id} className="board" />
        <div
          className="trace"
          style={{ left: relX(value), top: relY(y), height: (y / (top - bottom)) * 100 + '%' }}
        />
        <button
          className="dot"
          aria-label={t ? '拖动 t 点' : '拖动 x 点'}
          style={{ left: relX(value), top: relY(y) }}
          onPointerDown={(e) => {
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e)
          }}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
              e.preventDefault()
              move(x + (e.key === 'ArrowRight' ? 0.01 : -0.01))
            }
          }}
        />
      </div>
    </section>
  )
}
export default function Linked({ view: v, change }: { view: View; change: (v: View) => void }) {
  const { x, mode } = v,
    { t, y, pass } = plotData(x, mode)
  const zoom = !!v.zoom && y <= 2
  const move = (n: number) => {
    const bounded = Math.min(right, Math.max(left, n))
    change({
      ...v,
      x: Math.round(bounded * 100) / 100,
      moved: true,
      zoom: zoom && quad(2 ** (Math.round(bounded * 100) / 100)) <= 2,
    })
  }
  const explain =
    mode === 0
      ? '只看下界时，低于 1 的那一段被挖掉了。高度超过 7 的部分还没有排除。'
      : mode === 1
        ? '只看上界时，低于 1 的地方也被保留了。还需要和下界同时比较。'
        : y < 1
          ? '当前高度低于 1。两端都合格，中间仍有一段要去掉。'
          : y > 7
            ? '当前高度超过 7。只看下界会把这一段也留下。'
            : t <= 1
              ? '在左侧，t 可以无限靠近 0，却永远不会等于 0。'
              : '在右侧，t 从 2 增到 4，输出从 1 增到 7。'
  return (
    <div className="linked">
      <div className="linked-tools">
        <div className="segments">
          {rules.map((r, i) => (
            <button key={i} aria-pressed={mode === i} onClick={() => change({ ...v, mode: i })}>
              {r[0]}
            </button>
          ))}
        </div>
        <button className="rewind" onClick={() => change(freshView)}>
          <RotateCcw size={15} />
          重置
        </button>
      </div>
      <div className="measure" aria-live="polite">
        <span>
          x <b>{clean(x)}</b>
        </span>
        <span>
          t = 2ˣ <b>{clean(t)}</b>
        </span>
        <span>
          y <b>{clean(y)}</b>
        </span>
      </div>
      <div className="duo">
        {[false, true].map((flag) => (
          <Chart key={+flag} transformed={flag} zoom={zoom} move={move} x={x} mode={mode} />
        ))}
      </div>
      <div className="scale-tools">
        <div className="lab-key">
          <i />
          绿带表示目标高度，绿线表示可取的输入。灰区不能取。{zoom ? '两图只显示靠近下界的部分。' : ''}
        </div>
        <button
          className="zoom"
          aria-pressed={zoom}
          onClick={() => change({ ...v, x: zoom || y <= 2 ? x : 0.5, zoom: !zoom, moved: true })}
        >
          {zoom ? '恢复全图' : y <= 2 ? '放大低处' : '查看低处'}
        </button>
      </div>
      <Slider label="拖动 x" min={left} max={right} step={0.01} value={clean(x)} set={move} />
      <div className="presets">
        {[-1, 0, 0.5, 1, 2, 2.1].map((n) => (
          <button key={n} onClick={() => move(n)} aria-pressed={n === x}>
            {' '}
            {n}
          </button>
        ))}
      </div>
      <div className={'probe ' + (pass ? '' : 'out')}>
        <b>
          {pass ? '满足' : '不满足'} <Formula value={rules[mode][1]} />
        </b>
        {v.moved ? explain : '拖任意一个圆点，或试试 x = 0.5。两幅图上的点始终一样高。'}
      </div>
      {v.moved && (
        <>
          <button className="outline" onClick={() => change({ ...v, show: !v.show })}>
            {v.show ? '收起区间' : '对照图形读区间'}
          </button>
          {v.show && (
            <div className="intervals">
              <div>
                <b>限制</b>
                <Formula value="t=2^x>0" />
              </div>
              <div>
                <b>t 的解集</b>
                <Formula value={rules[mode][2]} />
              </div>
              <div>
                <b>x 的解集</b>
                <Formula value={rules[mode][3]} />
              </div>
              <small>
                切换上方三个条件，对比保留下来的绿线。图窗只显示一部分，读数最多保留四位小数。
              </small>
            </div>
          )}
        </>
      )}
    </div>
  )
}
