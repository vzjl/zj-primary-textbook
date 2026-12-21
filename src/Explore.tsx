import {useState} from 'react'
import {Solid} from './Solid'
import {units} from './units'
const teal='#087964',blue='#3868bb',orange='#cd511c',ink='#435665',gray='#a5b6bd'
const round=(n:number)=>Number(n.toFixed(3))
const seq=(n:number)=>Array.from({length:n},(_,i)=>i)
export function Explore({id,i}:{id:string;i:number}){
 const [a,b,d,start]=units[id].range||[]
 const [x,set]=useState(start)
 if(!a&&a!==0)return <Solid second={id==='distance'} i={i}/>
 let art:React.ReactNode,caption='',name='x'
 const {sqrt,cos,sin,log,PI}=Math
 const line=(x:number,y:number,u:number,v:number,c=gray,w=1.5)=><line x1={x} y1={y} x2={u} y2={v} stroke={c} strokeWidth={w}/>
 const dot=(x:number,y:number,c=orange)=><circle cx={x} cy={y} r="5" fill={c} stroke="white"/>
 const txt=(x:number,y:number,s:string|number,c=ink)=><text x={x} y={y} fill={c} textAnchor="middle">{s}</text>
 function path(f:(q:number)=>number,left:number,right:number,c=teal){
 return <polyline fill="none" stroke={c} strokeWidth="2.7" points={seq(161).map(k=>{const u=left+(right-left)*k/160;return u+','+f(u)}).join(' ')}/>
 }
 if(id==='factor'){
 const l=Math.abs(x-2)*35
 art=<>{x>=2&&<><rect x="80" y="25" width={35*x} height={35*x} fill="#ffe9bf" stroke={orange}/>{line(80+l,25,80+l,25+35*x)}{line(80,25+l,80+35*x,25+l)}<rect x={80+l} y={25+l} width={70} height={70} fill="#f7b9a4"/>{txt(115+l,65+l,'2×2')}</>}<rect x="80" y="25" width={l} height={l} fill="#98d7c4" stroke={teal}/>{txt(80+l/2,19,'边长 '+Math.abs(x-2))}</>
 caption='(x−2)² = '+(x-2)**2
 }else if(id==='median'){
 const data=[6,8,4,5,x];if(i)data.sort((a,b)=>a-b)
 art=data.map((v,k)=><g key={k}><rect x={23+61*k} y={185-v*7} width="48" height={7*v} fill={i&&k===2?orange:teal} rx="5"/>{txt(47+61*k,177-7*v,v)}{txt(47+61*k,207,'第'+(k+1)+'位')}</g>)
 name='替换原来的 12';caption=i?'中位数 '+data[2]+'　平均数 '+(23+x)/5:'记录顺序 · 还没有排序'
 }else if(id==='ratio'||id==='rec'){
 const ratio=id==='ratio',ns=seq(8).map(k=>ratio?4*x**k/(1+x+x*x+x**3):i?k+3:1+2/(k+1))
 name=ratio?'公比 q':'项号 n'
 art=ns.map((v,k)=>{const h=158*v/Math.max(...ns)
 return <g key={k}><rect x={14+k*40} width="30" y={182-h} height={h} rx="3" fill={(ratio?k>=4:k+1===x)?orange:teal}/>{txt(29+40*k,204,k+1)}{(!ratio||k===3||k===7)&&txt(29+40*k,175-h,Number(v.toFixed(1)))}</g>})
 caption=ratio?'前四项和 4　后四项和 '+round(4*x**4):'第 '+x+' 项　aₙ ≈ '+round(1+2/x)+'　naₙ = '+(x+2)
 }else if(id==='stop'){
 name='停止次数';caption='P(X='+x+') = '+['1/3','2/9','4/27','8/27'][x-1]
 art=<>{seq(4).map(k=><g key={k}>{k>0&&line(48+80*(k-1),100,48+80*k,100)}<circle cx={48+80*k} cy={100} r={31} fill={k>=x?'#eef1f5':k===x-1?'#ffe1bc':'#c4eadd'}/>{txt(48+80*k,48,'第'+(k+1)+'球')}{txt(48+80*k,105,k>=x?'停':k===x-1?k===3?'任意':'中':'未中')}{txt(48+80*k,166,k>=x?'':k===x-1?k===3?'× 1':'× 1/3':(k?'× ':'')+'2/3')}</g>)}</>
 }else if(id==='circle'){
 name='半径 r';const count=(r:number)=>x>r?2:x===r?1:0
 caption='近线 '+count(1)+' 点　远线 '+count(3)+' 点　合计 '+(count(1)+count(3))+' 点'
 art=<><circle cx="170" cy="111" r={26*x} stroke={teal} strokeWidth={3} fill="#e2f5ee"/>{dot(170,111)}{[1,2,3].map(v=><g key={v}>{line(10,111-26*v,328,111-26*v,v===2?gray:blue,2)}{txt(34,106-26*v,v===2?'原线':v===1?'近线':'远线')}{v!==2&&x>=v&&[1,-1].map(s=><g key={s}>{dot(170+s*26*sqrt(x*x-v*v),111-26*v)}</g>)}</g>)}{line(170,111,170+26*x,111,teal,2)}</>
 }else if(id==='ellipse'){
 name='离心率 e';const h=130*sqrt(1-x*x)
 caption='a = 2　c = '+round(2*x)+'　b² = '+round(4-4*x*x)
 art=<g transform="translate(0 3) scale(1 .98)"><ellipse cx="170" cy="110" rx="98" ry={h*98/130} stroke={teal} strokeWidth={3} fill="#e4f5ed"/>{line(18,110,322,110)}{line(170,5,170,215)}{[1,-1].map(s=><g key={s}>{line(170+s*x*98,110,170,110-h*98/130,orange,2)}{dot(170+s*x*98,110)}{txt(170+s*x*98,131,s<0?'F':'F₂')}</g>)}{txt(231,59,'a=2')}{txt(158,85,'b')}{txt(170-49*x,102,'c')}</g>
 }else if(['complex','vector','trig'].includes(id)){
 const trig=id==='trig',v=id==='vector',t=trig?x*PI/180:x*PI/2
 const u=trig?cos(t):v?2:cos(t)-5*sin(t),w=trig?sin(t):v?x:sin(t)+5*cos(t)
 const scale=trig?86:18,X=170+u*scale,Y=110-w*scale
 name=trig?'角度 °':v?'x':'乘 i 的次数'
 caption=trig?'cos ≈ '+round(u)+'　sin ≈ '+round(w)+'　tan '+(Math.abs(u)<1e-8?'无定义':'≈ '+round(w/u)):v?'b = (2, '+x+')　数量积 = '+round(4+x*(x-4)):'落点 ('+round(u)+', '+round(w)+')'
 art=<>{!v&&<circle cx={170} cy={110} r={trig?86:18*sqrt(26)} fill="none" stroke="#abcbc5" strokeWidth={2}/>}{line(15,110,324,110)}{line(170,5,170,215)}{txt(304,132,trig?'cos':v?'x':'实轴')}{txt(142,16,trig?'sin':v?'y':'虚轴')}
 {v?<>{line(170,110,206,182-18*x,blue,3)}{dot(206,182-18*x,blue)}{txt(263,186-18*x,'b−4a',blue)}{txt(224,Y+5,'b',orange)}</>:<>{line(X,Y,X,110,blue,2)}{line(X,Y,170,Y,teal,2)}</>}
 {line(170,110,X,Y,orange,3)}{dot(X,Y)}</>
 }else{
 let L=-3.3,R=3.3,B=-1,T=9,f=(q:number)=>2**q,sl:number|undefined
 if(id==='tangent'){L=-.15;R=2.5;B=-10;T=21;f=q=>5*q+8*log(q);sl=5+8/x;caption='切点高度 ≈ '+round(f(x))+'　斜率 ≈ '+round(sl)}
 if(id==='turn'){L=-.35;R=4.4;B=-6;T=3;f=q=>(q-1)**2*(q-4);sl=3*(x-1)*(x-3);caption='斜率 ≈ '+round(sl)+'　'+(sl===0?'切线水平':sl>0?'上升':'下降')}
 if(id==='piece'){L=-2;R=1.5;B=-4;T=6;name='参数 a';f=q=>-q*q-2*x*q-x;caption='左侧趋向 '+round(-x)+'　右侧起点 1　'+(x>0?'左段掉头':x< -1?'接缝下降':'整体递增')}
 if(id==='order'){L=0;R=12.5;B=-7;T=12;name='共同值 t';f=q=>(q-2)*log(2);caption='ln x = '+round(f(x))+'　ln y = '+round((x-3)*log(3))+'　ln z = '+round((x-5)*log(5))}
 if(id==='log')caption='2 的 '+x+' 次方 ≈ '+round(f(x))+'　反读得到 '+x
 const X=(q:number)=>18+300*(q-L)/(R-L),Y=(q:number)=>206-190*(q-B)/(T-B)
 const plot=(g:(q:number)=>number,l=L,r=R,c=teal)=>path(u=>Y(g(L+(u-18)/300*(R-L))),X(l),X(r),c)
 art=<>{line(12,Y(0),330,Y(0))}{line(X(0),6,X(0),217)}{txt(X(0)-9,Y(0)+13,'0')}
 {plot(f,id==='tangent'?.04:L,id==='piece'?0:R)}
 {id==='piece'?<>{plot(q=>Math.exp(q)+Math.log(q+1),0,R,blue)}{dot(X(0),Y(1),blue)}<circle cx={X(0)} cy={Y(-x)} r="4" stroke={teal} strokeWidth="2" fill="white"/>{txt(70,31,'左段',teal)}{txt(260,31,'右段',blue)}</>:<>
 {line(X(x),Y(0),X(x),Y(f(x)),gray)}{line(X(0),Y(f(x)),X(x),Y(f(x)))}
 {sl!==undefined&&plot(q=>f(x)+sl!*(q-x),L,R,orange)}{dot(X(x),Y(f(x)))}
 {id==='order'&&<>{line(X(x),10,X(x),210)}{[2,3,5].map((k,j)=>{const g=(q:number)=>(q-k)*log(k),c=[teal,blue,orange][j];return <g key={k}>{plot(g,L,R,c)}{dot(X(x),Y(g(x)),c)}{txt(69+j*65,22,['ln x','ln y','ln z'][j],c)}</g>})}</>}
 {txt(X(x),Y(0)+16,x)}</>}</>
 }
 return <><svg viewBox="0 0 340 220" aria-label={units[id].name}>{art}</svg><div className="readout">{caption}</div>
 <label>{name}　<b>{x}</b><input aria-label={name} type="range" min={a} max={b} step={d} value={x} onChange={e=>set(+e.target.value)}/></label>
 <div className="tools"><button onClick={()=>set(Math.max(a,round(x-d)))}>−</button><button onClick={()=>set(start)}>复位</button><button onClick={()=>set(Math.min(b,round(x+d)))}>＋</button></div></>
}
