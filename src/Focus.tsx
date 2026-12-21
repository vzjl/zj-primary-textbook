import {storage} from './storage'
import {Citation,Enlarge,QuestionArt} from './Visual'
import {useState} from 'react'
import {Text} from './ui'
import {units} from './units'
import {ReadPrompt} from './ReadPrompt'
import {PaperCheck} from './PaperCheck'
import {numeric} from './Recall'
import {foundations} from './foundations'
import {Explore} from './Explore'
import {ExamWalkthrough} from './ExamWalkthrough'
import {MascotCard,personas,pickPersona} from './Mascot'
const teal='#057664',blue='#3264ad',red='#c6491a',gray='#93a9b5'
const {cos,sin,PI,sqrt,acos}=Math,deg=PI/180
const fmt=(x:number)=>Number(x.toFixed(3))
type Pt=[number,number]
const edge=(a:Pt,b:Pt,c=gray,dash=false)=><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={c===gray?1.4:3} strokeDasharray={dash?'5 4':undefined}/>
const mark=([x,y]:Pt,label:string,color=teal,dx=0,dy=-10)=><g><circle cx={x} cy={y} r={4} fill={color}/><text x={x+dx} y={y+dy} textAnchor="middle" fill={color} stroke="white" strokeWidth="3" paintOrder="stroke">{label}</text></g>
const setup:Record<string,[string,number,number,number,number]>={
 tancenter:['右移格数（每格 π/6）',0,3,1,0],cosine:['角 C',30,120,5,60],twice:['角 B',30,135,1,90],addition:['角 β',10,75,5,30],even:['相位 θ（度）',0,345,15,45],speed:['转动速度 |a|',1,5,1,1],extend:['倍数 t',.2,2,.1,1],tail:['次数 k',0,6,1,2],conditional:['已知前 k 次未中',0,3,1,1]}
