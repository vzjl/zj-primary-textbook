import type {QuizDrawing} from './types'
import { TEAL, TEAL_BG, BLUE, BLUE_BG, ORANGE, ORANGE_BG, PURPLE, INK, MUTED, AXIS, GRID, num, str, Frame, Halo, Arrow, Axes, Pill, polyline } from './drawing'

export const basics = {
 complement: params => {
   const limit = num(params, 'limit', 7)
   const removed = str(params, 'removed', '2, 4')
   return (
    <Frame label={`全集为小于 ${limit} 的正整数，去掉集合 A={${removed}} 后的剩余区域示意图`}>
     <rect x="24" y="34" width="246" height="148" rx="14" fill={TEAL_BG} stroke={TEAL} strokeWidth="2" />
     <Halo x="147" y="24" fill={TEAL} size={12.5} bold>全集 U：小于 {limit} 的正整数（从 1 开始）</Halo>
     <ellipse cx="106" cy="112" rx="64" ry="44" fill="#fff" stroke={ORANGE} strokeWidth="2.2" />
     <Halo x="106" y="99" fill={ORANGE} size={12} bold>划掉集合 A</Halo>
     <Halo x="106" y="121" fill={INK} size={13} bold>{`{ ${removed} }`}</Halo>
     <Halo x="218" y="97" fill={TEAL} size={12.5} bold>剩余补集</Halo>
     <Halo x="218" y="118" fill={TEAL} size={12}>∁_U A</Halo>
     <Pill x={218} y={144} text="共 ? 个" bg="#fff" fg={TEAL} w={68} />
     <rect x="282" y="54" width="62" height="106" rx="10" fill="#f2f5f7" stroke="#cfdce0" strokeDasharray="4 3" />
     <Halo x="313" y="75" fill={MUTED} size={11} bold>全集外</Halo>
     <Halo x="313" y="102" fill={MUTED} size={12}>0 ✕</Halo>
     <Halo x="313" y="124" fill={MUTED} size={12}>{limit} ✕</Halo>
     <Halo x="313" y="148" fill={MUTED} size={10.5}>不含端点</Halo>
     <Halo x="180" y="201" fill={MUTED} size={11}>提示：先数清全集 U 共有几个正整数，再减去被划掉的个数</Halo>
    </Frame>
   )
 },
 coordinates: params => {
   const dx1 = num(params, 'dx1', -2), dy1 = num(params, 'dy1', 1)
   const dx2 = num(params, 'dx2', 2), dy2 = num(params, 'dy2', 2)
   const maxX = Math.max(Math.abs(dx1), Math.abs(dx1 + dx2), 2.5)
   const maxY = Math.max(Math.abs(dy1 + dy2), Math.abs(dy1), 3.5)
   const ox = 185, oy = 176
   const sx = 110 / maxX, sy = 128 / maxY
   const px = (x: number) => ox + x * sx
   const py = (y: number) => oy - y * sy
   const mX = px(dx1), mY = py(dy1)
   const eX = px(dx1 + dx2), eY = py(dy1 + dy2)
   return (
    <Frame label={`先走 (${dx1}, ${dy1}) 再走 (${dx2}, ${dy2}) 的首尾相接位移示意图`}>
     <Axes ox={ox} oy={oy} x1={26} x2={336} y1={22} y2={196} />
     <line x1={mX} y1={oy} x2={mX} y2={mY} stroke={GRID} strokeDasharray="4 3" strokeWidth="1.3" />
     <Arrow x1={ox} y1={oy} x2={mX} y2={mY} color={BLUE} width={2.8} />
     <Arrow x1={mX} y1={mY} x2={eX} y2={eY} color={TEAL} width={2.8} />
     <Arrow x1={ox} y1={oy} x2={eX} y2={eY} color={ORANGE} width={2.5} dash="5 4" />
     <circle cx={ox} cy={oy} r="4" fill={INK} />
     <circle cx={mX} cy={mY} r="4" fill={BLUE} />
     <circle cx={eX} cy={eY} r="4.5" fill={ORANGE} />
     <Halo x={ox + 16} y={oy + 15} fill={MUTED} size={11}>O(0,0)</Halo>
     <Halo x={(ox + mX) / 2 - 22} y={(oy + mY) / 2 + 16} fill={BLUE} size={12} bold>① ({dx1}, {dy1})</Halo>
     <Halo x={(mX + eX) / 2 - 28} y={(mY + eY) / 2 - 8} fill={TEAL} size={12} bold>② ({dx2}, {dy2})</Halo>
     <Pill x={eX + 66} y={(oy + eY) / 2} text="合位移长度 = ?" bg={ORANGE_BG} fg={ORANGE} w={104} />
     <Halo x="180" y="207" fill={MUTED} size={11}>两支箭头首尾相接：横向位移相加，竖向位移相加</Halo>
    </Frame>
   )
 },
 mirror: params => {
   const re = num(params, 're', -3), im = num(params, 'im', -4)
   const ox = 180, oy = 104
   const scale = Math.min(95 / Math.max(Math.abs(re), 3), 68 / Math.max(Math.abs(im), 4))
   const zx = ox + re * scale, zy = oy - im * scale
   const czY = oy + im * scale
   const fmtSign = im >= 0 ? `${re}+${im}i` : `${re}${im}i`
   return (
    <Frame label={`复数 z=${fmtSign} 在复平面上的位置、共轭翻折与模长示意图`}>
     <Axes ox={ox} oy={oy} x1={26} x2={334} y1={16} y2={194} xl="实轴 Re" yl="虚轴 Im" />
     <line x1={zx} y1={oy} x2={zx} y2={zy} stroke={BLUE} strokeDasharray="4 3" strokeWidth="1.5" />
     <line x1={ox} y1={zy} x2={zx} y2={zy} stroke={BLUE} strokeDasharray="4 3" strokeWidth="1.5" />
     <line x1={ox} y1={oy} x2={zx} y2={zy} stroke={ORANGE} strokeWidth="2.6" />
     <line x1={zx} y1={zy} x2={zx} y2={czY} stroke={PURPLE} strokeDasharray="5 4" strokeWidth="1.8" />
     <circle cx={zx} cy={zy} r="5" fill={BLUE} />
     <circle cx={zx} cy={czY} r="5" fill="#fff" stroke={PURPLE} strokeWidth="2.2" />
     <Halo x={zx} y={oy + (im < 0 ? -9 : 15)} fill={INK} size={11.5}>{re}</Halo>
     <Halo x={ox + (re < 0 ? 18 : -18)} y={zy + 4} fill={INK} size={11.5}>{im}</Halo>
     <Halo x={zx + (re < 0 ? -4 : 6)} y={zy + (im < 0 ? 18 : -12)} fill={BLUE} size={12} bold>z = {fmtSign}</Halo>
     <Halo x={zx + (re < 0 ? -4 : 6)} y={czY + (im < 0 ? -12 : 18)} fill={PURPLE} size={12} bold>共轭 z̄ = ?</Halo>
     <Halo x={(ox + zx) / 2 + (re < 0 ? 22 : -22)} y={(oy + zy) / 2 + (im < 0 ? 6 : -6)} fill={ORANGE} size={12} bold>|z| = ?</Halo>
     <Halo x="274" y="182" fill={MUTED} size={11}>关于实轴翻折：左右不变</Halo>
    </Frame>
   )
 },
 radian: params => {
   const numP = num(params, 'num', 4), den = num(params, 'den', 3)
   const cx = 148, cy = 108, r = 74
   const stepDeg = Math.round(180 / den)
   const totalTicks = den * 2
   const refAng = Math.PI / den
   return (
    <Frame label={`从正右方逆时针旋转 ${numP}π/${den} 的分格示意图`}>
     <circle cx={cx} cy={cy} r={r} fill="none" stroke="#c8d8d2" strokeWidth="2" />
     <line x1={cx - r - 18} y1={cy} x2={cx + r + 18} y2={cy} stroke={AXIS} strokeWidth="1.4" />
     <line x1={cx} y1={cy - r - 16} x2={cx} y2={cy + r + 16} stroke={AXIS} strokeWidth="1.4" />
     {Array.from({length: totalTicks}, (_, i) => {
      const a = i * Math.PI / den
      const x1 = cx + (r - 5) * Math.cos(a), y1 = cy - (r - 5) * Math.sin(a)
      const x2 = cx + (r + 5) * Math.cos(a), y2 = cy - (r + 5) * Math.sin(a)
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i === 0 || i === den ? ORANGE : BLUE} strokeWidth={i === 0 || i === den ? 2.4 : 1.7} />
     })}
     <path
      d={`M ${cx + r} ${cy} A ${r} ${r} 0 0 0 ${(cx + r * Math.cos(refAng)).toFixed(1)} ${(cy - r * Math.sin(refAng)).toFixed(1)}`}
      fill="none" stroke={TEAL} strokeWidth="4"
     />
     <Arrow x1={cx + r + 9} y1={cy - 6} x2={cx + r + 4} y2={cy - 28} color={TEAL} width={2} />
     <circle cx={cx + r} cy={cy} r="4.5" fill={ORANGE} />
     <Halo x={cx + r + 24} y={cy + 4} fill={ORANGE} size={11.5} bold>0° 起点</Halo>
     <Halo x={cx - r - 24} y={cy + 4} fill={INK} size={11.5} bold>π (180°)</Halo>
     <Halo x={cx + r * Math.cos(refAng / 2) + 18} y={cy - r * Math.sin(refAng / 2) - 8} fill={TEAL} size={11} bold>1 段 = {stepDeg}°</Halo>
     <rect x="242" y="42" width="104" height="122" rx="11" fill={TEAL_BG} stroke={TEAL} strokeOpacity=".25" />
     <Halo x="294" y="66" fill={TEAL} size={12} bold>半圈 π = 180°</Halo>
     <Halo x="294" y="90" fill={INK} size={11.5}>分成 {den} 等段</Halo>
     <Halo x="294" y="112" fill={INK} size={11.5}>每段 π/{den} = {stepDeg}°</Halo>
     <Halo x="294" y="138" fill={ORANGE} size={12} bold>逆时针走 {numP} 段</Halo>
     <Halo x="294" y="156" fill={ORANGE} size={11.5}>停在哪里？</Halo>
    </Frame>
   )
 },
 axes: params => {
   const a = num(params, 'a', 5)
   const b = num(params, 'b', 0)
   const c = num(params, 'c', 3)
   const askFocal = num(params, 'askFocal', 0)
   const ox = 180, oy = 110, rx = 122, ry = 70, fx = 86
   return (
    <Frame label="椭圆标准位置与半轴 a、b、c 构成的直角三角形示意图">
     <Axes ox={ox} oy={oy} x1={26} x2={334} y1={18} y2={194} />
     <ellipse cx={ox} cy={oy} rx={rx} ry={ry} fill="none" stroke={TEAL} strokeWidth="2.4" />
     <polygon points={`${ox},${oy} ${ox},${oy - ry} ${ox + fx},${oy}`} fill={ORANGE_BG} opacity=".8" stroke={ORANGE} strokeWidth="2.2" />
     <rect x={ox} y={oy - 11} width="11" height="11" fill="none" stroke={ORANGE} strokeWidth="1.6" />
     <circle cx={ox - fx} cy={oy} r="4.5" fill={BLUE} />
     <circle cx={ox + fx} cy={oy} r="4.5" fill={BLUE} />
     <circle cx={ox} cy={oy - ry} r="4.5" fill={ORANGE} />
     <Halo x={ox - fx} y={oy + 17} fill={BLUE} size={11.5} bold>F₁</Halo>
     <Halo x={ox + fx} y={oy + 17} fill={BLUE} size={11.5} bold>F₂</Halo>
     <Halo x={ox - 10} y={oy + 16} fill={MUTED} size={11.5}>O</Halo>
     <Halo x={ox - 24} y={oy - ry - 9} fill={ORANGE} size={11.5} bold>上顶点 B</Halo>
     <Halo x={ox + fx / 2 + 16} y={oy - ry / 2 - 6} fill={ORANGE} size={12.5} bold>a = {a}</Halo>
     <Halo x={ox - 24} y={oy - ry / 2 + 4} fill={TEAL} size={12.5} bold>{b ? `b = ${b}` : 'b = ?'}</Halo>
     <Halo x={ox + fx / 2} y={oy + 17} fill={BLUE} size={12} bold>{c ? `c = ${c}` : 'c = ?'}</Halo>
     {askFocal ? (
      <>
       <Arrow x1={ox - fx + 6} y1={oy + 34} x2={ox + fx - 6} y2={oy + 34} color={PURPLE} width={1.8} />
       <Halo x={ox} y={oy + 51} fill={PURPLE} size={12} bold>两焦点距离 2c = ?</Halo>
      </>
     ) : (
      <Halo x="180" y="204" fill={MUTED} size={11}>最高点到焦点距离恒为 a，直角三角形满足 b² + c² = a²</Halo>
     )}
    </Frame>
   )
 },
 unitEven: () => {
   const mkWave = (ox: number, sign: number) =>
    polyline(x => sign * Math.cos(x), -1.6, 1.9, x => ox + x * 36, y => 106 - y * 44, 70)
   return (
    <Frame label="偶函数 θ=90°(波峰下降) 与 θ=270°(波谷上升) 错因对比引导图">
     <rect x="18" y="20" width="154" height="156" rx="11" fill={ORANGE_BG} opacity=".45" stroke={ORANGE} strokeOpacity=".3" />
     <rect x="188" y="20" width="154" height="156" rx="11" fill={TEAL_BG} opacity=".5" stroke={TEAL} strokeOpacity=".3" />
     <Halo x="95" y="40" fill={ORANGE} size={11.5} bold>✕ θ = 90° ⇒ 2cos(ax)</Halo>
     <rect x="95" y="54" width="56" height="96" fill="#fff" opacity=".6" />
     <line x1="28" y1="106" x2="162" y2="106" stroke={AXIS} strokeWidth="1.2" />
     <line x1="95" y1="54" x2="95" y2="152" stroke={AXIS} strokeWidth="1.2" />
     <polyline points={mkWave(95, 1)} fill="none" stroke={ORANGE} strokeWidth="2.6" />
     <Arrow x1={102} y1={66} x2={132} y2={92} color={ORANGE} width={2.2} />
     <Halo x="95" y="168" fill={ORANGE} size={11} bold>(0, π/2) 内下降！</Halo>
     <Halo x="265" y="40" fill={TEAL} size={11.5} bold>✓ θ = 270° ⇒ −2cos(ax)</Halo>
     <rect x="265" y="54" width="56" height="96" fill="#fff" opacity=".6" />
     <line x1="198" y1="106" x2="332" y2="106" stroke={AXIS} strokeWidth="1.2" />
     <line x1="265" y1="54" x2="265" y2="152" stroke={AXIS} strokeWidth="1.2" />
     <polyline points={mkWave(265, -1)} fill="none" stroke={TEAL} strokeWidth="2.6" />
     <Arrow x1={272} y1={144} x2={302} y2={118} color={TEAL} width={2.2} />
     <Halo x="265" y="168" fill={TEAL} size={11} bold>(0, π/2) 内严格递增！</Halo>
     <Halo x="180" y="201" fill={PURPLE} size={11.5} bold>偶函数需在 x=0 处对称，但要向右递增必须从谷底起步！</Halo>
    </Frame>
   )
 },
 unitAddition: () => {
   return (
    <Frame label="和角与差角余弦份数对照：m=1-2=-1份，所求=1+2=+3份引导图">
     <rect x="24" y="24" width="312" height="44" rx="10" fill={BLUE_BG} stroke={BLUE} strokeOpacity=".25" />
     <Halo x="180" y="42" fill={BLUE} size={11} bold>设 u = cos α cos β，由 tan α tan β = 2 得 sin α sin β = 2u</Halo>
     <Halo x="180" y="59" fill={MUTED} size={11}>和角展开用减号，差角展开用加号</Halo>
     <Halo x="86" y="102" fill={ORANGE} size={12} bold>cos(α + β) = m</Halo>
     <rect x="156" y="86" width="52" height="24" rx="6" fill={BLUE_BG} stroke={BLUE} />
     <Halo x="182" y="102" fill={BLUE} size={11.5} bold>+1u</Halo>
     <Halo x="218" y="102" fill={ORANGE} size={13} bold>−</Halo>
     <rect x="228" y="86" width="76" height="24" rx="6" fill={ORANGE_BG} stroke={ORANGE} />
     <Halo x="266" y="102" fill={ORANGE} size={11.5} bold>2u ⇒ −1u</Halo>
     <Halo x="86" y="148" fill={TEAL} size={12} bold>cos(α − β) = ?</Halo>
     <rect x="156" y="132" width="52" height="24" rx="6" fill={BLUE_BG} stroke={BLUE} />
     <Halo x="182" y="148" fill={BLUE} size={11.5} bold>+1u</Halo>
     <Halo x="218" y="148" fill={TEAL} size={13} bold>+</Halo>
     <rect x="228" y="132" width="76" height="24" rx="6" fill={TEAL_BG} stroke={TEAL} />
     <Halo x="266" y="148" fill={TEAL} size={11.5} bold>2u ⇒ +3u</Halo>
     <Halo x="180" y="196" fill={PURPLE} size={12} bold>对照 −1u 与 +3u：符号相反，倍数别漏负号！</Halo>
    </Frame>
   )
 },
} satisfies Record<string, QuizDrawing>
