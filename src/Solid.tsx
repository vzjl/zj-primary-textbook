import {useScene} from './Scene'
import {useState} from 'react'
const pts:Record<string,number[]>={
 A:[2,0,0],B:[0,2,0],C:[0,0,0],a:[2,0,2],b:[0,2,2],c:[0,0,2],
 D:[1,1,0],E:[1,0,1],H:[1,0,0],G:[0,1,0]}
const core=['AB','BC','CA','ab','bc','ca','Aa','Bb','Cc']
const green='#007765',orange='#d1511a',blue='#3067be',purple='#8650ad'
export function Solid({second,i}:{second:boolean;i:number}){
 const [aux,toggle]=useState(true)
 const {project,props,controls}=useScene([.61,.44],[.86,.86,1],71)
 const p=(k:string)=>project(pts[k])
 const poly=(keys:string,color:string)=><polygon points={[...keys].map(k=>p(k).join(',')).join(' ')} fill={color} fillOpacity=".16" stroke={color} strokeWidth="1.4"/>
 function line(k:string,c:string,w=3,dash=''){
 const [x,y]=p(k[0]),[a,b]=p(k[1])
 return <line key={k} x1={x} x2={a} y1={y} y2={b} stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round"/>
 }
 const j=aux?i:0
 const labels=second&&j===2?'DEH':!second&&j>0?'ABcDE':second&&j===3?'ABCDG':'ABCabcDE'+(second&&j===1?'H':'')
 const name:Record<string,string>={a:'A₁',b:'B₁',c:'C₁'}
 const front=second?(i===3?[0,Math.PI/2]:[Math.PI/2,0]):[Math.PI/4,Math.atan(1/Math.sqrt(2))]
 return <><svg {...props} aria-label="旋转直三棱柱"> {(!second||j===0||j===3)&&poly('BCcb',blue)}
 {second&&j!==3&&poly('ACca',purple)}
 {core.map(k=>line(k,'#789099',1.5))}
 {line('Ac','#566979',1.6,'4 4')}
 {!second&&j>0&&<>{poly('ABc',green)}{line('Bc',green,3.6)}{j>1&&poly('ADE',orange)}</>}
 {second&&j>0&&j<3&&<>{poly('DEH',orange)}{line('DH',green)}{line('EH',purple)}
 <polyline fill="none" stroke={green} strokeWidth="1.6" points={[[1,.15,0],[1,.15,.15],[1,0,.15]].map(x=>project(x).join(',')).join(' ')}/>
 {j===2&&<text x={p('E')[0]-38} y={p('E')[1]+39} fill={orange}>45°</text>}</>}
 {second&&j===3&&line('DG',green,4)}
 {line('DE',orange,4)}
 {[...labels].map(k=>{const [x,y]=p(k),c='DE'.includes(k)?orange:'GH'.includes(k)?green:'#253f54'
 return <g key={k}><circle cx={x} cy={y} r={4} fill={c} stroke="white"/><text x={x+(x<169?-11:12)} y={y+(y<135?-6:15)} textAnchor="middle" fill={c} stroke="white" strokeWidth={3} paintOrder="stroke" fontWeight="bold">{name[k]||k}</text></g>})}
 </svg><small>在图上拖动旋转 · 示意图按 AC = BC = CC₁ 绘制</small>
 {controls(front,second&&i===3?'俯视底面':'正对三角形',<button disabled={!i} onClick={()=>toggle(!aux)}>{aux?'隐藏':'显示'}辅助线</button>)}</>
}
