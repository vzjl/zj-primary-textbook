import {useState} from 'react'
import {foundations} from './foundations'
// One prerequisite question after an error. No automatic placement.
type Probe=[string,[string,string],number,string,string,string]
const probes:Record<string,Probe>={
 group:['“从合唱队抽一人”，没有参加合唱的同学有没有可能被抽到？',['有','没有'],1,'先框住合唱队，再看里面的女生。','范围由“从谁里面抽”决定。看看涂色部分占谁的几分之几。','fraction'],
 strict:['写着“严格小于 4”，能取 4 吗？',['不能','能'],0,'回原题看看有几个端点，分别判断能不能取到。','等号必须写出来才包含边界。先试一遍名单筛选。','subset'],
 length:['直角边是 3 和 4，斜边的平方是多少？',['7','25'],1,'对，最后求边长时还要开平方。','勾股定理相加的是两个平方。先看面积变成边长的过程。','root'],
 imag:['i² 是多少？',['−1','1'],0,'这一步没问题。再看一次括号里的交叉项和系数。','虚数单位满足 i²＝−1。先用乘 i 的转动图确认。','complex'],
 input:['若 f(x)＝2x＋1，求 f(3) 时用 3 替换谁？',['f','x'],1,'现在找原题允许代入的那段区间。','f 是名字，x 是输入。试着拖动输入点。','input'],
 n:['从第 1 项到第 5 项，跨过几道间隔？',['4','5'],0,'数对了步数，再看每一步做加法还是乘法。','把项号写下来，只数相邻两项之间的空隙。','sequence'],
 sum:['符号 S₃ 表示的是哪一个量？',['第 3 项单独的值','前 3 项加起来的总和'],1,'分清了总和与单项。要求第 3 项，就用 S₃ 减去 S₂。','Sₙ 是前 n 项之和，aₙ 才是第 n 项。先回到数列认识项号。','sequence'],
 part:['第一次保留一半，再从中保留一半。最后还剩全部的多少？',['1/2','1/4'],1,'回到投篮题，先写哪些球必须不中，最后一球有没有限制。','取剩余的一半，相当于在原来的比例上再乘 1/2。','fraction'],
 axes:['横放椭圆的两个焦点分别在 −2 和 2，半焦距 c 是几？',['2','4'],0,'距离已经读对。再辨认题目要的是半轴还是半轴的平方。','c 只量从中心到一个焦点的距离。','axes'],
 power:['2⁰ 是多少？',['0','1'],1,'再问一次，哪个指数能使 e 的幂等于 1？','2¹ 往回走一步要除以 2。先看负指数和零次幂。','power'],
 mono:['底数 a＝0.5 时，0.5² 和 0.5³ 哪个更大？',['0.5²','0.5³'],0,'底数在 0 到 1 之间时，指数越大反而越小。对数也同理。','算一算：0.25 与 0.125。底数小于 1 时函数递减。','power'],
 logop:['log₂(4×8) 等于下面哪一个？',['log₂4＋log₂8','log₂4×log₂8'],0,'真数相乘对应指数相加。再检查一次除法和提次方。','4 是 2²，8 是 2³，乘积 32 是 2⁵，指数是 2＋3。','log'],
 line:['直线 y＝3x＋5，x 每增加 1，y 增加多少？',['3','5'],0,'斜率读对了。再看切线是否经过指定的点。','代入 x＝0、1，比一比两个结果的差。','line'],
 right:['同一平面内，两条不同的线都与底边垂直，它们互相怎样？',['垂直','平行'],1,'在空间证明中还得确认两条线处在同一平面。','先在纸上作两条垂线，观察它们的方向。','pyramid'],
 angle:['半圈是 π 弧度，也是几度？',['180°','360°'],0,'把 180° 按分母分段，再看分子有几段。','一整圈才是 360°。回到圆周上走一遍。','radian'],
 ratio:['除以 1/3，相当于乘多少？',['1/3','3'],1,'先确认分式上下各是哪一项，再乘倒数。','1 里面有 3 个三分之一，所以 1÷(1/3)＝3。','fraction']
}
const ids:Record<string,string>={dataTable:'group',classicProb:'part',subset:'strict',complement:'strict',sign:'strict',wind:'length',mirror:'length',hinge:'length',cone:'length',coordinates:'length',squareI:'imag',divideI:'imag',period:'input',rise:'input',sequence:'n',power:'n',sumDiff:'sum',seqSum:'sum',chance:'part',point24:'axes',corner25:'axes',focus26:'axes',lineConic:'axes',natural:'power',domain:'power',expMono:'mono',logOps:'logop',expBridge:'mono',expCross:'logop',rate:'line',reverse:'line',derivMono:'line',derivExt:'line',expectVal:'part',chiSquare:'group',vecNormal:'right',vietaChord:'axes',compFunc:'mono',seqSplit:'sum',seqShift:'sum',derivParam:'line',conicFixed:'axes',funcZero:'line',logicUse:'strict',quadIneq:'strict',amgm:'length',normalDist:'part',counting:'part',doubleAngle:'angle',commonTan:'line',circumSphere:'length',pyramid:'right',vecCoord:'right',special:'angle',standard:'ratio',hyper:'ratio',cancel:'ratio'}
export function QuickDiagnosis({id,link}:{id:string;link:(id:string)=>void}){
 const [choice,pick]=useState(-1)
 const probe=probes[ids[id]]
 if(!probe)return null
 const [ask,options,ok,yes,no,target]=probe
 return <details className="probe"><summary>卡在哪儿？只检查一个小步骤</summary><p>{ask}</p>
 <div className="tools">{options.map((s,k)=><button key={k} onClick={()=>pick(k)} aria-pressed={choice===k}>{s}</button>)}</div>
 {choice>=0&&<><p className="explain">{choice===ok?yes:no}</p>
 {choice!==ok&&id!==target&&<button className="jump" onClick={()=>link(target)}>去看　{foundations[target]?.name||'复数乘 i'}</button>}</>}
 </details>
}
