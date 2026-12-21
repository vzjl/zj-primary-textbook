import type {RecallFactory} from './types'

export const geometry: Record<string, RecallFactory> = {
 coordinates: ({n,m}) => [`位移 (−${n}，3) 和 (${n}，${m}) 首尾相接，合位移有多长？`,3+m,'横向抵消，竖向直接相加。',{figures:{stem:{kind:'quiz',id:'coordinates',params:{dx1:-n,dy1:3,dx2:n,dy2:m}}}}],
 basis: ({n,m,a,b}) => [`向量 a、b 不共线，ma＋2b＝${n}a＋kb。求 m＋k。`,n+2,'分别比较 a 和 b 的系数，再相加。'],
 wind: ({n}) => [`视风为 (−${n+3}，2)，船速为 (${n}，2)。视风＝真风−船速。求真风的横分量。`,-3,'真风等于两支箭头相加，横分量只加第一列。'],
 special: ({n,a}) => [`直角三角形中一个锐角为 30°，斜边长 ${a}，30° 对边多长？`,n,'对边长度是斜边长度乘 sin 30°。'],
 pyramid: ({n,b}) => [`△ABC 的 AB＝${b}，BC＝${4*n}，AC＝${5*n}。为证明后续平行关系，先判断 ∠ABC 是多少度？`,90,'把 AB、BC 的平方加起来与 AC² 比较，用勾股定理的逆定理。'],
 parabola: ({n}) => [`抛物线 y²＝${4*n}x 的焦点横坐标为多少？`,n,'先把系数除以 2 得 p，再除以 2 得焦点横坐标。',{figures:{stem:{kind:'quiz',id:'parabola',params:{axis:'x',twoP:4*n}}}}],
 hinge: ({n}) => [`从 C 向 AB 作高，垂足 H 在 AB 内。AB＝${4*n}，BH＝${n}，CH＝${4*n}。求 AC。`,5*n,'先求 AH＝AB−BH，再用 AH 和 CH 的平方和开方。',{figures:{stem:{kind:'quiz',id:'hinge',params:{ab:4*n,bh:n,ch:4*n}}}}],
 midpoint: ({m}) => [`三角形的两边中点相连，所得线段长 ${m}，第三边长多少？`,2*m,'第三边是中位线的两倍。'],
 cone: ({n,a}) => [`等高且底面半径相同的圆锥和圆柱侧面积相等。若高为 ${n}，圆锥的母线长多少？`,a,'两个侧面积除以 πr，留下母线长等于两倍高。'],
 axes: ({n,a,b}) => [`椭圆半长轴为 ${5*n}，半短轴为 ${4*n}，两焦点相距多少？`,6*n,'a²−b² 得到 c²，开方再乘 2 才是两点距离。',{figures:{stem:{kind:'quiz',id:'axes',params:{a:5*n,b:4*n,c:0,askFocal:1}}}}],
 focus26: ({n,a}) => [`横放的标准椭圆半焦距为 ${n}，离心率 1/2。求 y² 下的分母。`,3*n*n,'先求 a＝2c，分母是 a²−c²。'],
 point24: ({n,a,b}) => [`横放的标准椭圆过 (0，2) 和 (${b}，1)。求 a²。`,12*n*n,'纵坐标项为 1/4，横坐标的平方除以 3/4 就是 a²。'],
 corner25: ({n,a,b}) => [`横放的标准椭圆 a²＝4b²，下顶点和右顶点的距离平方为 ${5*n}。求 a²。`,4*n,'a² 和 b² 的和占 5 份，其中 4 份是 a²。'],
 hyper: ({n}) => [`双曲线虚轴长是实轴长的 ${n} 倍，离心率的平方是多少？`,1+n*n,'把轴长比平方，再加 1。'],
 standard: ({n,m,a,b}) => [`双曲线 ${n}x²−${m}y²＝1。求 b²/a²。`,n/m,'两个系数的倒数才是 a² 和 b²。'],
 vecCoord: ({n,m}) => [`空间直角坐标系中，点 (${n}，0，${m}) 到原点的距离平方是多少？`,n*n+m*m,'各坐标平方相加即可。'],
 lineConic: ({n,a}) => [`将 y＝x＋${n} 代入 x²＋y²＝20 整理成 ax²＋bx＋c＝0，x² 前的系数 a 是多少？`,2,'x² 加上展开后的 x²，合并得 2x²。'],
 vecNormal: ({n}) => [`两平面法向量点积绝对值为 ${n}，模长乘积为 ${2*n}，二面角余弦绝对值是多少？`,0.5,`用点积绝对值除以模长乘积：${n}÷${2*n}＝0.5。`],
 vietaChord: ({n,m}) => [`方程 x²−${m}x＋${n}＝0 有两实根，求 (x₁＋x₂)²−4x₁x₂ 的值。`,m*m-4*n,`由韦达定理 x₁＋x₂＝${m}，x₁x₂＝${n}，代入得 ${m*m-4*n}。`,{figures:{onWrong:{kind:'quiz',id:'vietaChord',params:{mode:'delta',sum:m,prod:n}}}}],
 doubleAngle: ({n}) => [`已知 cos α＝1/${n}，用二倍角公式 cos 2α＝2cos²α−1 求 cos 2α。`,2/(n*n)-1,`代入得 2×(1/${n*n})−1＝${2-n*n}/${n*n}。`],
}