function Figure({id,i}:{id:string;i:number}){
 const [label,min,max,step,init]=setup[id]
 const [v,set]=useState(init)
 let draw:React.ReactNode,word='',extra:React.ReactNode,formula=''
 if(id==='tancenter'){
 const h=i===2?v:0,px=(q:number)=>154+q*29
 const labelAt=(n:number)=>['0','π/6','π/3','π/2'][n]
 draw=<>{edge([8,106],[331,106])}{edge([154,10],[154,202])}
 {[-1,0,1].map(k=>{
 const z=h+6*k
 return <g key={k}>
 <polyline fill="none" stroke={teal} strokeWidth={2.4} points={Array.from({length:161},(_,j)=>{const u=(j-80)/80*2.46;return [px(z+u),106-27*Math.tan(u*PI/6)].join(',')}).join(' ')}/>
 {edge([px(z+3),7],[px(z+3),201],gray,true)}
 <circle cx={px(z)} cy="106" r="5" fill={blue}/>
 {i>0&&<circle cx={px(z+3)} cy="106" r="5" fill="white" stroke={red} strokeWidth="2"/>}
 </g>})}
 <text x="145" y="127">0</text>{h>0&&<text x={px(h)} y="88" textAnchor="middle" fill={blue}>{labelAt(h)}</text>}</>
 word=i===0?'蓝点是曲线穿过横轴的位置':i===1?'实心与空心相邻中心间隔 π/2':'整体右移 '+labelAt(h)
 formula=i<2?'$y=2\\tan x$':'$y=2\\tan(x-'+labelAt(h)+')$'
 }else if(id==='cosine'||id==='twice'){
 const first=id==='cosine',r=v*deg,s=first?4:2*sqrt(3),z=3,L=sqrt(s*s+z*z-2*s*z*cos(r))
 const O:Pt=[110,175],P:Pt=[110+45*s,175],A:Pt=[110+45*z*cos(r),175-45*z*sin(r)],H:Pt=[A[0],175]
 const aa=acos((z*z+L*L-s*s)/(2*z*L))/deg
 draw=<>{edge([14,175],[327,175])}{edge(O,A,teal)}{edge(O,P,teal)}{edge(P,A,red)}
 {first&&i>=1&&<>{edge(A,H,blue,true)}{edge([H[0]+9,175],[H[0]+9,166])}{edge([H[0]+9,166],[H[0],166])}{Math.abs(v-90)>6&&mark(H,'H',blue,0,18)}</>}
 {mark(A,'A',teal,4)}{mark(O,first?'C':'B',teal,0,19)}{mark(P,first?'B':'C',teal,0,19)}
 <path d={'M 136 175 A26 26 0 0 0 '+(110+26*cos(r))+' '+(175-26*sin(r))} fill="none" stroke={blue} strokeWidth={2}/><text x="11" y="23" fill={blue}>{first?'C':'B'} = {fmt(v)}°</text>
 {!first&&i===2&&mark([A[0]+14,A[1]+12],fmt(aa)+'°',red,30,5)}</>
 word=first?'示意 a=4，b=3，c ≈ '+fmt(L):'AC ≈ '+fmt(L)+(i===2?'　cos A ≈ '+fmt(cos(aa*deg)):'')
 if(first&&i>0)formula=i===1?'$c^2=(a-b\\cos C)^2+(b\\sin C)^2$':'$c^2=a^2+b^2-2ab\\cos C$'
 if(!first){extra=<button onClick={()=>set(acos(1/sqrt(3))/deg)}>原题角度</button>;formula=i===2?'$\\cos A=\\frac{AB^2+AC^2-BC^2}{2AB\\cdot AC}$':i?'$AC^2=AB^2+BC^2-2AB\\cdot BC\\cos B$':''}
 }else if(id==='addition'){
 const B=(i===0?1:-1)*v*deg,alpha=45*deg,O:Pt=[139,111],point=(u:number):Pt=>[139+90*cos(u),111-90*sin(u)]
 draw=<><circle cx="139" cy="111" r="90" fill="none" stroke={gray}/>{edge([25,111],[292,111])}{edge([139,10],[139,211])}{edge(O,point(alpha),teal)}{edge(O,point(B),blue)}{mark(point(alpha),'α = 45°',teal,0,-12)}{mark(point(B),i?'−β':'β',blue,20,5)}</>
 word='cos(α'+(i?'+':'−')+'β) ≈ '+fmt(cos(alpha-B))+'　tan α tan β ≈ '+fmt(Math.tan(v*deg))
 formula=i?'$\\cos(α+β)=\\cos α\\cos β-\\sin α\\sin β$':'$\\cos(α-β)=\\cos α\\cos β+\\sin α\\sin β$'
 if(i===2)extra=<button onClick={()=>set(Math.atan(2)/deg)}>让正切乘积等于 2</button>
 }else if(id==='even'||id==='speed'){
 const speed=id==='speed',f=(x:number)=>speed?-2*cos(v*x):2*sin(x+v*deg)
 const p=(x:number):Pt=>[165+x*48,102-f(x)*37]
 draw=<><rect x="165" y="16" width={24*PI} height="170" fill="#fef0d5"/>{edge([10,102],[324,102])}{edge([165,9],[165,184])}
 <polyline fill="none" stroke={teal} strokeWidth={2.3} points={Array.from({length:301},(_,j)=>p((j/150-1)*PI).join(',')).join(' ')}/>
 {edge([165+24*PI,16],[165+24*PI,187],gray,true)}
 <text x="160" y="206">0</text><text x="228" y="206">π/2</text>
 {speed?mark(p(2*PI/3),'',red):<>{mark(p(-PI/3),'',blue)}{mark(p(PI/3),'',red)}</>}</>
 word=speed?'第一次到顶 x=π'+(v===1?'':'/'+v)+(i===2?'　红点高度 '+fmt(f(2*PI/3)):''):'蓝点 f(−π/3) ≈ '+fmt(f(-PI/3))+'　红点 f(π/3) ≈ '+fmt(f(PI/3))
 formula=speed?'$f(x)=-2\\cos('+(v===1?'':v)+'x)$':'图中取 a=1。橙色区间对应 0 到 π/2。'
 }else if(id==='extend'){
 const p=(x:number,y:number):Pt=>[150+x*16.5,65-y*16.5],B=p(1,2*sqrt(2)),A=p(0,0),C=p(3,0),D=p(-v,-2*sqrt(2)*v),E=p(sqrt(2)-v,-2*sqrt(2)*v-2)
 draw=<>{edge([150,8],[150,209],gray,true)}{edge(A,C,teal)}{edge(B,A,teal)}{edge(B,C,blue)}{mark(A,'A',teal,-12,2)}{mark(B,'B')}{mark(C,'C')}
 {i>0&&<>{edge(A,D,teal,true)}{mark(D,'D',teal,-10,6)}</>}{i===2&&<>{edge(D,E,red)}{mark(E,'E',red,10,12)}{edge(C,E,blue,true)}</>}</>
 word=i===2?'E 的横坐标 ≈ '+fmt(sqrt(2)-v):'B=(1, 2√2)　C=(3, 0)'
 if(i===2)extra=<button onClick={()=>set(sqrt(2))}>对齐纵轴</button>
 formula='横纵两轴使用同一比例。虚线是纵轴。'
 }else{
 const tail=id==='tail',p=v===6?0:(2/3)**v
 draw=<>{[1,p,...(tail?[]:[p*4/9])].map((n,j)=><g key={j}><text x="15" y={28+j*68} fill={teal}>{['所有人','前 '+v+' 次没中','前 '+(v+2)+' 次没中'][j]}　{fmt(n*100)}%</text><rect x="15" y={38+68*j} width={310*n} height="19" rx="5" fill={[gray,blue,red][j]}/></g>)}</>
 word=tail?'P(X > '+v+') ≈ '+fmt(p):'橙条 ÷ 蓝条 = 4/9'
 }
 return <><svg viewBox="0 0 340 220" aria-label={label}>{draw}</svg><div className="readout">{word}</div>
 {formula&&<div className="derive"><Text text={formula}/></div>}
 {!(id==='extend'&&i===0||id==='tancenter'&&i<2)&&<><label>{label}　{fmt(v)}{['twice','addition','cosine'].includes(id)?'°':''}<input type="range" min={min} max={max} step={step} value={v} onChange={e=>set(+e.target.value)}/></label>
 <div className="tools"><button onClick={()=>set(init)}>复位</button>{extra}</div></>}</>
}
export const bands=['0～40','40～60','60～80','80～100','100～120']
const bridge:Record<string,string>={factor:'expand',parallel:'midpoint',ratio:'power',rec:'cancel',stop:'chance',vector:'coordinates',log:'power',complex:'coordinates',trig:'special',twice:'hinge',tangent:'line',piece:'sign'}
const steps:Record<string,string[]>={
 parallel:['找出 D 和 E 分别是哪两条线段的中点。','补出三角形的第三条边，写明中位线平行于它。','确认第三条边在目标面内，而 DE 不全在这个面内。'],
 rec:['等式两边的每一项都乘 n(n＋1)。','整理成 (n＋1)aₙ₊₁−naₙ＝1。','令 bₙ＝naₙ，则 bₙ₊₁−bₙ＝1，对每个正整数 n 都成立。'],
 complex:['把 i 分别乘进两项。','用 i²＝−1 替换，再读 i 前面的数。'],
 vector:['先算 b−4a＝(2，x−4)。','数量积为零，所以 4＋x(x−4)＝0。'],
 trig:['把三个角换成 210°、300° 和 225°。','依次取单位圆的纵坐标、横坐标、纵横坐标之比，再和 B 比较。'],
 median:['先排序，再找左右各有两个数据的那一个。'],
 ratio:['先算后四项和 68−4。','后四项是前四项各自走四步得到的，共同倍数为 q⁴。'],
 factor:['展开 (x−2)²，检查中间项的系数。'],
 tancenter:['未平移前中心横坐标为 kπ/2，其中 k 为任意整数。','平移后是 π/3+kπ/2。比较 k=0 和 k=−1。'],
 cosine:['将条件与 2ab cos C 对照。两边同除以 2ab，得到 cos C=√2/2。','C 是三角形内角，所以 C=45°，sin C=√2/2。','把这个正弦值代入 sin C=√2 cos B，得到 cos B=1/2。'],
 twice:['先找与 B 相对的 AC。AC²=3²+(2√3)²−2×3×2√3×√3/3=9。','长度取正，AC=3。现在换成角 A，对边是 BC。','cos A=(9+9−12)/(2×3×3)。'],
 area:['由角度和得 A=75°。用 45°+30° 的和角公式，sin75°=(√6+√2)/4。','写 a=k sin75°、b=k sin60°、c=k sin45°。别把 a 和另一个角配对。','面积 S=k² sin75° sin60° sin45°/2=k²(3+√3)/16。','令 S=3+√3，约去正数 3+√3，得 k²=16。'],
 extend:['DE 方向向右，所以位移是 (√2,−2)。','E 的横坐标 −t+√2=0，因此 t=√2，D=(−√2,−4)。','E=(0,−6)，直角三角形 ACE 的两条直角边分别是 3 和 6。'],
 even:['偶函数要求对所有 x 都有 f(x)−f(−x)=0。展开后可知 cosθ=0。','π/2 时为 2cos(ax)，刚离开零点就下降。排除这一支。'],
 speed:['若 |a|=1，代入得到 −2cos(2π/3)。','若 |a|=2，代入得到 −2cos(4π/3)。两个角对应的点关于横轴对称。'],
 addition:['记 u=cos α cos β。正切乘积存在，故 u≠0，sin α sin β=2u。','m=u−2u=−u。所求的差角余弦等于 u+2u。'],
 distance:['DH 垂直紫面，EH 是射影，∠DEH=45°。','EH=1，所以 DH=1，BC=2，AC=2。','改看蓝面，DG 是垂线，长度为 AC 的一半。'],
 stop:['前三种情况分别在第 1、2、3 次首次投中。','第 4 次只要求前三次全失，无需再乘一次投中概率。'],
 tangent:['在 x=1 处，5+8/x=13。','切线过 (1,5)，所以 y−5=13(x−1)。']
}
const checks:Record<string,[string,string,string,string]>={
 tancenter:['最小正值折成度数','60','30','注意 π/3−π/2 是负数，不能去掉负号。'],
 trig:['两个集合有几个共同元素？','2','3','先比较两个集合中 1/2 是否都出现。'],
 addition:['所求结果是 m 的几倍？','-3','3','和角与差角中，纵坐标乘积前的符号相反。'],
 tangent:['切线斜率','13','5','5 是切点的纵坐标；斜率还要算 8 ln x 的导数。'],
 cosine:['B 的度数','60','45','45° 是角 C。再用 sin C=√2 cos B。'],
 twice:['cos A，填最简分数','1/3','3','3 是边长，余弦不能大于 1。'],
 area:['c² 的值','8','16','16 是 k²，c² 还要乘 sin²45°。'],
 extend:['CE² 的值','45','36','36 只计入了 AE²，别忘了 AC²。'],
 even:['θ 的度数','270','90','90° 对应波峰，右侧先下降。'],
 speed:['函数值','1','-1','看清余弦前还有 −2。'],
 vector:['x 的值','2','4','检查 4+x(x−4) 是否等于 0。'],
 complex:['虚部，填实数','1','-5','−5 在横轴上，是实部。'],
 median:['中位数','6','7','7 是平均数。先从小到大排好，再取第三个。'],
 ratio:['正公比','2','16','16 是后四项和与前四项和的比，即公比的四次方。'],
 distance:['所求距离','1','2','2 是 AC 的长度。要找的是中位线 DG。'],
 stop:['P(X=4)，填最简分数','8/27','8/81','第四次投中或投不中都会停。']}
