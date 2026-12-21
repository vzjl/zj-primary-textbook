import {useState} from 'react'
import {Vector3} from 'three'
import {useScene,type Point} from './Scene'
const green='#047963',blue='#2f68be',orange='#cd4a15',pink='#9b4faf',gray='#758896'
export function Normal({i}:{i:number}){
 const [t,set]=useState([15,0,180,65][i]||0),[on,toggle]=useState(false),[choice,pick]=useState('')
 const cube=i===4||i===5||i===9,exam=i>=6&&i<=8
 const {project,props,controls}=useScene(exam?[.44,.43]:cube?[.28,.58]:[.57,.43],cube?[0,0,0]:exam?[1,.85,.8]:[0,0,.85],cube?67:exam?71:60)
 const v=(p:Point)=>new Vector3(...p), to=(p:Point)=>project(p).join(',')
 function line(a:Point,b:Point,c=gray,w=1.7,dash=''){
 return <polyline points={to(a)+' '+to(b)} stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round"/>}
 const face=(ps:Point[],c:string)=><polygon points={ps.map(to).join(' ')} strokeWidth={1.3} fill={c} fillOpacity={.15} stroke={c}/>
 function point(p:Point,s:string,dx=0,dy=-10,c='#243e52'){
 const [x,y]=project(p)
 return <g><circle cx={x} cy={y} r={3.6} fill={c}/><text x={x+dx} y={y+dy} fill={c} fontWeight="bold" stroke="white" strokeWidth="3" paintOrder="stroke" textAnchor="middle">{s}</text></g>}
 function square(o:Point,a:Point,b:Point,c=orange){
 const u=v(a).sub(v(o)).setLength(.25),w=v(b).sub(v(o)).setLength(.25)
 return <polyline points={[u,u.clone().add(w),w].map(q=>to(q.add(v(o)).toArray())).join(' ')} stroke={c} strokeWidth="2" fill="none"/>}
 const r=t*Math.PI/180,O=[0,0,0],X=[1.8,0,0],Y=[0,1.8,0],Z=[0,0,2.22],V=[1.8*Math.cos(r),1.8*Math.sin(r),0],T=[0,2.22*Math.sin(r),2.22*Math.cos(r)]
 const floor=face([[-1.95,-1.9,0],[1.95,-1.9,0],[1.95,1.9,0],[-1.95,1.9,0]],blue)
 let art:React.ReactNode,cap='',label='',min=0,max=180,tool:React.ReactNode=null
 if(i===0||i===1){
 const pole=i?T:Z,shadow=i?X:V
 label=i?'杆偏离竖直方向':'影子方向';max=i?60:360
 cap=i?'蓝线 90°　绿线 '+(90-t)+'°　'+(t?'杆已经倾斜':'杆直立'):'∠ABC = 90°　B 是垂足'
 art=<>{floor}{i===1&&<>{line([-1.6,1.1,0],[1.6,1.1,0],blue,3,'5 4')}{line(O,Y,green,4)}{point(Y,'另一方向',0,21,green)}</>}{line(O,pole,orange,5)}{line(O,shadow,blue,4)}{square(O,pole,shadow)}{point(O,'B',-10,17)}{point(shadow,'C',9,16)}{point(pole,'A')}</>
 }else if(i===2||i===3){
 label=i===2?'纸片底边的开口':'两个方向的夹角';min=30;max=i===2?180:150
 art=<>{floor}{i===2&&<>{face([O,Z,X],blue)}{face([O,Z,V],green)}</>}{line(O,Z,orange,4)}{line(O,X,blue,4)}{line(O,V,green,4)}{square(O,X,Z,blue)}{square(O,V,Z,green)}{point(Z,i===2?'A':'l')}{point(O,i===2?'D':'P',-9,18)}{point(X,i===2?'B':'m',9,16)}{point(V,i===2?'C':'n',-9,16)}</>
 cap=t===180?'底边还在同一直线上，仅有一个方向':'两个不同方向 · 两个直角'
 }else if(cube){
 const A=[-1,-1,-1],B=[1,-1,-1],C=[1,1,-1],D=[-1,1,-1],H=[0,0,-1],J=[0,0,1],A1=[-1,-1,1],C1=[1,1,1]
 const base=[A,B,C,D],top=base.map(([x,y])=>[x,y,1])
 const ac=on||i!==4
 art=<>{base.map((p,k)=><g key={k}>{line(p,base[(k+1)%4])}{line(top[k],top[(k+1)%4])}{line(p,top[k])}</g>)}
 {face([A,C,C1,A1],blue)}{i===9&&face([A1,B,D],pink)}
 {line(B,D,orange,4)}{ac&&<>{line(A,C,green,4)}{square(H,B,C,green)}{point(H,'O',0,21)}</>}
 {i>=5&&<>{line(A,A1,pink,3)}{!on&&<>{line(H,J,pink,3,'6 4')}{square(H,B,J,pink)}{point(J,'O₁',0,-8)}</>}</>}
 {point(A,'A',-14,1)}{point(B,'B',10,14)}{point(C,'C',0,17)}{point(D,'D',-9,14)}{point(A1,'A₁')}{point(C1,'C₁',14,0)}</>
 cap=i===4?(on?'正方形的对角线互相垂直，BD ⊥ AC':'橙线 BD · 蓝面 ACC₁A₁'):i===5?'绿色 AC 与紫色 OO₁ 交于 O':'BD 在紫面内，且垂直蓝面'
 tool=<button onClick={()=>toggle(!on)}>{i===4?(on?'撤去 AC':'连 AC'):(on?'画出 OO₁':'隐藏 OO₁')}</button>
 }else{
 const A=O,B=[0,1.6,0],C=[1.6,1.6,0],D=[2.25,0,0],P=[0,0,1.95]
 art=<>{face([A,P,D],pink)}{i===8&&face([A,P,B],blue)}
 {line(B,C)}{line(C,D)}{line(P,C)}{line(P,B)}{line(A,P,i>6?green:gray,3)}{line(A,D,i>6?green:gray,3)}
 {line(A,B,i>6||choice==='AB'?orange:gray,4)}{i>6&&<>{square(A,P,B,blue)}{square(A,D,B,orange)}</>}
 {point(A,'A',-12,0)}{point(B,'B',-10,16)}{point(C,'C',7,16)}{point(D,'D',10,0)}{point(P,'P')}</>
 cap=i===6?'在 PAB 内选一条直线':i===7?'∠PAB = ∠DAB = 90°':'橙线在蓝面内，垂直紫面'
 if(i===6)tool=<>{['PA','AB','PB'].map(s=><button key={s} aria-pressed={choice===s} onClick={()=>pick(s)}>{s}</button>)}</>
 }
 return <><svg {...props} aria-label="线面关系三维模型">{art}</svg><div className="readout">{cap}</div>
 {label&&<label>{label}　{t}°<input type="range" min={min} max={max} step="5" value={t} onChange={e=>set(+e.target.value)}/></label>}
 {tool&&<div className="tools pick">{tool}</div>}
 {choice&&<p>{choice==='PA'?'PA 就在紫面内，不能同时垂直这个面。':choice==='PB'?'PB 虽在 PAB 内，但它与 PA 形成斜角。找一条和 PA 成直角的边。':'对。AB 在底面内，而且题目已经给了它与 AD 的直角。'}</p>}
 {controls(cube?[.25,1.56]:exam?[0,.06]:[1.57,.05],cube?'俯视底面':exam?'正看 PAB':'侧面看')}
 <small>拖动旋转 · ＋ − 缩放 · 转动视角不会改变空间中的角</small></>
}
