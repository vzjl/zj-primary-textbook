import type {QuizDrawing} from './types'
import { TEAL, TEAL_BG, BLUE, BLUE_BG, ORANGE, ORANGE_BG, INK, MUTED, AXIS, num, str, Frame, Halo, Arrow, Pill, polyline } from './drawing'

export const probability = {
 normalDist: params => {
   const mu = num(params, 'mu', 10), sigma = num(params, 'sigma', 2)
   const mode = str(params, 'mode', 'half')
   const ox = 180, oy = 166
   const mapX = (z: number) => ox + z * 42
   const mapY = (z: number) => oy - Math.exp(-0.5 * z * z) * 116
   const curvePts = Array.from({length: 121}, (_, i) => {
    const z = -3.2 + i * 6.4 / 120
    return `${mapX(z).toFixed(1)},${mapY(z).toFixed(1)}`
   }).join(' ')
   if (mode === 'sym') {
    const leftPts = [`${mapX(-3.2).toFixed(1)},${oy}`]
    for (let i = 0; i <= 84; i++) {
     const z = -3.2 + i * 4.2 / 84
     leftPts.push(`${mapX(z).toFixed(1)},${mapY(z).toFixed(1)}`)
    }
    leftPts.push(`${mapX(1).toFixed(1)},${oy}`)
    return (
     <Frame label={`正态分布 N(${mu}, ${sigma}²) 关于均值 ${mu} 的对称概率示意图`}>
      <polygon points={leftPts.join(' ')} fill={BLUE_BG} opacity=".8" />
      <Arrow x1={26} y1={oy} x2={334} y2={oy} color={AXIS} width={1.6} />
      <polyline points={curvePts} fill="none" stroke={TEAL} strokeWidth="2.8" />
      <line x1={ox} y1={34} x2={ox} y2={oy} stroke={ORANGE} strokeDasharray="5 3" strokeWidth="1.8" />
      <line x1={mapX(-1)} y1={mapY(-1)} x2={mapX(-1)} y2={oy} stroke={TEAL} strokeWidth="2" />
      <line x1={mapX(1)} y1={mapY(1)} x2={mapX(1)} y2={oy} stroke={BLUE} strokeWidth="2" />
      <Halo x={ox} y={oy + 17} fill={ORANGE} size={12} bold>μ = {mu}</Halo>
      <Halo x={mapX(-1)} y={oy + 17} fill={TEAL} size={12} bold>{mu - sigma}</Halo>
      <Halo x={mapX(1)} y={oy + 17} fill={BLUE} size={12} bold>{mu + sigma}</Halo>
      <Pill x={110} y={40} text={`已知 P(X<${mu + sigma}) = 0.84`} bg={BLUE_BG} fg={BLUE} w={146} />
      <Pill x={274} y={40} text={`求 P(X>${mu - sigma}) = ?`} bg={ORANGE_BG} fg={ORANGE} w={128} />
      <Halo x="180" y="205" fill={MUTED} size={11}>钟形曲线关于均值 μ = {mu} 左右完全对称</Halo>
     </Frame>
    )
   }
   const rightPts = [`${ox},${oy}`]
   for (let i = 0; i <= 60; i++) {
    const z = i * 3.2 / 60
    rightPts.push(`${mapX(z).toFixed(1)},${mapY(z).toFixed(1)}`)
   }
   rightPts.push(`${mapX(3.2).toFixed(1)},${oy}`)
   return (
    <Frame label={`正态分布 N(${mu}, ${sigma}²) 右半侧 Z>${mu} 阴影面积示意图`}>
     <polygon points={rightPts.join(' ')} fill={TEAL_BG} />
     <Arrow x1={26} y1={oy} x2={334} y2={oy} color={AXIS} width={1.6} />
     <polyline points={curvePts} fill="none" stroke={TEAL} strokeWidth="2.8" />
     <line x1={ox} y1={32} x2={ox} y2={oy} stroke={ORANGE} strokeDasharray="5 3" strokeWidth="2" />
     <Halo x={ox} y={24} fill={ORANGE} size={12} bold>对称轴 μ = {mu}</Halo>
     <Halo x={ox} y={oy + 17} fill={ORANGE} size={12} bold>{mu}</Halo>
     <Halo x={mapX(-1)} y={oy + 17} fill={MUTED} size={11}>{mu - sigma}</Halo>
     <Halo x={mapX(1)} y={oy + 17} fill={MUTED} size={11}>{mu + sigma}</Halo>
     <Pill x={256} y={92} text={`阴影 P(Z>${mu}) = ?`} bg="#fff" fg={TEAL} w={122} />
     <Halo x="180" y="205" fill={MUTED} size={11}>曲线下总面积为 1，均值 μ 将曲线左右完全平分</Halo>
    </Frame>
   )
 },
 expectVal: params => {
   const x1 = num(params, 'x1', 1), x2 = num(params, 'x2', 3)
   const p1 = str(params, 'p1', '1/4'), p2 = str(params, 'p2', '3/4')
   const w1 = num(params, 'w1', 1), w2 = num(params, 'w2', 3)
   const r1 = 16 + (w1 / (w1 + w2)) * 20
   const r2 = 16 + (w2 / (w1 + w2)) * 20
   const lx = 96, rx = 264, barY = 122
   return (
    <Frame label={`随机变量 X 取 ${x1}(概率${p1}) 与 ${x2}(概率${p2}) 的重心期望示意图`}>
     <line x1="48" y1={barY} x2="312" y2={barY} stroke={INK} strokeWidth="4" strokeLinecap="round" />
     <circle cx={lx} cy={barY - r1 - 4} r={r1} fill={BLUE_BG} stroke={BLUE} strokeWidth="2.4" />
     <Halo x={lx} y={barY - r1} fill={BLUE} size={12.5} bold>{p1}</Halo>
     <circle cx={rx} cy={barY - r2 - 4} r={r2} fill={ORANGE_BG} stroke={ORANGE} strokeWidth="2.4" />
     <Halo x={rx} y={barY - r2} fill={ORANGE} size={12.5} bold>{p2}</Halo>
     <Halo x={lx} y={barY + 22} fill={BLUE} size={13} bold>X = {x1}</Halo>
     <Halo x={rx} y={barY + 22} fill={ORANGE} size={13} bold>X = {x2}</Halo>
     <polygon points="180,126 168,150 192,150" fill={TEAL_BG} stroke={TEAL} strokeWidth="2" strokeDasharray="3 2" />
     <Pill x={180} y={172} text="重心 E(X) = ?" bg={TEAL_BG} fg={TEAL} w={106} />
     <Halo x="180" y="203" fill={MUTED} size={11}>期望就像杠杆重心：E(X) = x₁p₁ + x₂p₂，偏向概率更大的一侧</Halo>
    </Frame>
   )
 },
} satisfies Record<string, QuizDrawing>
