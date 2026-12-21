// Test-only author configuration. No course text or exam sources are changed in production.
import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {Foundation} from '../src/Foundation'
import {foundations} from '../src/foundations'
import {Recall} from '../src/Recall'
import {BasicVisual} from '../src/BasicVisual'
import '../src/style.css'
import '../src/trial.css'
const f=foundations.fraction
f.source={title:'示例',chapter:'第1章'}
f.questionSource={page:12,question:3}
f.solutionSource={page:13}
f.figures={
 stem:{kind:'image',src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 60"><rect x="5" y="12" width="290" height="36" fill="#6cafa6"/></svg>'),alt:'一条彩带'},
 helper:{kind:'component',render:()=> <BasicVisual id="power"/>},
 solution:{kind:'model',id:'ellipse'}
}
function Fixture(){
 const [round,set]=useState(0)
 return <div className="trial"><main><Foundation id="fraction" exit={()=>{}} link={()=>{}}/>
 <div id="variant"><button onClick={()=>set(round+1)}>下一轮</button>
 <Recall id="fraction" round={round}/></div></main></div>
}
createRoot(document.querySelector('#root')!).render(<Fixture/>)

