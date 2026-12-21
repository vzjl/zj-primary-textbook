import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { GripVertical, Check } from 'lucide-react'
import { Formula } from './ui'
function Ball({ soccer = false }: { soccer?: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 32 32" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
      {soccer ? (
        <g fill="#39454a" stroke="#39454a">
          <circle cx="16" cy="16" r="14" fill="white" />
          <path d="M16 10L22 14L20 21H12L10 14ZM5 8L9 9L7 15L2 16M27 8L23 9L25 15L30 16M13 3L16 6L19 3M6 25L11 24L13 29M26 25L21 24L19 29" />
          <path fill="none" d="M16 5V10 M8 12L11 15 M24 12L21 15 M11 25L13 20 M21 25L19 20" />
        </g>
      ) : (
        <g stroke="#844321" fill="none">
          <circle cx="16" cy="16" r="14" fill="#ff994a" />
          <path d="M5 7Q20 15 26 26M25 5Q16 20 6 25M2 16Q14 15 16 30M16 2Q16 16 30 16" />
        </g>
      )}
    </svg>
  )
}
const area = (x: number, y: number) => {
  const a = Math.hypot(x - 174, y - 119) <= 111,
    b = Math.hypot(x - 306, y - 119) <= 111
  return +a + 2 * +b
}
function coords(region: number, i: number, count: number) {
  if (region === 0)
    return [240 + (i - (count - 1) / 2) * Math.min(64, 330 / count) + (count < 4 ? 37 : 0), 272]
  const x = [0, 137, 343, 240][region]
  if (count <= 2) return [x, count === 1 ? 128 : 104 + i * 61]
  if (region === 3 || count === 3)
    return [x, 134 + (i - (count - 1) / 2) * (count === 3 ? 44 : 150 / (count - 1))]
  return [x + (i % 2 ? 29 : -29), 96 + Math.floor(i / 2) * 46]
}
export default function Venn({
  values,
  change,
  mode,
  placements,
  success,
  ready,
}: {
  values: number[]
  change: (v: number[]) => void
  mode: string
  success?: string
  placements?: Record<number, number>
  ready: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pick, select] = useState(-1)
  const drag = useRef<{ x: number; y: number; i: number } | null>(null)
  const [pos, move] = useState<number[] | null>(null)
  const [msg, say] = useState('')
  const point = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return [((e.clientX - r.left) * 480) / r.width, ((e.clientY - r.top) * 310) / r.height]
  }
  const place = (i: number, r: number) => {
    if (placements && !placements[i + 1]) return
    change(values.map((v, j) => (i === j ? r : v)))
    select(-1)
    say(
      placements && r !== 0 && r !== placements[i + 1]
        ? '再想一想，' + (i + 1) + ' 号应该出现在哪几份名单里？'
        : '',
    )
  }
  const lookup = (r: number) => values.flatMap((v, i) => (v === r ? [i] : []))
  const list = (predicate: (r: number) => boolean) =>
    '\\{' +
    values
      .flatMap((r, i) => (predicate(pos && drag.current?.i === i ? hot : r) ? [i + 1] : []))
      .join(',') +
    '\\}'
  const hot = pos ? area(pos[0], pos[1]) : -1
  return (
    <>
      <div
        className="venn"
        ref={ref}
        onPointerUp={(e) => {
          if (!drag.current && pick >= 0) place(pick, area(...(point(e) as [number, number])))
        }}
      >
        <svg viewBox="0 0 480 310" className="circles" aria-label="篮球组和足球组的韦恩图">
          <defs>
            <clipPath id="intersection">
              <circle cx="174" cy="119" r="109" />
            </clipPath>
          </defs>
          <circle cx="174" cy="119" r="109" fill={hot === 1 ? '#b5ecda' : '#d9f3e9'} />
          <circle cx="306" cy="119" r="109" fill={hot === 2 ? '#ffdbac' : '#ffecd6'} />
          <circle
            cx="306"
            cy="119"
            r="109"
            clipPath="url(#intersection)"
            fill={hot === 3 ? '#bddb87' : '#d9e8bb'}
          />
          <g fill="none" strokeWidth="2.2">
            <circle cx="174" cy="119" r="109" stroke="#2d9e7d" />
            <circle cx="306" cy="119" r="109" stroke="#ec9948" />
          </g>
        </svg>
        <div className="group left">
          <Ball />
          篮球组
        </div>
        <div className="group right">
          <Ball soccer />
          足球组
        </div>
        <div className="tray">
          {placements && ready ? (
            <small className="ok" role="status">
              <Check size={17} /> {success || '分对了！'}
            </small>
          ) : (
            <>
              {lookup(0).length < 4 && (
                <span>
                  <GripVertical size={15} />
                  待分组
                </span>
              )}
              {!values.includes(0) && (
                <small>
                  <Check size={15} /> 已分完
                </small>
              )}
            </>
          )}
        </div>
        {values.map((r, i) => {
          const ix = lookup(r),
            [x, y] = drag.current?.i === i && pos ? pos : coords(r, ix.indexOf(i), ix.length)
          const fixed = !!placements && !placements[i + 1]
          return (
            <button
              key={i}
              disabled={fixed}
              aria-label={i + 1 + ' 号'}
              className={
                'token r' +
                r +
                (pick === i ? ' chosen' : '') +
                (ix.length >= 3 ? ' dense' : '') +
                (pos && drag.current?.i === i ? ' flying' : '')
              }
              style={{
                left: x / 4.8 + '%',
                top: y / 3.1 + '%',
                ...(ix.length > 3 && r === 3
                  ? { width: Math.min(8, 29 / (ix.length - 1)) + 'cqw', fontSize: '3.2cqw' }
                  : {}),
              }}
              onPointerDown={(e) => {
                if (!e.isPrimary || fixed) return
                e.currentTarget.setPointerCapture(e.pointerId)
                drag.current = { x: e.clientX, y: e.clientY, i }
                say('')
              }}
              onPointerMove={(e) => {
                const d = drag.current
                if (d?.i === i && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) move(point(e))
              }}
              onPointerCancel={() => {
                move(null)
                drag.current = null
              }}
              onPointerUp={(e) => {
                if (fixed) return
                e.stopPropagation()
                if (drag.current?.i !== i) return
                if (pos || Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 4) {
                  const [a, b] = point(e)
                  place(i, area(a, b))
                } else if (pick >= 0 && pick !== i && r) place(pick, r)
                else select(pick === i ? -1 : i)
                drag.current = null
                move(null)
              }}
              onClick={(e) => {
                if (e.detail === 0) select(i)
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      {pick >= 0 && (
        <div className="zones">
          {['待分组', '只篮球', '只足球', '两种都喜欢'].map((name, i) => (
            <button key={i} onClick={() => place(pick, i)}>
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="lists" aria-live="polite">
        {mode === 'union' ? (
          <>
            <div>
              交集
              <Formula value={'A\\cap B=' + list((r) => r === 3)} />
            </div>
            <div>
              并集
              <Formula value={'A\\cup B=' + list((r) => r !== 0)} />
            </div>
          </>
        ) : (
          <>
            <div>
              篮球组
              <Formula value={(placements ? '' : 'A=') + list((r) => !!(r & 1))} />
            </div>
            <div>
              足球组
              <Formula value={(placements ? '' : 'B=') + list((r) => !!(r & 2))} />
            </div>
          </>
        )}
      </div>
      {msg && values.some((r, i) => placements?.[i + 1] && r !== 0 && r !== placements[i + 1]) && (
        <p className="feedback" role="status">
          {msg}
        </p>
      )}
    </>
  )
}
