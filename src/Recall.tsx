import {Citation,QuestionArt} from './Visual'
import {useState} from 'react'
import {Text} from './ui'
import {recall,numeric,hasRecall} from './recallData'
export {numeric,hasRecall} from './recallData'
export function Recall({id,round,record}:{id:string;round:number;record?:(ok:boolean)=>void}){
 return <Instance key={id+'-'+round} id={id} round={round} record={record}/>
}
function Instance({id,round,record}:{id:string;round:number;record?:(ok:boolean)=>void}){
 const item=recall(id,round)
 if(!item)return <div className="recall"><small>本节暂无换数填空复习题，请直接回顾上方原理与真题要点。</small></div>
 const [ask,x,why,meta]=item
 const [value,type]=useState(''),[state,update]=useState(''),[tried,mark]=useState(false),[wrong,setWrong]=useState(false)
 return <div className="recall"><small>{record?'到期复习 · 首次提交后再安排下一次':'换数再试 · 只练习，不改变复习时间'}</small>
 <p><Text text={ask}/></p>
 <Citation source={meta?.questionSource??meta?.source}/>
 <QuestionArt figures={meta?.figures} answered={tried} wrong={wrong}/>
 <form onSubmit={e=>{e.preventDefault()
 const v=numeric(value)
 if(!Number.isFinite(v)){update('请填一个数，分数写成 1/2，分母不能是零。');return}
 const ok=Math.abs(v-x)<1e-8
 setWrong(!ok)
 if(!tried){record?.(ok);mark(true)}
 update(ok?'答对了。'+why:why+' 再算一次。')
 }}><label>填写数字或分数<input required autoComplete="off" aria-label="复习答案" value={value} onChange={e=>{type(e.target.value);update('')}}/></label><button>核对</button></form>
 <div role="status">{state}</div>
 {tried&&<Citation source={meta?.solutionSource}/>}
 {tried&&<details><summary>核对计算结果</summary><p>{why}</p><b>{Number.isInteger(x)?x:pretty(x)}</b></details>}</div>
}
function pretty(x:number){
 for(let y=2;y<=1000;y++)if(Math.abs(Math.round(y*x)-y*x)<1e-9)return Math.round(y*x)+'/'+y
 return String(x)
}
