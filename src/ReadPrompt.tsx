import {useState} from 'react'
import {Text} from './ui'
const words:Record<string,[string,string]>={
 median:['中位数','先从小到大排队。奇数个数据取最中间的一个，偶数个数据取中间两数的平均值。'],
 mean:['平均数','先把所有数据相加，再除以数据的个数。它和按位置找到的中位数可能不一样。'],
 set:['{　}','大括号把集合里的元素放在一起。顺序无关，重复出现也只算一个。'],
 meet:['A ∩ B','读作 A 交 B。只保留 A 和 B 里都有的元素。'],
 condition:['x | …','集合里的竖线读作“使得”。如 {x | x＞1} 表示所有比 1 大的数。'],
 complement:['全集 U','先确定这次能考虑哪些数。A 的补集只从 U 中找，已经在 A 里的不要。'],
 positive:['正整数','从 1 开始，一个一个向后数。小数、负数、0 都不在这里。'],
 range:['＜、≤','左边小于右边时用 ＜。多一横的 ≤ 表示也允许相等。'],
 interval:['[a，b]','从 a 到 b 的所有实数。方括号含端点，圆括号不含端点，两边分别看。'],
 zero:['≠','读作不等于。例如 x≠0 表示 x 不能取 0。'],
 square:['x²、x³','x² 读作 x 的平方，等于 x×x。x³ 是三个 x 相乘。负数代入时加括号。'],
 root:['√','根号表示取非负平方根。√9＝3，因为 3×3＝9。'],
 root2:['2√3','前面的 2 表示乘 2。只有 3 在根号里面。'],
 frac:['分数线','上面是分子，下面是分母。整条线表示上面除以下面。分母不能等于 0。'],
 disc:['判别式 Δ','一元二次方程 ax²＋bx＋c＝0 中，Δ＝b²−4ac。Δ＞0 有两不同实根，Δ＝0 有一重根，Δ＜0 无实根。'],
 coord3:['(x, y, z)','空间直角坐标系里，依次表示沿 x 轴、y 轴、z 轴的坐标。底面上的点 z＝0。'],
 expv:['E(X)','随机变量的数学期望（均值），等于每个取值乘以对应概率再全部相加。'],
 chi2:['χ² 与 α','χ² 衡量数据偏离“无关假设”的程度；α 是小概率标准，χ²≥临界值就拒绝无关假设。'],
 normv:['法向量 n','垂直于平面的非零向量。平面内任意向量与法向量的数量积都为 0。'],
 quant:['∀ 与 ∃','∀ 读作“任意 / 对所有”，∃ 读作“存在”。否定命题时 ∀ 与 ∃ 互换，且后面的结论取反。'],
 normd:['N(μ, σ²)','正态分布，μ 是均值（对称轴位置），σ 是标准差（决定曲线胖瘦），σ² 是方差。'],
 comb:['Aₙᵐ 与 Cₙᵐ','排列 Aₙᵐ 区分先后顺序，组合 Cₙᵐ 不区分顺序，Cₙᵐ＝Aₙᵐ÷m!。'],
 prob:['P(A)','P 表示概率，A 是你关心的事情。0 表示概率为零，1 表示概率为百分之百。'],
 given:['P(A | B)','竖线右边是已知条件，先只保留 B 发生的情况。再看其中有多少也发生 A。'],
 whole:['估计值','用这份样本里的比例，近似说明更大人群中的概率。样本变化，估计也可能变。'],
 stop:['恰好、至多','恰好 3 次就必须是 3 次。至多 3 次表示不能超过 3 次，可以更早停。'],
 rv:['X、P(X＝k)','大写 X 表示随结果变化的数，比如总共投几次。P(X＝k) 表示恰好投 k 次的概率。'],
 independent:['相互独立','知道前面的结果不会改变后一次投中的概率。沿同一条先后发生的路径，把各步概率相乘。'],
 complex:['i','虚数单位 i 的平方是 −1。若写作 2i，就是 2 乘 i。'],
 imag:['a＋bi','a、b 是实数，a 是实部，b 是虚部。看到单独的 i 时，前面省略了系数 1。'],
 conjugate:['共轭','在复数 z 的上方画横线表示它的共轭。实部原样保留，虚部取相反数。'],
 length:['|z|','复数 z 的模，也就是它对应的点到原点的距离，结果不能是负数。'],
 coord:['(x，y)','作为点的坐标，第一个数管左右，第二个管上下。作为向量坐标，表示两个方向的位移。'],
 opposite:['相反向量','大小相同，方向相反。把两个坐标都变成相反数就得到它。'],
 vec:['向量 a','课本常在字母上方加箭头。2a 表示同方向走两倍长度，−a 表示反向走相同长度。'],
 base:['不共线','两支非零箭头放到同一个起点时，不落在同一条直线上。也就是说其中一个不能由另一个只靠伸缩或反向得到。'],
 f:['f(x)','读作 f 在 x 处的函数值。把 x 当作输入，f(x) 是输出。'],
 period:['周期 T','每次把输入增加 T，函数值就重复一次。这里的 T 是一个非零常数。'],
 even:['偶函数','输入变成相反数，输出不变。图像沿纵轴对折能重合。'],
 max:['顶点','抛物线由升到降或由降到升的转折点。顶点横坐标说明转折发生在哪里。'],
 sub:['aₙ','读作数列 a 的第 n 项。右下角是位置，n 从 1 开始。naₙ 是 n 乘这一项。'],
 sum:['Sₙ 与 aₙ','Sₙ 表示从第 1 项加到第 n 项的总和；aₙ 只表示第 n 个位置单独那一项。当 n≥2 时 aₙ＝Sₙ−Sₙ₋₁，n＝1 时直接算 a₁＝S₁。'],
 next:['aₙ₊₁','下标整个是 n＋1，表示下一项。写作 aₙ＋1 时，才是当前数值加 1。'],
 diff:['公差 d','等差数列里，后一项减前一项总得到同一个数。这个数也可以是负数或零。'],
 ratio:['公比 q','等比数列里，后一项除以前一项得到同一个非零数。每向后走一步，就乘一次 q。'],
 log:['log₂ x','2 的几次方等于 x？小 2 是底数，x 叫真数，必须大于 0。'],
 e:['e、ln','e 是约等于 2.71828 的常数。ln x 问的是 e 的几次方等于 x，只允许 x＞0。'],
 mono:['底数与单调性','底数 a＞1 时，指数函数 aˣ 与对数函数 logₐx 都严格递增；0＜a＜1 时两者都严格递减。'],
 logop:['对数运算律','对正数 M、N：logₐ(MN)＝logₐM＋logₐN，logₐ(M/N)＝logₐM−logₐN，logₐ(Mᵏ)＝k logₐM。'],
 slope:['斜率 k','水平前进 1 时，直线在竖直方向变化的量。正值上升，负值下降。竖直线没有斜率。'],
 derivative:['f′(x)','右上方一撇表示导数。在可导的点，它告诉你曲线在该点的切线斜率。'],
 tangent:['相切','在这道题里，两条图像在切点处既有相同的高度，也有相同的斜率。'],
 pi:['π 与弧度','π 是圆周长和直径的比，约为 3.14159。量角时 π 弧度对应 180°。'],
 sin:['sin、cos、tan','锐角所在的直角三角形里，正弦＝对边÷斜边，余弦＝邻边÷斜边，正切＝对边÷邻边。邻边指紧靠该角的直角边。'],
 tri:['△、∠','△ABC 读作三角形 ABC。∠ABC 的顶点看中间的字母 B，角的两边是 BA 和 BC。'],
 edge:['AB、AB²','在长度计算中，AB 指 A 到 B 的距离。AB² 是这段距离的平方。'],
 apex:['A₁、C₁','读作 A 一、C 一。右下角是点名的一部分。C 和 C₁ 是不同的点。'],
 parallel:['∥','读作平行。两直线平行要求在同一平面内且没有交点。直线与平面平行要求它们没有公共点。'],
 plane:['平面 PBC','由不在同一直线上的 P、B、C 三点确定的平面。图里只涂出一小块，实际向四周无限延伸。'],
 perp:['⊥','读作垂直。线与线垂直表示所成的角为 90°。一条线垂直于一个平面时，它与面内每一条直线都垂直。'],
 solid:['r、h、l','r 表示底面圆半径，h 是垂直于底面的高，l 是圆锥顶点连到底面圆周的斜线段长度。'],
 ellipse:['a、b、c','横放的标准椭圆中，a 是半长轴，b 是半短轴，c 是中心到一个焦点的距离。焦距是 2c。'],
 ecc:['离心率 e','用半焦距 c 除以 a，得到比值 e。这里 e 表示曲线的离心率，与自然对数里的常数 e 含义不同。'],
 hyp:['实轴和虚轴','横向标准双曲线中，实轴连着两顶点，长 2a。虚轴垂直它，长 2b，两个端点都不在曲线上。'],
 para:['p₁、p₂','p 表示焦点到准线的距离。下标只用来区分两条抛物线的参数。'],
 focus:['焦点 F','抛物线上的每个点到这个固定点的距离，都等于它到准线的垂直距离。']
}
const groups:Record<string,string>={
 negative:'square range',common:'frac',balance:'coord square',expand:'square',factor:'square',sets:'set meet',subset:'condition square meet range',complement:'positive set complement',fraction:'frac prob',dataTable:'given whole frac',classicProb:'prob frac',median:'median mean',complex:'complex imag',mirror:'conjugate length',squareI:'complex imag square',divideI:'complex frac zero',coordinates:'coord root',basis:'vec base',wind:'coord opposite vec',vector:'vec perp coord',input:'f interval',period:'period even interval',rise:'max range',sign:'range interval',sequence:'sub diff',power:'sub ratio',cancel:'sub next frac',rec:'sub next diff',ratio:'sub ratio',sumDiff:'sub sum',seqSum:'sub sum diff ratio',vecCoord:'coord3 perp',derivMono:'derivative range',lineConic:'ellipse disc',expectVal:'rv expv frac',chiSquare:'chi2 given whole',derivExt:'derivative max interval',vecNormal:'coord3 normv perp',vietaChord:'ellipse disc slope',compFunc:'f e mono interval',seqSplit:'sub sum frac',seqShift:'sub sum ratio',derivParam:'derivative e max range',conicFixed:'ellipse slope coord',funcZero:'derivative max range',logicUse:'quant range set',quadIneq:'range interval max',amgm:'root range',normalDist:'normd prob',counting:'comb prob',doubleAngle:'sin pi',commonTan:'derivative tangent e',circumSphere:'coord3 edge solid',chance:'stop independent prob',stop:'stop rv independent',root:'square root root2',trig:'pi sin meet',hinge:'tri sin edge',cosine:'tri sin edge',twice:'tri sin edge',radian:'pi frac',special:'tri sin root',midpoint:'tri apex parallel',parallel:'apex parallel plane',normal:'plane perp',pyramid:'plane perp parallel edge',cone:'solid root pi',axes:'ellipse ecc',focus26:'ellipse ecc square',point24:'ellipse coord ecc',corner25:'ellipse edge ecc',hyper:'hyp ecc root',standard:'hyp ecc frac',parabola:'para focus coord',line:'slope coord',natural:'e log',domain:'e frac range',expMono:'e mono log',logOps:'e logop log',expBridge:'e mono log',expCross:'e mono logop range',rate:'derivative tangent e',reverse:'tangent slope e',log:'log',tangent:'derivative slope tangent'
}
export function ReadPrompt({id}:{id:string}){
 const [index,go]=useState(0)
 const tokens=groups[id]?.split(' ')
 if(!groups[id])return null
 return <details className="readprompt"><summary>题目里的符号怎么读？</summary>
 <div className="tools">{tokens.map((key,j)=><button key={key} aria-pressed={j===index} onClick={()=>go(j)}>{words[key][0]}</button>)}</div>
 <p className="explain"><Text text={words[tokens[index]][1]}/></p></details>
}
