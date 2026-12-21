import {checks} from './paperChecks'
import {useState} from 'react'
import {numeric} from './Recall'
import {foundations} from './foundations'
export function PaperCheck({id,link}:{id:string;link:(id:string)=>void}){
 const [i,go]=useState(0),[value,type]=useState(''),[err,error]=useState(''),[done,save]=useState<string[]>([])
 const test=checks[id]
 if(!test)return null
 const {rows,remedy}=test
 return <details className="papercheck"><summary>分步自查关键结果（心算或纸笔均可）</summary>
 <small>核对关键结果，随时对照下方可视化原题讲解。</small>
 {done.map((v,j)=><p key={j}>✓ {rows[j][0]}　<b>{v}</b></p>)}
 {i<rows.length?<><form onSubmit={e=>{e.preventDefault()
 const v=value.normalize('NFKC').toUpperCase().replace(/\s/g,'').replaceAll('−','-')
 if(!v)return
 const a=rows[i][1]
 const ok=a.split('|').some(t=>t.toUpperCase()===v)||Math.abs(numeric(v)-numeric(a))<1e-9
 if(!ok){error(rows[i][2]);return}
 save([...done,value]);go(i+1);type('');error('')
 }}><label>{i+1} / {rows.length}　{rows[i][0]}<input autoComplete="off" required value={value} onChange={e=>{type(e.target.value);error('')}}/></label><button>核对</button></form>
 {err&&<p className="clue">{err}</p>}
 {err&&id!=='normal'&&id!=='pyramid'&&<button className="jump" onClick={()=>link(remedy)}>回看　{foundations[remedy].name}</button>}</>:<><p>关键结果已对上。再和完整解法比较，检查依据有没有漏写。</p><button className="reveal" onClick={()=>{go(0);save([])}}>清空这次核对</button></>}
 </details>
}
