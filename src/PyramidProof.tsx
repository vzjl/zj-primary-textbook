import {useScene,type Point} from './Scene'
import {useState} from 'react'
export function PyramidProof(){
 const [i,set]=useState(0)
 const {props,project,controls}=useScene([.51,.5],[.82,.78,.8],77)
 const A=[0,0,0],B=[0,Math.sqrt(3),0],C=[1,Math.sqrt(3),0],D=[1.95,0,0],P=[0,0,2]
 const pos=(p:Point)=>project(p).join(',')
 const line=(a:Point,b:Point,c='#86959f',dash=false)=><polyline points={pos(a)+' '+pos(b)} stroke={c} strokeWidth={c==='#86959f'?1.6:3.6} strokeDasharray={dash?'5 4':undefined}/>
 const face=(vs:Point[],c:string)=><polygon points={vs.map(pos).join(' ')} fill={c} opacity=".15"/>
 const green='#0a745b',blue='#23579e',orange='#c65016'
 return <div className="proof"><small>先转一转，找 AD 和 BC 所在的底面。D 的位置仅作示意。</small><svg {...props} aria-label="2024 年第 17 题空间推理">
 {face(i===2?[P,A,B]:[P,B,C],blue)}{line(P,C)}{line(P,D)}{line(C,D)}
 {line(A,B,i===1||i===3?green:undefined)}{line(P,A,i===2?green:undefined)}{line(P,B,i===2?green:undefined)}
 {line(A,D,orange)}{line(B,C,i===3?orange:blue)}
 {i===1&&line(A,C,orange,true)}
 {(i===1||i===3)&&<polyline points={[[0,B[1]-.22,0],[.22,B[1]-.22,0],[.22,B[1],0]].map(pos).join(' ')} fill="none" stroke={green} strokeWidth="2"/>}
 {i===3&&<polyline points={[[0,.22,0],[.22,.22,0],[.22,0,0]].map(pos).join(' ')} fill="none" stroke={green} strokeWidth="2"/>}
 {[A,B,C,D,P].map((v,j)=><text key={j} x={project(v)[0]+[-13,-16,7,6,3][j]} y={project(v)[1]+[2,12,15,5,-7][j]} fill="#203c52" stroke="white" strokeWidth="3" paintOrder="stroke">{'ABCDP'[j]}</text>)}
 </svg>{controls([.01,1.56],'俯视底面')}
 <div className="tools">{['找目标','连 AC','看侧面','回底面'].map((s,j)=><button key={j} aria-pressed={i===j} onPointerUp={e=>{if(e.pointerType==='touch')set(j)}} onClick={()=>set(j)}>{s}</button>)}</div>
 <div className="explain">{['橙线 AD 在蓝色面外。目标是在蓝面内找一条和它平行的线。','连 AC 才能凑齐三条已知边。AB²＋BC²＝3＋1＝4＝AC²，得 AB⊥BC。','蓝面换成 PAB。AD 垂直于两条绿线 PA、PB，它们交于 P，因此 AD 垂直蓝面内的 AB。','底面内，两条橙线都与绿色 AB 成直角，所以 AD∥BC。BC 在目标蓝面内。'][i]}</div></div>
}
