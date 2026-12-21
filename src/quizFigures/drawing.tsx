import type {ReactNode} from 'react'
import type {QuizFigureParams} from './types'

const TEAL = '#14745b', TEAL_BG = '#e5f4ee', TEAL_MID = '#7cc7b1'
const BLUE = '#2b64a8', BLUE_BG = '#e8f1fc'
const ORANGE = '#c45a1a', ORANGE_BG = '#fef0e1'
const PURPLE = '#6548a0', PURPLE_BG = '#f1ecfc'
const INK = '#1e3b46', MUTED = '#68808a', AXIS = '#8da3ad', GRID = '#e4ece8', BG = '#fbfdfb'

const num = (p: QuizFigureParams | undefined, k: string, fallback: number) =>
 typeof p?.[k] === 'number' ? (p[k] as number) : fallback
const str = (p: QuizFigureParams | undefined, k: string, fallback: string) =>
 typeof p?.[k] === 'string' ? (p[k] as string) : fallback

function Frame({label, h = 216, children}: {label: string; h?: number; children: ReactNode}) {
 return (
  <svg viewBox={`0 0 360 ${h}`} className="quiz-fig" role="img" aria-label={label}>
   <rect x="1" y="1" width="358" height={h - 2} rx="12" fill={BG} stroke="#dce8e2" strokeWidth="1.5" />
   {children}
  </svg>
 )
}

const Halo = ({x, y, children, fill = INK, size = 12, anchor = 'middle', bold = false}: {
 x: number | string; y: number | string; children: ReactNode; fill?: string; size?: number; anchor?: 'start' | 'middle' | 'end'; bold?: boolean
}) => (
 <text
  x={x} y={y} textAnchor={anchor} fill={fill} fontSize={size}
  fontWeight={bold ? 700 : 500} stroke={BG} strokeWidth="3.5" paintOrder="stroke"
 >
  {children}
 </text>
)

function Arrow({x1, y1, x2, y2, color = TEAL, width = 2.4, dash}: {
 x1: number; y1: number; x2: number; y2: number; color?: string; width?: number; dash?: string
}) {
 const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
 return (
  <g>
   <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeDasharray={dash} />
   <path transform={`translate(${x2} ${y2}) rotate(${ang})`} d="M0 0 L-9 -4.2 L-7 0 L-9 4.2 Z" fill={color} />
  </g>
 )
}

function Axes({ox, oy, x1 = 22, x2 = 338, y1 = 18, y2 = 196, xl = 'x', yl = 'y'}: {
 ox: number; oy: number; x1?: number; x2?: number; y1?: number; y2?: number; xl?: string; yl?: string
}) {
 return (
  <g>
   <Arrow x1={x1} y1={oy} x2={x2} y2={oy} color={AXIS} width={1.5} />
   <Arrow x1={ox} y1={y2} x2={ox} y2={y1} color={AXIS} width={1.5} />
   <Halo x={x2 - 4} y={oy + 15} fill={MUTED} size={11.5}>{xl}</Halo>
   <Halo x={ox + 12} y={y1 + 9} fill={MUTED} size={11.5}>{yl}</Halo>
  </g>
 )
}

function Pill({x, y, text, bg = TEAL_BG, fg = TEAL, w = 0}: {x: number; y: number; text: string; bg?: string; fg?: string; w?: number}) {
 const width = w || Math.max(54, text.length * 10.5 + 16)
 return (
  <g>
   <rect x={x - width / 2} y={y - 12} width={width} height={22} rx="11" fill={bg} stroke={fg} strokeOpacity=".28" />
   <text x={x} y={y + 3} textAnchor="middle" fill={fg} fontSize="11.5" fontWeight="600">{text}</text>
  </g>
 )
}

function polyline(fn: (x: number) => number, xmin: number, xmax: number, mapX: (x: number) => number, mapY: (y: number) => number, n = 100, ymin = -1e6, ymax = 1e6) {
 const pts: string[] = []
 for (let i = 0; i <= n; i++) {
  const x = xmin + (xmax - xmin) * i / n
  const y = fn(x)
  if (Number.isFinite(y) && y >= ymin && y <= ymax) pts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`)
 }
 return pts.join(' ')
}

export { TEAL, TEAL_BG, TEAL_MID, BLUE, BLUE_BG, ORANGE, ORANGE_BG, PURPLE, PURPLE_BG, INK, MUTED, AXIS, GRID, BG, num, str, Frame, Halo, Arrow, Axes, Pill, polyline }
