import {useEffect,useRef,useState,type ComponentType,type ReactNode} from 'react'
import {Live,type Model} from './Live'
import {QuizFigure,type QuizFigureId,type QuizFigureParams} from './QuizFigures'
import './visual.css'

export type Source={title?:string; chapter?:string; page?:string|number; question?:string|number}
export type References={source?:Source;questionSource?:Source;solutionSource?:Source}
export type FigureSpec =
 | {kind:'image';src:string;alt:string}
 | {kind:'component';render:ComponentType}
 | {kind:'model';id:Model}
 | {kind:'fraction';parts:number}
 | {kind:'groups';total:number;group:number;subset:number;label:string;subsetLabel:string}
 | {kind:'quiz';id:QuizFigureId;params?:QuizFigureParams}
export type QuestionFigures={stem?:FigureSpec;helper?:FigureSpec;onWrong?:FigureSpec;solution?:FigureSpec}
export function Citation({source}:{source?:Source}){
 if(!source)return null
 const {title,chapter,page,question}=source
 const label=[title,chapter,page!=null?'第 '+page+' 页':'',question!=null?'第 '+question+' 题':''].filter(Boolean).join(' · ')
 return label?<small className="citation">来源　{label}</small>:null
}

// Keep the child mounted while expanding so sliders, camera and student input survive.
export function Enlarge({children}:{children:ReactNode}){
 const [full,set]=useState(false), box=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!full)return
  const inert:Element[]=[]
  for(let node:Element|null=box.current;node&&node!==document.body;node=node.parentElement){
   for(const sibling of Array.from(node.parentElement?.children||[])){
    if(sibling!==node&&!sibling.hasAttribute('inert')){
     sibling.setAttribute('inert','')
     inert.push(sibling)
    }
   }
  }
  const prev=document.body.style.overflow
  document.body.style.overflow='hidden'
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')set(false)}
  window.addEventListener('keydown',key)
  return ()=>{for(const el of inert)el.removeAttribute('inert');document.body.style.overflow=prev;window.removeEventListener('keydown',key)}
 },[full])
 return <div ref={box} className={'visual-panel'+(full?' expanded':'')} role={full?'dialog':undefined} aria-modal={full||undefined} aria-label={full?'图示全屏':undefined}>
  <div className="visual-bar"><button type="button" aria-expanded={full} onClick={()=>{if(box.current)box.current.scrollTop=0;set(!full)}}>{full?'退出全屏':'全屏查看'}</button></div>
  {children}
 </div>
}
function Graphic({spec}:{spec:FigureSpec}){
 switch(spec.kind){
 case 'image':return /^data:image\/(?:png|webp|jpeg|gif|svg\+xml)[;,]/i.test(spec.src)
  ?<img src={spec.src} alt={spec.alt}/>:<small>请使用本地内嵌图片</small>
 case 'component':return <spec.render/>
 case 'model':return <Live id={spec.id}/>
 case 'fraction':{
  const n=spec.parts,w=280/(2*n)
  return <svg viewBox="0 0 320 108" role="img" data-parts={n} aria-label={'分成 '+2*n+' 小格，橙色为第一次，绿色为第二次'}>
   {Array.from({length:2*n},(_,i)=><rect key={i} x={20+i*w} y="17" width={w} height="42" fill={i<2?'#efb363':i<n+1?'#51b89d':'#dce7ee'} stroke="white" strokeWidth="2"/>)}
   <text x="20" y="86" fill="#875116">第一次 2 格</text><text x="155" y="86" fill="#146451">第二次 {n-1} 格</text>
  </svg>
 }
 case 'groups':return <svg viewBox="0 0 320 152" role="img" aria-label={'共 '+spec.total+' 人，'+spec.label+spec.group+' 人，其中'+spec.subsetLabel+spec.subset+' 人'}>
  <rect width="320" height="152" rx="14" fill="#f0f5fa"/><text x="16" y="26">共 {spec.total} 人</text>
  <rect x="16" y="40" width="288" height="98" rx="10" fill="#d6ece6"/>
  <text x="31" y="67" fill="#165951">{spec.label} {spec.group} 人</text>
  <rect x="31" y="81" width="258" height="42" rx="8" fill="#fff"/>
  <text x="44" y="108" fill="#194f43">其中{spec.subsetLabel} {spec.subset} 人</text>
 </svg>
 case 'quiz':return <QuizFigure id={spec.id} params={spec.params}/>
 }
}
export function QuestionArt({figures,answered,wrong=false}:{figures?:QuestionFigures;answered:boolean;wrong?:boolean}){
 const [open,toggle]=useState(false)
 const [guided,setGuided]=useState(false)
 useEffect(()=>{
  if(wrong)setGuided(true)
  else if(!answered)setGuided(false)
 },[wrong,answered])
 if(!figures)return null
 const {stem,helper,onWrong,solution}=figures
 const showGuide=!!onWrong&&(wrong||guided)
 return <>
  {stem&&<div data-figure="stem" className={stem.kind==='quiz'?'fig-card fig-stem':undefined}>{stem.kind==='quiz'&&<small className="fig-tag">题意示意图</small>}<Enlarge><Graphic spec={stem}/></Enlarge></div>}
  {helper&&<div data-figure="helper"><button type="button" aria-expanded={open} onClick={()=>toggle(!open)}>{open?'收起辅助图':'展开辅助图'}</button>
    {open&&<Enlarge><Graphic spec={helper}/></Enlarge>}</div>}
  {showGuide&&<div data-figure="onWrong" className="fig-card fig-guide"><small className="fig-tag">{wrong?'错因引导解析图 · 看清关键关系后再选一次':'错因引导解析图'}</small><Enlarge><Graphic spec={onWrong}/></Enlarge></div>}
  {answered&&solution&&<div data-figure="solution"><small>解析图</small><Enlarge><Graphic spec={solution}/></Enlarge></div>}
 </>
}

