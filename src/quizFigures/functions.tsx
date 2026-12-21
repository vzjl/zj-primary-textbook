import type {QuizDrawing} from './types'
import { TEAL, TEAL_BG, BLUE, BLUE_BG, ORANGE, ORANGE_BG, PURPLE, PURPLE_BG, INK, MUTED, AXIS, num, str, Frame, Halo, Arrow, Axes, Pill, polyline } from './drawing'

export const functions = {
 rise: params => {
   const shift = num(params, 'shift', 2)
   const hideVertexX = num(params, 'hideVertexX', 0)
   const ox = hideVertexX ? 286 : 236, oy = 68, sy = 22
   const vx = -shift
   const vpx = hideVertexX ? 156 : 148
   const sx = hideVertexX ? 34 : (ox - vpx) / shift
   const mapX = (x: number) => vpx + (x - vx) * sx
   const mapY = (y: number) => oy - y * sy
   const xLeft = vx - Math.min(2.3, (vpx - 30) / sx)
   const xRight = vx + Math.min(2.3, (330 - vpx) / sx)
   const ptsAdj = polyline(x => -((x + shift) ** 2), xLeft, xRight, mapX, mapY, 120, -5.6, 1)
   return (
    <Frame label={`开口向下的抛物线 y=-(x+${shift})² 图像与区间示意图`}>
     {!hideVertexX && <rect x="24" y="22" width={ox - 24} height="164" fill={TEAL_BG} opacity=".65" />}
     <Axes ox={ox} oy={oy} x1={24} x2={336} y1={22} y2={192} />
     <polyline points={ptsAdj} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <circle cx={vpx} cy={oy} r="5" fill={ORANGE} />
     <line x1={vpx} y1={oy} x2={vpx} y2="188" stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.5" />
     <Halo x={vpx} y={oy - 14} fill={ORANGE} size={12} bold>{hideVertexX ? '最高点 x = ?' : `顶点 (${vx}, 0)`}</Halo>
     <Halo x={ox + 12} y={oy + 15} fill={MUTED} size={11.5}>0</Halo>
     {!hideVertexX && <Pill x={84} y={39} text="考察区间 x < 0" bg="#fff" fg={TEAL} w={106} />}
     <Halo x={hideVertexX ? 276 : 288} y="140" fill={BLUE} size={12} bold>{`y = −(x + ${shift})²`}</Halo>
     <Arrow x1={76} y1={174} x2={156} y2={174} color={TEAL} width={2} />
     <Halo x={116} y={166} fill={TEAL} size={11}>从左往右观察高度</Halo>
    </Frame>
   )
 },
 sign: params => {
   const bound = num(params, 'bound', 2)
   const upper = num(params, 'upper', 1)
   const strict = num(params, 'strict', 1)
   const mapX = (v: number) => 56 + ((v + bound + 1.5) / (upper + bound + 3)) * 248
   const ux = mapX(upper), zx = mapX(0)
   return (
    <Frame label={`数轴条件示意：−x ${strict ? '<' : '≤'} ${bound} 且 x ≤ ${upper}`}>
     <rect x="26" y="20" width="308" height="44" rx="10" fill={ORANGE_BG} stroke={ORANGE} strokeOpacity=".3" />
     <Halo x="180" y="38" fill={ORANGE} size={12} bold>条件①：{`−x ${strict ? '<' : '≤'} ${bound}`}（两边乘 −1，不等号方向如何变？）</Halo>
     <Halo x="180" y="55" fill={MUTED} size={11}>提示：数轴以 0 为镜子翻折，左右大小顺序会颠倒</Halo>
     <Arrow x1={26} y1={124} x2={334} y2={124} color={AXIS} width={2} />
     <line x1={zx} y1={118} x2={zx} y2={130} stroke={INK} strokeWidth="1.6" />
     <Halo x={zx} y={146} fill={INK} size={12}>0</Halo>
     <line x1={ux} y1={118} x2={ux} y2={130} stroke={TEAL} strokeWidth="2" />
     <Halo x={ux} y={146} fill={TEAL} size={12} bold>{upper}</Halo>
     <line x1={38} y1={100} x2={ux} y2={100} stroke={TEAL} strokeWidth="3.5" />
     <line x1={ux} y1={100} x2={ux} y2={124} stroke={TEAL} strokeDasharray="3 3" strokeWidth="1.6" />
     <circle cx={ux} cy={100} r="5" fill={TEAL} />
     <Halo x={(38 + ux) / 2} y={88} fill={TEAL} size={12} bold>条件②：x ≤ {upper}（实心点）</Halo>
     <Pill x={180} y={184} text="先翻转条件①，再与条件②取公共部分 = ?" bg={BLUE_BG} fg={BLUE} w={278} />
    </Frame>
   )
 },
 line: params => {
   const x0 = num(params, 'x0', 3), y0 = num(params, 'y0', 1), k = num(params, 'k', 2)
   const targetX = num(params, 'targetX', 0)
   const ox = 86, oy = 148
   const px = (x: number) => ox + x * 48
   const py = (y: number) => oy - y * 24
   const p0x = px(x0), p0y = py(y0)
   if (targetX > x0) {
    const dx = targetX - x0
    const p1x = px(targetX), p1y = py(y0 + Math.min(3.4, k * dx * 0.45))
    return (
     <Frame label={`过点 (${x0},${y0})、斜率为 ${k} 的直线在 x=${targetX} 处高度示意图`}>
      <Axes ox={ox} oy={oy} x1={26} x2={334} y1={18} y2={192} />
      <line x1={p0x - 36} y1={p0y + 26} x2={p1x + 36} y2={p1y - 26} stroke={TEAL} strokeWidth="2.6" />
      <line x1={p0x} y1={p0y} x2={p1x} y2={p0y} stroke={BLUE} strokeDasharray="5 3" strokeWidth="2" />
      <line x1={p1x} y1={p0y} x2={p1x} y2={p1y} stroke={ORANGE} strokeDasharray="5 3" strokeWidth="2" />
      <circle cx={p0x} cy={p0y} r="5" fill={TEAL} />
      <circle cx={p1x} cy={p1y} r="5" fill={ORANGE} />
      <Halo x={p0x - 6} y={p0y - 12} fill={TEAL} size={12} bold>({x0}, {y0})</Halo>
      <Halo x={(p0x + p1x) / 2} y={p0y + 17} fill={BLUE} size={12} bold>向右 Δx = {dx}</Halo>
      <Halo x={p1x + 42} y={(p0y + p1y) / 2 + 4} fill={ORANGE} size={12} bold>Δy = k·Δx</Halo>
      <Halo x={p1x} y={p1y - 13} fill={ORANGE} size={12.5} bold>({targetX}, ?)</Halo>
      <Pill x={274} y={42} text={`斜率 k = ${k}`} bg={TEAL_BG} fg={TEAL} w={90} />
      <Halo x="180" y="205" fill={MUTED} size={11}>每向右走 1 格，高度上升 k；走 {dx} 格，高度变化 {dx}×k</Halo>
     </Frame>
    )
   }
   const x1 = x0 + 1, p1x = px(x1), p1y = py(y0 + k)
   return (
    <Frame label={`斜率为 ${k}、过点 (${x0},${y0}) 的直线点斜式示意图`}>
     <Axes ox={ox} oy={oy} x1={26} x2={334} y1={18} y2={192} />
     <line x1={ox - 12} y1={oy + 36} x2={p1x + 30} y2={p1y - 30} stroke={TEAL} strokeWidth="2.6" />
     <line x1={p0x} y1={p0y} x2={p1x} y2={p0y} stroke={BLUE} strokeDasharray="4 3" strokeWidth="2" />
     <line x1={p1x} y1={p0y} x2={p1x} y2={p1y} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="2" />
     <circle cx={p0x} cy={p0y} r="5" fill={TEAL} />
     <circle cx={ox} cy={oy + 27} r="4.5" fill="#fff" stroke={ORANGE} strokeWidth="2.2" />
     <Halo x={p0x - 24} y={p0y - 10} fill={TEAL} size={12.5} bold>P({x0}, {y0})</Halo>
     <Halo x={(p0x + p1x) / 2} y={p0y + 16} fill={BLUE} size={11.5} bold>右 1</Halo>
     <Halo x={p1x + 22} y={(p0y + p1y) / 2 + 4} fill={ORANGE} size={11.5} bold>上 {k}</Halo>
     <Halo x={ox - 26} y={oy + 31} fill={ORANGE} size={12} bold>(0, ?)</Halo>
     <Pill x={270} y={40} text={`斜率 k = ${k}`} bg={TEAL_BG} fg={TEAL} w={90} />
     <Halo x="180" y="205" fill={MUTED} size={11}>点斜式：y − y₀ = k(x − x₀)，代入检验点 P 必在直线上</Halo>
    </Frame>
   )
 },
 parabola: params => {
   const axis = str(params, 'axis', 'y')
   const twoP = num(params, 'twoP', 12)
   if (axis === 'x') {
    const ox = 112, oy = 110
    const pts = Array.from({length: 101}, (_, i) => {
     const t = (i - 50) / 50 * 78
     const x = ox + (t * t) / 48
     return `${x.toFixed(1)},${(oy - t).toFixed(1)}`
    }).join(' ')
    return (
     <Frame label={`向右开口抛物线 y²=${twoP}x 的焦点与准线示意图`}>
      <Axes ox={ox} oy={oy} x1={26} x2={334} y1={18} y2={196} />
      <line x1={ox - 34} y1={24} x2={ox - 34} y2={194} stroke={BLUE} strokeDasharray="5 4" strokeWidth="2" />
      <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.8" />
      <circle cx={ox + 34} cy={oy} r="5" fill={ORANGE} />
      <Halo x={ox + 36} y={oy - 13} fill={ORANGE} size={12} bold>焦点 F(p/2, 0)</Halo>
      <Halo x={ox - 56} y={56} fill={BLUE} size={11.5}>准线</Halo>
      <Halo x={ox - 56} y={72} fill={BLUE} size={11}>x = −p/2</Halo>
      <Pill x={274} y={40} text={`y² = ${twoP}x`} bg={TEAL_BG} fg={TEAL} w={100} />
      <Halo x="274" y="64" fill={MUTED} size={11.5}>对照 y² = 2px</Halo>
      <Halo x="274" y="82" fill={ORANGE} size={12} bold>2p = {twoP} → p/2 = ?</Halo>
     </Frame>
    )
   }
   const ox = 164, oy = 148
   const pts = Array.from({length: 101}, (_, i) => {
    const t = (i - 50) / 50 * 102
    const y = oy - (t * t) / 86
    return `${(ox + t).toFixed(1)},${y.toFixed(1)}`
   }).join(' ')
   return (
    <Frame label={`向上开口抛物线 x²=${twoP}y 的焦点与准线示意图`}>
     <Axes ox={ox} oy={oy} x1={26} x2={334} y1={16} y2={198} />
     <line x1={48} y1={oy + 30} x2={280} y2={oy + 30} stroke={BLUE} strokeDasharray="5 4" strokeWidth="2" />
     <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.8" />
     <circle cx={ox} cy={oy - 32} r="5" fill={ORANGE} />
     <Halo x={ox + 48} y={oy - 28} fill={ORANGE} size={12} bold>F(0, p/2) = ?</Halo>
     <Halo x={68} y={oy + 24} fill={BLUE} size={11}>准线 y = −p/2</Halo>
     <Pill x={286} y={40} text={`x² = ${twoP}y`} bg={TEAL_BG} fg={TEAL} w={98} />
     <Halo x="286" y="64" fill={MUTED} size={11.5}>无平方的是 y</Halo>
     <Halo x="286" y="82" fill={ORANGE} size={12} bold>2p = {twoP} → p/2 = ?</Halo>
    </Frame>
   )
 },
 quadIneq: params => {
   const center = num(params, 'center', 2)
   const mode = str(params, 'mode', 'band')
   const ox = 180, oy = 172
   if (mode === 'interval') {
    const l = num(params, 'l', center - 1), r = num(params, 'r', center + 2)
    const mapX = (x: number) => ox + (x - center) * 44
    const mapY = (y: number) => oy - y * 28
    const pts = polyline(x => (x - center) ** 2, center - 2.3, center + 2.3, mapX, mapY, 100, -1, 5.2)
    const ptsSeg = polyline(x => (x - center) ** 2, l, r, mapX, mapY, 60, -1, 5.2)
    return (
     <Frame label={`二次函数 y=(x-${center})² 在闭区间 [${l}, ${r}] 上的图像示意图`}>
      <rect x={mapX(l)} y="22" width={mapX(r) - mapX(l)} height={oy - 22} fill={TEAL_BG} opacity=".7" />
      <Arrow x1={26} y1={oy} x2={334} y2={oy} color={AXIS} width={1.6} />
      <line x1={mapX(center)} y1={22} x2={mapX(center)} y2={oy + 6} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.5" />
      <polyline points={pts} fill="none" stroke="#b6c9c2" strokeWidth="2" />
      <polyline points={ptsSeg} fill="none" stroke={TEAL} strokeWidth="3.2" />
      <circle cx={mapX(center)} cy={oy} r="4.5" fill={ORANGE} />
      <circle cx={mapX(l)} cy={mapY((l - center) ** 2)} r="4.5" fill={BLUE} />
      <circle cx={mapX(r)} cy={mapY((r - center) ** 2)} r="5" fill={ORANGE} />
      <Halo x={mapX(l)} y={oy + 17} fill={BLUE} size={12} bold>{l}</Halo>
      <Halo x={mapX(center)} y={oy + 17} fill={ORANGE} size={12} bold>顶点 {center}</Halo>
      <Halo x={mapX(r)} y={oy + 17} fill={ORANGE} size={12} bold>{r}</Halo>
      <Halo x={mapX(r) + 22} y={mapY((r - center) ** 2) - 10} fill={ORANGE} size={12} bold>最高点 = ?</Halo>
      <Halo x="180" y="205" fill={MUTED} size={11}>离对称轴 x = {center} 越远的端点，开口向上时函数值越高</Halo>
     </Frame>
    )
   }
   const mapX = (x: number) => ox + (x - center) * 44
   const mapY = (y: number) => oy - y * 26
   const pts = polyline(x => (x - center) ** 2, center - 2.35, center + 2.35, mapX, mapY, 120, -0.5, 5.5)
   return (
    <Frame label={`抛物线 y=(x-${center})² 与高度带 1≤y≤4 示意图`}>
     <rect x="30" y={mapY(4)} width="300" height={mapY(1) - mapY(4)} fill={TEAL_BG} opacity=".8" />
     <line x1="30" y1={mapY(4)} x2="330" y2={mapY(4)} stroke={TEAL} strokeDasharray="5 3" strokeWidth="1.6" />
     <line x1="30" y1={mapY(1)} x2="330" y2={mapY(1)} stroke={TEAL} strokeDasharray="5 3" strokeWidth="1.6" />
     <Arrow x1={26} y1={oy} x2={334} y2={oy} color={AXIS} width={1.6} />
     <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <circle cx={mapX(center)} cy={oy} r="4.5" fill={ORANGE} />
     <Halo x={mapX(center)} y={oy + 17} fill={ORANGE} size={12} bold>顶点 x = {center}</Halo>
     <Halo x="56" y={mapY(4) - 6} fill={TEAL} size={11.5} bold>y = 4</Halo>
     <Halo x="56" y={mapY(1) - 6} fill={TEAL} size={11.5} bold>y = 1</Halo>
     <Pill x={282} y={(mapY(1) + mapY(4)) / 2} text="目标带 1≤y≤4" bg="#fff" fg={TEAL} w={98} />
     <Halo x="180" y="205" fill={MUTED} size={11}>{`把选项代入 y = (x−${center})²，看哪一个点正好落在绿色高度带内`}</Halo>
    </Frame>
   )
 },
 derivMono: params => {
   const mode = str(params, 'mode', 'sign')
   if (mode === 'vertex') {
    const n = num(params, 'n', 2)
    const ox = 180, oy = 148
    const pts = polyline(x => x * x - 1.4, -2.1, 2.1, x => ox + x * 52, y => oy - y * 28, 100)
    return (
     <Frame label={`二次函数 f(x)=x²-${2 * n}x 在最低点水平切线示意图`}>
      <Axes ox={66} oy={oy} x1={26} x2={334} y1={18} y2={192} />
      <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
      <line x1={ox - 54} y1={oy + 39} x2={ox + 54} y2={oy + 39} stroke={ORANGE} strokeWidth="2.2" strokeDasharray="5 3" />
      <circle cx={ox} cy={oy + 39} r="5" fill={ORANGE} />
      <Halo x={ox} y={oy + 27} fill={ORANGE} size={12} bold>切线水平：f′(x) = 0</Halo>
      <Halo x={ox} y={oy + 56} fill={ORANGE} size={12} bold>转折点 x = ?</Halo>
      <Pill x={270} y={40} text={`f(x) = x² − ${2 * n}x`} bg={BLUE_BG} fg={BLUE} w={118} />
     </Frame>
    )
   }
   const r1 = num(params, 'r1', -1), r2 = num(params, 'r2', 2)
   const ox = 152, oy = 114
   const mapX = (x: number) => ox + x * 46
   const mapY = (y: number) => oy - y * 22
   const pts = polyline(x => (x - r2) * (x - r1), -2.2, 3.2, mapX, mapY, 120, -3.5, 4.2)
   return (
    <Frame label={`导函数 f'(x)=(x-${r2})(x+${-r1}) 的正负符号示意图`}>
     <rect x={mapX(r1)} y={oy} width={mapX(r2) - mapX(r1)} height="64" fill={ORANGE_BG} opacity=".75" />
     <Axes ox={ox} oy={oy} x1={24} x2={336} y1={18} y2={192} xl="x" yl="f′(x)" />
     <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <circle cx={mapX(r1)} cy={oy} r="4.8" fill={ORANGE} />
     <circle cx={mapX(r2)} cy={oy} r="4.8" fill={ORANGE} />
     <Halo x={mapX(r1) - 10} y={oy + 17} fill={INK} size={12} bold>{r1}</Halo>
     <Halo x={mapX(r2) + 10} y={oy + 17} fill={INK} size={12} bold>{r2}</Halo>
     <Halo x={66} y={70} fill={TEAL} size={12} bold>f′(x) &gt; 0</Halo>
     <Halo x={294} y={70} fill={TEAL} size={12} bold>f′(x) &gt; 0</Halo>
     <Halo x={(mapX(r1) + mapX(r2)) / 2} y={oy + 42} fill={ORANGE} size={12} bold>f′(x) &lt; 0</Halo>
     <Halo x="180" y="204" fill={MUTED} size={11}>注意：图中画的是导函数 f′(x) 的正负号，原函数单调性由它决定</Halo>
    </Frame>
   )
 },
 expMono: params => {
   const mode = str(params, 'mode', 'log')
   if (mode === 'exp') {
    const n = num(params, 'n', 2), m = num(params, 'm', 4)
    const ox = 84, oy = 166
    const mapX = (x: number) => ox + x * 36
    const mapY = (y: number) => oy - y * 92
    const pts = polyline(x => 0.5 ** (x * 0.45), -0.6, 6.2, mapX, mapY, 100, 0, 1.55)
    const x1 = mapX(n * 0.72), y1 = mapY(0.5 ** (n * 0.72 * 0.45))
    const x2 = mapX(m * 0.72), y2 = mapY(0.5 ** (m * 0.72 * 0.45))
    return (
     <Frame label={`底数 0.5 的指数曲线 y=0.5^x 比较 ${n} 与 ${m} 次方示意图`}>
      <Axes ox={ox} oy={oy} x1={26} x2={334} y1={18} y2={192} />
      <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.8" />
      <line x1={x1} y1={oy} x2={x1} y2={y1} stroke={BLUE} strokeDasharray="4 3" strokeWidth="1.8" />
      <line x1={x2} y1={oy} x2={x2} y2={y2} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.8" />
      <circle cx={x1} cy={y1} r="4.8" fill={BLUE} />
      <circle cx={x2} cy={y2} r="4.8" fill={ORANGE} />
      <Halo x={x1} y={oy + 16} fill={BLUE} size={12} bold>{n}</Halo>
      <Halo x={x2} y={oy + 16} fill={ORANGE} size={12} bold>{m}</Halo>
      <Pill x={264} y={42} text="y = 0.5ˣ（底数 < 1）" bg={TEAL_BG} fg={TEAL} w={132} />
      <Halo x="180" y="205" fill={MUTED} size={11}>观察曲线从左往右是上升还是下降：哪个点更高？</Halo>
     </Frame>
    )
   }
   const ox = 64, oy = 96
   const mapX = (x: number) => ox + x * 46
   const mapY = (y: number) => oy - y * 36
   const pts = polyline(x => Math.log(x) / Math.log(0.5), 0.22, 5.4, mapX, mapY, 120, -2.6, 2.2)
   const x3 = mapX(3), y3 = mapY(Math.log(3) / Math.log(0.5))
   return (
    <Frame label="对数函数 y=log_{0.5} x 的单调递减曲线与 x=3 参照点示意图">
     <rect x="24" y="18" width={ox - 24} height="168" fill="#f1f4f6" />
     <Halo x="44" y="102" fill={MUTED} size={10.5}>x≤0</Halo>
     <Halo x="44" y="118" fill={MUTED} size={10.5}>无意义</Halo>
     <Axes ox={ox} oy={oy} x1={24} x2={336} y1={18} y2={190} />
     <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <line x1={ox} y1={y3} x2={x3} y2={y3} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.8" />
     <line x1={x3} y1={oy} x2={x3} y2={y3} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.8" />
     <circle cx={mapX(1)} cy={oy} r="4" fill={TEAL} />
     <circle cx={x3} cy={y3} r="5" fill={ORANGE} />
     <Halo x={mapX(1) + 4} y={oy - 11} fill={TEAL} size={11.5}>(1, 0)</Halo>
     <Halo x={x3} y={oy - 10} fill={ORANGE} size={12} bold>x = 3</Halo>
     <Halo x={x3 + 48} y={y3 + 4} fill={ORANGE} size={11.5}>高度 log₀.₅ 3</Halo>
     <Pill x={260} y={40} text="y = log₀.₅ x（递减）" bg={BLUE_BG} fg={BLUE} w={132} />
     <Halo x="180" y="204" fill={MUTED} size={11}>要让高度 log₀.₅ m 高于点 x=3，横坐标 m 应在 3 的哪一侧且满足什么限制？</Halo>
    </Frame>
   )
 },
 expBridge: params => {
   const mode = str(params, 'mode', 'trio')
   if (mode === 'zeroExp') {
    const n = num(params, 'n', 2)
    const ox = 156, oy = 160
    const mapX = (u: number) => ox + u * 44
    const mapY = (y: number) => oy - y * 34
    const pts = polyline(u => 2 ** u, -2.5, 2.0, mapX, mapY, 100, 0, 4.2)
    return (
     <Frame label={`当 t=${n} 时指数 t-${n}=0，曲线 y=2^u 过定点 (0,1) 引导图`}>
      <Axes ox={ox} oy={oy} x1={26} x2={334} y1={20} y2={192} xl={`u = t−${n}`} yl="x = 2ᵘ" />
      <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.8" />
      <circle cx={ox} cy={mapY(1)} r="5.5" fill={ORANGE} />
      <Halo x={ox + 44} y={mapY(1) - 10} fill={ORANGE} size={12.5} bold>u = 0 → (0, 1)</Halo>
      <Pill x={264} y={44} text={`t = ${n} ⇒ 指数 t−${n} = 0`} bg={PURPLE_BG} fg={PURPLE} w={154} />
      <Halo x="180" y="205" fill={MUTED} size={11}>任何非零底数的 0 次幂都等于 1，曲线 y=aᵘ 恒过 (0, 1)</Halo>
     </Frame>
    )
   }
   return (
    <Frame label="用 0 和 1 两条分界线将 a=3^0.2、b=0.5²、c=ln 0.5 分层比较的错因引导图">
     <rect x="24" y="22" width="312" height="50" rx="8" fill={TEAL_BG} opacity=".75" />
     <rect x="24" y="78" width="312" height="50" rx="8" fill={BLUE_BG} opacity=".75" />
     <rect x="24" y="134" width="312" height="50" rx="8" fill={ORANGE_BG} opacity=".75" />
     <line x1="24" y1="75" x2="336" y2="75" stroke={TEAL} strokeDasharray="6 3" strokeWidth="2" />
     <line x1="24" y1="131" x2="336" y2="131" stroke={ORANGE} strokeDasharray="6 3" strokeWidth="2" />
     <Pill x={300} y={75} text="分界线 1" bg="#fff" fg={TEAL} w={66} />
     <Pill x={300} y={131} text="分界线 0" bg="#fff" fg={ORANGE} w={66} />
     <circle cx="48" cy="47" r="6" fill={TEAL} />
     <Halo x="64" y="51" anchor="start" fill={TEAL} size={12} bold>a = 3⁰.² &gt; 3⁰ = 1（在 1 上方）</Halo>
     <circle cx="48" cy="103" r="6" fill={BLUE} />
     <Halo x="64" y="107" anchor="start" fill={BLUE} size={12} bold>b = 0.5² = 0.25（在 0 与 1 之间）</Halo>
     <circle cx="48" cy="159" r="6" fill={ORANGE} />
     <Halo x="64" y="163" anchor="start" fill={ORANGE} size={12} bold>c = ln 0.5 &lt; ln 1 = 0（在 0 下方）</Halo>
     <Halo x="180" y="203" fill={PURPLE} size={11.5} bold>三者分别落在 3 个不同楼层，自上而下直接排出大小！</Halo>
    </Frame>
   )
 },
 compFunc: params => {
   const mode = str(params, 'mode', 'lnQuad')
   if (mode === 'linear') {
    const m = num(params, 'm', 4)
    return (
     <Frame label={`内层 u=-x+${m} 递减、外层 y=u²(u>0) 递增的同增异减引导图`}>
      <rect x="20" y="24" width="144" height="146" rx="11" fill={ORANGE_BG} opacity=".55" stroke={ORANGE} strokeOpacity=".3" />
      <rect x="196" y="24" width="144" height="146" rx="11" fill={TEAL_BG} opacity=".55" stroke={TEAL} strokeOpacity=".3" />
      <Halo x="92" y="44" fill={ORANGE} size={12} bold>① 内层 u = −x + {m}</Halo>
      <Arrow x1={48} y1={72} x2={136} y2={132} color={ORANGE} width={3} />
      <Halo x="92" y="154" fill={INK} size={11.5} bold>x 增大 → u 减小 ↓</Halo>
      <Arrow x1={168} y1={96} x2={192} y2={96} color={PURPLE} width={2.4} />
      <Halo x="268" y="44" fill={TEAL} size={12} bold>② 外层 y = u² (u&gt;0)</Halo>
      <Arrow x1={222} y1={132} x2={312} y2={72} color={TEAL} width={3} />
      <Halo x="268" y="154" fill={INK} size={11.5} bold>u 减小 → y 跟着减小 ↓</Halo>
      <Halo x="180" y="198" fill={PURPLE} size={12} bold>同增异减：一减一增（方向相反）⇒ 复合函数整体递减</Halo>
     </Frame>
    )
   }
   const ox1 = 88, oy1 = 148
   const mapX1 = (x: number) => ox1 + x * 28, mapY1 = (u: number) => oy1 - u * 18
   const quadAll = polyline(x => 4 - x * x, -2, 2, mapX1, mapY1, 80)
   const quadR = polyline(x => 4 - x * x, 0, 2, mapX1, mapY1, 40)
   const ox2 = 224, oy2 = 128
   const lnPts = polyline(u => Math.log(u), 0.25, 4, u => ox2 + u * 26, y => oy2 - y * 28, 70)
   return (
    <Frame label="复合函数 y=ln(4-x²) 在 (0,2) 上内减外增的错因引导图">
     <rect x="18" y="20" width="146" height="154" rx="11" fill="#fff" stroke="#d8e4e0" />
     <rect x="196" y="20" width="146" height="154" rx="11" fill="#fff" stroke="#d8e4e0" />
     <Halo x="91" y="38" fill={ORANGE} size={11.5} bold>① 内层 u = 4 − x²</Halo>
     <line x1="28" y1={oy1} x2="154" y2={oy1} stroke={AXIS} strokeWidth="1.2" />
     <line x1={ox1} y1={52} x2={ox1} y2={160} stroke={AXIS} strokeWidth="1.2" />
     <polyline points={quadAll} fill="none" stroke="#c0d0ca" strokeWidth="2" />
     <polyline points={quadR} fill="none" stroke={ORANGE} strokeWidth="3.2" />
     <Arrow x1={ox1 + 10} y1={mapY1(3.7)} x2={ox1 + 42} y2={mapY1(1.3)} color={ORANGE} width={2.2} />
     <Halo x={ox1} y={oy1 + 14} fill={MUTED} size={10.5}>0</Halo>
     <Halo x={mapX1(2)} y={oy1 + 14} fill={ORANGE} size={10.5} bold>2</Halo>
     <Halo x="91" y="168" fill={ORANGE} size={11} bold>(0,2) 内 x↑ ⇒ u 下降 ↓</Halo>
     <Arrow x1={168} y1={96} x2={192} y2={96} color={PURPLE} width={2.4} />
     <Halo x="269" y="38" fill={TEAL} size={11.5} bold>② 外层 y = ln u</Halo>
     <line x1="208" y1={oy2} x2="334" y2={oy2} stroke={AXIS} strokeWidth="1.2" />
     <line x1={ox2} y1={52} x2={ox2} y2={160} stroke={AXIS} strokeWidth="1.2" />
     <polyline points={lnPts} fill="none" stroke={TEAL} strokeWidth="3" />
     <Arrow x1={ox2 + 78} y1={oy2 - 30} x2={ox2 + 30} y2={oy2 - 5} color={TEAL} width={2} dash="3 2" />
     <Halo x="269" y="168" fill={TEAL} size={11} bold>ln 递增：u↓ ⇒ y 跟着↓</Halo>
     <Halo x="180" y="200" fill={PURPLE} size={12} bold>内层递减 ↓ + 外层递增 ↑（异减）→ 看清合成方向再选！</Halo>
    </Frame>
   )
 },
 commonTan: params => {
   const coeff = num(params, 'coeff', 1)
   const ox = 148, oy = 148
   const mapX = (x: number) => ox + x * 46
   const mapY = (y: number) => oy - y * 24
   const curvePts = polyline(x => Math.exp(x) + coeff * x, -1.6, 1.35, mapX, mapY, 90, -1.8, 5.2)
   const tanPts = polyline(x => 1 + (1 + coeff) * x, -1.1, 1.2, mapX, mapY, 40, -1.8, 5.2)
   return (
    <Frame label={`曲线 y=eˣ+${coeff === 1 ? '' : coeff}x 在 (0,1) 处两项导数叠加引导图`}>
     <Axes ox={ox} oy={oy} x1={22} x2={228} y1={18} y2={192} />
     <polyline points={curvePts} fill="none" stroke={BLUE} strokeWidth="2.6" />
     <polyline points={tanPts} fill="none" stroke={ORANGE} strokeWidth="2.4" strokeDasharray="5 3" />
     <circle cx={ox} cy={mapY(1)} r="5" fill={ORANGE} />
     <Halo x={ox - 28} y={mapY(1) - 8} fill={ORANGE} size={12} bold>(0, 1)</Halo>
     <rect x="234" y="24" width="114" height="156" rx="11" fill={PURPLE_BG} stroke={PURPLE} strokeOpacity=".25" />
     <Halo x="291" y="46" fill={PURPLE} size={12} bold>导数拆开相加</Halo>
     <Halo x="291" y="72" fill={TEAL} size={11.5} bold>(eˣ)′ = eˣ</Halo>
     <Halo x="291" y="92" fill={INK} size={11.5}>代 x=0 ⇒ e⁰ = 1</Halo>
     <line x1="250" y1="104" x2="332" y2="104" stroke="#d5cce8" />
     <Halo x="291" y="124" fill={BLUE} size={11.5} bold>({coeff === 1 ? 'x' : `${coeff}x`})′ = {coeff}</Halo>
     <Halo x="291" y="144" fill={INK} size={11.5}>别漏掉线性项！</Halo>
     <Pill x={291} y={168} text={`合斜率 = 1 + ${coeff}`} bg="#fff" fg={ORANGE} w={98} />
     <Halo x="125" y="205" fill={MUTED} size={11}>切点横坐标是 x = 0，不是 1</Halo>
    </Frame>
   )
 },
 derivParam: params => {
   const mode = str(params, 'mode', 'cap')
   const ox = 54, oy = 164
   const mapX = (x: number) => ox + x * 46
   const mapY = (y: number) => oy - y * 240
   const pts = polyline(x => Math.log(x) / x, 0.72, 5.8, mapX, mapY, 120, -0.18, 0.5)
   const peakX = mapX(Math.E), peakY = mapY(1 / Math.E)
   if (mode === 'peakTangent') {
    return (
     <Frame label="曲线 g(x)=(ln x)/x 在极大值点 x=e 处水平切线引导图">
      <Axes ox={ox} oy={oy} x1={24} x2={334} y1={18} y2={192} />
      <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
      <line x1={peakX - 66} y1={peakY} x2={peakX + 66} y2={peakY} stroke={ORANGE} strokeWidth="2.6" />
      <circle cx={peakX} cy={peakY} r="5.5" fill={ORANGE} />
      <line x1={peakX} y1={peakY} x2={peakX} y2={oy} stroke={ORANGE} strokeDasharray="4 3" strokeWidth="1.5" />
      <Halo x={peakX} y={oy + 16} fill={ORANGE} size={12} bold>x = e</Halo>
      <Pill x={peakX + 34} y={peakY - 22} text="山峰最高点：切线水平 ⇒ g′(e) = ?" bg={ORANGE_BG} fg={ORANGE} w={196} />
     </Frame>
    )
   }
   const lowY = peakY + 34, highY = peakY - 22
   return (
    <Frame label="恒成立 a≥g(x) 必须压住曲线最高点的错因引导图">
     <Axes ox={ox} oy={oy} x1={24} x2={334} y1={18} y2={192} />
     <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <line x1="36" y1={highY} x2="326" y2={highY} stroke={TEAL} strokeWidth="2.6" />
     <line x1="36" y1={lowY} x2="326" y2={lowY} stroke={ORANGE} strokeWidth="2.2" strokeDasharray="6 4" />
     <circle cx={peakX} cy={peakY} r="5" fill={PURPLE} />
     <Halo x={262} y={highY - 8} fill={TEAL} size={12} bold>✓ y = a 压住最高峰（恒成立）</Halo>
     <Halo x={262} y={lowY + 15} fill={ORANGE} size={11.5} bold>✕ 低于峰顶：中间冲出红线！</Halo>
     <Halo x={peakX - 24} y={peakY - 4} fill={PURPLE} size={11.5} bold>最大值</Halo>
     <Halo x="180" y="205" fill={PURPLE} size={11.5} bold>想让水平线全程在曲线上方，只需高于 g(x) 的最大值</Halo>
    </Frame>
   )
 },
 funcZero: params => {
   const aVal = num(params, 'aVal', 0)
   const ox = 152, oy = 108
   const mapX = (x: number) => ox + x * 46
   const mapY = (y: number) => oy - y * 22
   const pts = polyline(x => x ** 3 - 3 * x, -2.2, 2.22, mapX, mapY, 140, -4.1, 4.1)
   const yMax = mapY(2), yMin = mapY(-2)
   if (aVal > 2) {
    const xHit = 2.1045, yHit = xHit ** 3 - 3 * xHit
    const ya = mapY(yHit)
    return (
     <Frame label={`三次函数 y=x³-3x 与水平线 y=${aVal} 仅有 1 个交点的引导图`}>
      <Axes ox={ox} oy={oy} x1={24} x2={334} y1={16} y2={194} />
      <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
      <line x1="32" y1={yMax} x2="320" y2={yMax} stroke={AXIS} strokeDasharray="4 3" strokeWidth="1.5" />
      <line x1="32" y1={ya} x2="320" y2={ya} stroke={ORANGE} strokeWidth="2.6" />
      <circle cx={mapX(-1)} cy={yMax} r="4.5" fill={TEAL} />
      <circle cx={mapX(xHit)} cy={ya} r="5.5" fill={ORANGE} />
      <Halo x={mapX(-1) - 18} y={yMax - 9} fill={TEAL} size={11.5} bold>极大值 2</Halo>
      <Pill x={256} y={ya - 15} text={`y = ${aVal} > 2（仅 1 个交点）`} bg={ORANGE_BG} fg={ORANGE} w={154} />
      <Halo x="180" y="206" fill={PURPLE} size={11.5} bold>水平线高过峰顶 2，只穿过右侧一支曲线</Halo>
     </Frame>
    )
   }
   const yMid = mapY(0.5)
   return (
    <Frame label="y=x³-3x 与水平线 y=a 交点数随极值 ±2 变化的错因引导图">
     <rect x="28" y={yMax} width="224" height={yMin - yMax} fill={TEAL_BG} opacity=".65" />
     <Axes ox={ox} oy={oy} x1={24} x2={266} y1={16} y2={194} />
     <polyline points={pts} fill="none" stroke={BLUE} strokeWidth="2.8" />
     <line x1="28" y1={yMax} x2="254" y2={yMax} stroke={ORANGE} strokeDasharray="5 3" strokeWidth="1.6" />
     <line x1="28" y1={yMin} x2="254" y2={yMin} stroke={ORANGE} strokeDasharray="5 3" strokeWidth="1.6" />
     <line x1="28" y1={yMid} x2="254" y2={yMid} stroke={TEAL} strokeWidth="2.4" />
     {[-1.64, -0.17, 1.81].map((rx, i) => <circle key={i} cx={mapX(rx)} cy={yMid} r="4.8" fill={TEAL} />)}
     <circle cx={mapX(-1)} cy={yMax} r="4.5" fill={ORANGE} />
     <circle cx={mapX(1)} cy={yMin} r="4.5" fill={ORANGE} />
     <Halo x={mapX(-1) - 10} y={yMax - 9} fill={ORANGE} size={11} bold>峰顶 2</Halo>
     <Halo x={mapX(1) + 10} y={yMin + 15} fill={ORANGE} size={11} bold>谷底 −2</Halo>
     <rect x="262" y="26" width="88" height="152" rx="10" fill={PURPLE_BG} stroke={PURPLE} strokeOpacity=".25" />
     <Halo x="306" y="48" fill={MUTED} size={11} bold>a &gt; 2：1 根</Halo>
     <Halo x="306" y="72" fill={ORANGE} size={11} bold>a = 2：2 根</Halo>
     <Halo x="306" y="106" fill={TEAL} size={11.5} bold>−2&lt;a&lt;2</Halo>
     <Halo x="306" y="123" fill={TEAL} size={11.5} bold>3 个交点！</Halo>
     <Halo x="306" y="152" fill={ORANGE} size={11} bold>a = −2：2 根</Halo>
     <Halo x="306" y="172" fill={MUTED} size={11} bold>a &lt; −2：1 根</Halo>
     <Halo x="145" y="205" fill={PURPLE} size={11} bold>数清绿色带内的 3 个绿点，再重选范围</Halo>
    </Frame>
   )
 },
 expCross: params => {
   const left = num(params, 'left', 4.7), right = num(params, 'right', 9.3)
   const lx = 128, rx = 232, y = 114
   return (
    <Frame label={`数轴上 t<${left} 与 t>${right} 两段区间无重叠的错因引导图`}>
     <Arrow x1={26} y1={y} x2={334} y2={y} color={AXIS} width={2} />
     <rect x={lx} y="56" width={rx - lx} height="76" rx="8" fill="#f3f5f7" stroke="#cfdce0" strokeDasharray="4 3" />
     <line x1="36" y1={y - 26} x2={lx} y2={y - 26} stroke={BLUE} strokeWidth="3.8" />
     <line x1={lx} y1={y - 26} x2={lx} y2={y} stroke={BLUE} strokeDasharray="3 3" strokeWidth="1.6" />
     <circle cx={lx} cy={y - 26} r="5" fill="#fff" stroke={BLUE} strokeWidth="2.4" />
     <line x1={rx} y1={y - 26} x2="324" y2={y - 26} stroke={ORANGE} strokeWidth="3.8" />
     <line x1={rx} y1={y - 26} x2={rx} y2={y} stroke={ORANGE} strokeDasharray="3 3" strokeWidth="1.6" />
     <circle cx={rx} cy={y - 26} r="5" fill="#fff" stroke={ORANGE} strokeWidth="2.4" />
     <Halo x={lx} y={y + 20} fill={BLUE} size={12.5} bold>{left}</Halo>
     <Halo x={rx} y={y + 20} fill={ORANGE} size={12.5} bold>{right}</Halo>
     <Halo x="78" y={y - 38} fill={BLUE} size={12} bold>甲：t &lt; {left}</Halo>
     <Halo x="282" y={y - 38} fill={ORANGE} size={12} bold>乙：t &gt; {right}</Halo>
     <Halo x="180" y="96" fill={PURPLE} size={12} bold>空白隔离带</Halo>
     <Halo x="180" y="114" fill={MUTED} size={11}>交集为空 ∅</Halo>
     <Halo x="180" y="198" fill={PURPLE} size={11.5} bold>两段朝相反方向延伸、互不碰头，没有任何数能同时满足！</Halo>
    </Frame>
   )
 },
} satisfies Record<string, QuizDrawing>