export function Focus({id,link,lab}:{id:string;link:(id:string)=>void;lab:React.ReactNode}){
 const u=units[id],last=u.steps.length
 const [i,go]=useState(()=>{try{const n=Number(storage.getItem('level-progress-'+id));return Number.isInteger(n)&&n>=0&&n<=last?n:0}catch{return 0}}),[n,reveal]=useState(0),[entry,type]=useState(''),[msg,result]=useState('')
 const stage=(k:number)=>{go(k);try{storage.setItem('level-progress-'+id,String(k))}catch{}window.scrollTo(0,0)}
 const chain=steps[id]||[],test=id==='stop'?undefined:checks[id]
 const next=Object.keys(units).filter(k=>units[k].back===id)
 return <article className="leaf focus">
 <small>{bands[u.stage]} 分　·　{u.book}</small><h1>{u.name}</h1>
 <div className="source">{u.exam}</div><Citation source={u.source}/>
 <div className="pathway">{[...u.steps.map((_,j)=>'第 '+(j+1)+' 步'),'真题回练'].map((title,j)=><button key={title} aria-pressed={j===i} onClick={()=>stage(j)}>{title}</button>)}</div>
 {i<last?<><h2>{u.steps[i][0]}</h2><p>{u.steps[i][1]}</p>
 <Enlarge>{id==='area'?lab:setup[id]?<Figure id={id} i={i}/>:<Explore id={id} i={i}/>}</Enlarge>
 </>:<><h2>真题可视化讲解与自查</h2><small>按原卷考法拆解，先想一想，随时展开下方可视化原题讲解（不用翻试卷）。</small><p>{u.ask}</p><Citation source={u.questionSource}/><QuestionArt figures={u.figures} answered={!!msg} wrong={!!msg&&!msg.includes('结果正确')}/><ReadPrompt id={id}/>
 {test&&<form onSubmit={e=>{e.preventDefault();const a=entry.trim().replaceAll(' ','').replace('−','-').replace('／','/').replace('°','')
 result((a===test[1]||Math.abs(numeric(a)-numeric(test[1]))<1e-9)?'结果正确。再核对下方每一步的依据是否完整。':a===test[2]?test[3]:'与参考结果不符。检查单位、符号和输入格式，或展开一步提示。')}}><label>{test[0]}<input required autoComplete="off" value={entry} onChange={e=>{type(e.target.value);result('')}}/></label><button>核对</button></form>}
 {msg&&<Citation source={u.solutionSource}/>}
 {msg?<MascotCard id={id} stage={u.stage} size="chibi" mood={msg.includes('结果正确')?'happy':'sad'} asStatus text={msg}/>:<div role="status"/>}
 {n>0&&<MascotCard id={id} stage={u.stage} size="chibi" mood="think">
  {chain.slice(0,n).map((s,k)=><p className="clue" key={k}>{k===0&&<b>{personas[pickPersona(id,u.stage)].hintLead}</b>}{k+1}　{s}</p>)}
 </MascotCard>}
 {n<chain.length&&<button className="reveal" onClick={()=>reveal(n+1)}>只看下一步提示　{n}/{chain.length}</button>}
 <PaperCheck id={id} link={link}/><ExamWalkthrough id={id} exam={u.exam} ask={u.ask} steps={chain} result={u.answer} visual={id==='area'?lab:setup[id]?<Figure id={id} i={last-1}/>:<Explore id={id} i={last-1}/>}/></>}
 <div className="turns"><button disabled={!i} onClick={()=>stage(i-1)}>上一步</button><button onClick={()=>stage(i===last?0:i+1)}>{i===last?'回到讲解':i===last-1?'试做真题':'下一步'}</button></div>
 {bridge[id]&&<button className="jump" onClick={()=>link(bridge[id])}>← 回看　{foundations[bridge[id]].name}</button>}
 {u.back&&<button className="jump" onClick={()=>link(u.back!)}>← 回看　{units[u.back]?.name||({sets:'集合交集',wave:'单位圆与正弦曲线',quad:'二次函数图像',diff:'导数与切线'} as Record<string,string>)[u.back]}</button>}
 {next.map(k=><button className="jump branch" key={k} onClick={()=>link(k)}>接着学　{bands[units[k].stage]} 分 · {units[k].name} →</button>)}
 </article>
}
