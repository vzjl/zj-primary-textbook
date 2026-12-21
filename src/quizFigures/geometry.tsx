import type {QuizDrawing} from './types'
import { TEAL, TEAL_MID, BLUE, BLUE_BG, ORANGE, ORANGE_BG, PURPLE, PURPLE_BG, INK, MUTED, AXIS, num, str, Frame, Halo, Arrow, Axes, Pill } from './drawing'

export const geometry = {
 hinge: params => {
   const ab = num(params, 'ab', 6), bh = num(params, 'bh', 3), ch = num(params, 'ch', 4)
   const ax = 54, bx = 306, by = 166
   const ratio = Math.max(0.25, Math.min(0.72, (ab - bh) / ab))
   const hx = ax + (bx - ax) * ratio, cy = 44
   return (
    <Frame label={`三角形 ABC 中 CH 垂直 AB，AB=${ab}，BH=${bh}，CH=${ch}，求 AC`}>
     <polygon points={`${ax},${by} ${bx},${by} ${hx},${cy}`} fill="#f3f9f6" stroke={INK} strokeWidth="1.8" />
     <line x1={ax} y1={by} x2={hx} y2={cy} stroke={ORANGE} strokeWidth="3" />
     <line x1={hx} y1={cy} x2={hx} y2={by} stroke={BLUE} strokeDasharray="5 3" strokeWidth="2.2" />
     <rect x={hx - 11} y={by - 11} width="11" height="11" fill="none" stroke={BLUE} strokeWidth="1.6" />
     <circle cx={ax} cy={by} r="4" fill={INK} />
     <circle cx={bx} cy={by} r="4" fill={INK} />
     <circle cx={hx} cy={cy} r="4" fill={INK} />
     <circle cx={hx} cy={by} r="4" fill={BLUE} />
     <Halo x={ax - 12} y={by + 5} fill={INK} size={13} bold>A</Halo>
     <Halo x={bx + 12} y={by + 5} fill={INK} size={13} bold>B</Halo>
     <Halo x={hx} y={cy - 10} fill={INK} size={13} bold>C</Halo>
     <Halo x={hx} y={by + 16} fill={BLUE} size={12} bold>H</Halo>
     <Halo x={(ax + hx) / 2} y={by + 16} fill={TEAL} size={12} bold>AH = ?</Halo>
     <Halo x={(hx + bx) / 2} y={by + 16} fill={INK} size={12} bold>BH = {bh}</Halo>
     <Halo x={hx + 28} y={(cy + by) / 2} fill={BLUE} size={12.5} bold>CH = {ch}</Halo>
     <Halo x={(ax + hx) / 2 - 22} y={(cy + by) / 2 - 6} fill={ORANGE} size={13} bold>AC = ?</Halo>
     <line x1={ax} y1={by + 28} x2={bx} y2={by + 28} stroke={MUTED} strokeWidth="1.3" />
     <Halo x={(ax + bx) / 2} y={by + 42} fill={MUTED} size={11.5} bold>底边全长 AB = {ab}</Halo>
    </Frame>
   )
 },
 vietaChord: params => {
   const mode = str(params, 'mode', 'chord')
   if (mode === 'delta') {
    const s = num(params, 'sum', 4), p = num(params, 'prod', 2)
    return (
     <Frame label={`两根和为 ${s}、积为 ${p} 的弦长横向跨度平方引导图`}>
      <rect x="26" y="26" width="308" height="62" rx="11" fill={BLUE_BG} stroke={BLUE} strokeOpacity=".28" />
      <Halo x="180" y="50" fill={BLUE} size={13} bold>韦达定理直接读出</Halo>
      <Halo x="180" y="72" fill={INK} size={13} bold>x₁ + x₂ = {s}　　x₁ · x₂ = {p}</Halo>
      <Arrow x1={38} y1={134} x2={322} y2={134} color={AXIS} width={1.8} />
      <line x1={110} y1={134} x2={250} y2={134} stroke={ORANGE} strokeWidth="4" />
      <circle cx={110} cy={134} r="5.5" fill={ORANGE} />
      <circle cx={250} cy={134} r="5.5" fill={ORANGE} />
      <Halo x={110} y={154} fill={ORANGE} size={12} bold>x₁</Halo>
      <Halo x={250} y={154} fill={ORANGE} size={12} bold>x₂</Halo>
      <Halo x={180} y={120} fill={ORANGE} size={12.5} bold>(x₁ − x₂)² = (x₁ + x₂)² − 4x₁x₂</Halo>
      <Pill x={180} y={186} text={`代入：${s}² − 4 × ${p} = ?`} bg={PURPLE_BG} fg={PURPLE} w={172} />
     </Frame>
    )
   }
   const ax = 76, ay = 148, bx = 248, by = 56
   return (
    <Frame label="斜率 k=1 割线弦长直角三角形与 √(1+k²) 因子错因引导图">
     <ellipse cx="164" cy="106" rx="110" ry="66" fill="none" stroke="#c3d8d1" strokeWidth="2" />
     <line x1={ax - 18} y1={ay + 10} x2={bx + 20} y2={by - 11} stroke={ORANGE} strokeWidth="2.8" />
     <line x1={ax} y1={ay} x2={bx} y2={ay} stroke={BLUE} strokeDasharray="5 3" strokeWidth="2.2" />
     <line x1={bx} y1={ay} x2={bx} y2={by} stroke={TEAL} strokeDasharray="5 3" strokeWidth="2.2" />
     <rect x={bx - 11} y={ay - 11} width="11" height="11" fill="none" stroke={TEAL} strokeWidth="1.6" />
     <circle cx={ax} cy={ay} r="5" fill={ORANGE} />
     <circle cx={bx} cy={by} r="5" fill={ORANGE} />
     <Halo x={ax - 14} y={ay + 4} fill={ORANGE} size={12} bold>A</Halo>
     <Halo x={bx + 14} y={by} fill={ORANGE} size={12} bold>B</Halo>
     <Halo x={(ax + bx) / 2} y={ay + 18} fill={BLUE} size={11.5} bold>|x₁−x₂| = √(4²−4×3) = 2</Halo>
     <Halo x={bx + 46} y={(ay + by) / 2 + 4} fill={TEAL} size={11.5} bold>|y₁−y₂| = k·2</Halo>
     <Halo x={(ax + bx) / 2 - 22} y={(ay + by) / 2 - 12} fill={ORANGE} size={12.5} bold>|AB| = √(1+k²)·2</Halo>
     <Halo x="180" y="203" fill={PURPLE} size={11.5} bold>错因提醒：2 只是水平跨度 |x₁−x₂|，斜边还要乘 √(1+k²)！</Halo>
    </Frame>
   )
 },
 circumSphere: params => {
   const a = num(params, 'a', 2), b = num(params, 'b', 3), c = num(params, 'c', 6)
   const askSq = num(params, 'askSq', 0)
   const O = [114, 146], A = [66, 176], B = [228, 146], C = [114, 52]
   const D = [180, 176], P = [66, 82], Q = [228, 52], R = [180, 82]
   const edge = (p: number[], q: number[], col: string, w = 1.6, dash?: string) => (
    <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={col} strokeWidth={w} strokeDasharray={dash} />
   )
   return (
    <Frame label={`三棱 ${a}、${b}、${c} 两两垂直补成长方体求外接球直径引导图`}>
     <circle cx="148" cy="114" r="88" fill="none" stroke="#cde2db" strokeWidth="1.8" strokeDasharray="5 4" />
     {edge(A, D, '#a8bcc4', 1.4, '4 3')}{edge(D, B, '#a8bcc4', 1.4, '4 3')}
     {edge(C, P, '#a8bcc4', 1.4, '4 3')}{edge(C, Q, '#a8bcc4', 1.4, '4 3')}
     {edge(P, R, '#a8bcc4', 1.4, '4 3')}{edge(Q, R, '#a8bcc4', 1.4, '4 3')}
     {edge(A, P, '#a8bcc4', 1.4, '4 3')}{edge(B, Q, '#a8bcc4', 1.4, '4 3')}{edge(D, R, '#a8bcc4', 1.4, '4 3')}
     {edge(O, A, TEAL, 2.8)}{edge(O, B, BLUE, 2.8)}{edge(O, C, PURPLE, 2.8)}
     {edge(O, D, TEAL_MID, 1.8, '4 3')}
     {edge(O, R, ORANGE, 3)}
     <circle cx={O[0]} cy={O[1]} r="4" fill={INK} />
     <circle cx={R[0]} cy={R[1]} r="4.5" fill={ORANGE} />
     <circle cx={(O[0] + R[0]) / 2} cy={(O[1] + R[1]) / 2} r="4" fill={ORANGE} />
     <Halo x={76} y={158} fill={TEAL} size={12.5} bold>{a}</Halo>
     <Halo x={174} y={140} fill={BLUE} size={12.5} bold>{b}</Halo>
     <Halo x={102} y={98} fill={PURPLE} size={12.5} bold>{c}</Halo>
     <Halo x={157} y={108} fill={ORANGE} size={12} bold>2R</Halo>
     <rect x="240" y="42" width="110" height="122" rx="10" fill={ORANGE_BG} stroke={ORANGE} strokeOpacity=".3" />
     <Halo x="295" y="66" fill={ORANGE} size={12} bold>补成长方体</Halo>
     <Halo x="295" y="90" fill={INK} size={11.5}>体对角线 = 2R</Halo>
     <Halo x="295" y="114" fill={PURPLE} size={11.5} bold>(2R)² = {a}²+{b}²+{c}²</Halo>
     <Halo x="295" y="142" fill={TEAL} size={11.5} bold>{askSq ? '算平方和即可' : '记得最后开方！'}</Halo>
    </Frame>
   )
 },
 conicFixed: params => {
   const mode = str(params, 'mode', 'pencil')
   if (mode === 'slopeProd') {
    const a2 = num(params, 'a2', 4), b2 = num(params, 'b2', 2)
    const ox = 152, oy = 112
    const A = [ox - 84, oy + 32], B = [ox + 84, oy - 32], P = [ox - 30, oy - 56]
    return (
     <Frame label={`椭圆 a²=${a2}、b²=${b2} 中心弦斜率积定值 -b²/a² 引导图`}>
      <Axes ox={ox} oy={oy} x1={22} x2={264} y1={22} y2={192} />
      <ellipse cx={ox} cy={oy} rx="100" ry="60" fill="none" stroke={TEAL} strokeWidth="2.4" />
      <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={BLUE} strokeWidth="2.2" />
      <line x1={P[0]} y1={P[1]} x2={A[0]} y2={A[1]} stroke={ORANGE} strokeWidth="2.2" />
      <line x1={P[0]} y1={P[1]} x2={B[0]} y2={B[1]} stroke={ORANGE} strokeWidth="2.2" />
      <circle cx={A[0]} cy={A[1]} r="4" fill={BLUE} /><circle cx={B[0]} cy={B[1]} r="4" fill={BLUE} /><circle cx={P[0]} cy={P[1]} r="4.5" fill={ORANGE} />
      <Halo x={A[0] - 12} y={A[1] + 4} fill={BLUE} size={11.5} bold>A</Halo>
      <Halo x={B[0] + 12} y={B[1]} fill={BLUE} size={11.5} bold>B</Halo>
      <Halo x={P[0]} y={P[1] - 10} fill={ORANGE} size={11.5} bold>P</Halo>
      <rect x="258" y="44" width="92" height="114" rx="10" fill={PURPLE_BG} stroke={PURPLE} strokeOpacity=".25" />
      <Halo x="304" y="68" fill={PURPLE} size={11.5} bold>垂径斜率积</Halo>
      <Halo x="304" y="94" fill={ORANGE} size={12.5} bold>−b² / a²</Halo>
      <Halo x="304" y="122" fill={INK} size={11.5}>a² = {a2}</Halo>
      <Halo x="304" y="142" fill={INK} size={11.5}>b² = {b2}</Halo>
     </Frame>
    )
   }
   const fx = num(params, 'fx', 3), fy = num(params, 'fy', 2)
   const ox = 84, oy = 148
   const mapX = (x: number) => ox + x * 36, mapY = (y: number) => oy - y * 28
   const px = mapX(fx), py = mapY(fy)
   const ks = [-1.1, 0, 0.55, 1.7]
   return (
    <Frame label={`直线族 y=k(x-${fx})+${fy} 无论 k 取何值均绕定点旋转的错因引导图`}>
     <Axes ox={ox} oy={oy} x1={24} x2={334} y1={18} y2={192} />
     {ks.map((kv, idx) => (
      <line
       key={idx}
       x1={mapX(fx - 2.3)} y1={mapY(fy - 2.3 * kv)}
       x2={mapX(fx + 2.3)} y2={mapY(fy + 2.3 * kv)}
       stroke={idx === 1 ? TEAL : '#94b3c9'} strokeWidth={idx === 1 ? 2.2 : 1.7} strokeDasharray={idx === 1 ? undefined : '4 3'}
      />
     ))}
     <line x1={px} y1={oy} x2={px} y2={py} stroke={ORANGE} strokeDasharray="3 3" strokeWidth="1.5" />
     <line x1={ox} y1={py} x2={px} y2={py} stroke={ORANGE} strokeDasharray="3 3" strokeWidth="1.5" />
     <circle cx={px} cy={py} r="6.5" fill={ORANGE} stroke="#fff" strokeWidth="2" />
     <Halo x={px} y={oy + 16} fill={ORANGE} size={12} bold>{fx}</Halo>
     <Halo x={ox - 16} y={py + 4} fill={ORANGE} size={12} bold>{fy}</Halo>
     <Pill x={274} y={40} text={`令 x − ${fx} = 0 消去 k`} bg={PURPLE_BG} fg={PURPLE} w={138} />
     <Halo x={px + 42} y={py - 12} fill={ORANGE} size={12.5} bold>图钉定点！</Halo>
     <Halo x="180" y="205" fill={PURPLE} size={11.5} bold>无论斜率 k 怎么转，只要括号 (x−{fx})=0，结果恒定为 y={fy}</Halo>
    </Frame>
   )
 },
} satisfies Record<string, QuizDrawing>
