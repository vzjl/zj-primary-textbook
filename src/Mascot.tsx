import type {ReactNode} from 'react'
import {Text} from './ui'
import {personas,byLesson,byStage,type PersonaId,type Mood} from './mascotConfig'
export {personas,type PersonaId,type Mood} from './mascotConfig'
export function pickPersona(id?:string,stage?:number):PersonaId{
 return (id&&byLesson[id]) || byStage[stage??-1] || 'gpt'
}

const moodIcon:Record<Mood,string>={idle:'',think:'',happy:'✨',sad:'💧'}

export function MascotCard({
 id,
 stage,
 persona,
 size='chibi',
 mood='idle',
 prefix,
 text,
 richText,
 asStatus=false,
 children
}:{
 id?:string
 stage?:number
 persona?:PersonaId
 size?:'large'|'chibi'
 mood?:Mood
 prefix?:string
 text?:string
 richText?:string
 asStatus?:boolean
 children?:ReactNode
}){
 const pid=persona||pickPersona(id,stage)
 const info=personas[pid]
 const src=size==='large'?info.full:info.faces[mood]
 const icon=moodIcon[mood]
 const cls=`mascot mascot-${pid==='gpt'?'dragon':pid} mascot-${size} mood-${mood}`
 return <div className={cls} role={asStatus?'status':undefined}>
  <div className="mascot-art">
   <img src={src} alt={info.name} decoding="async"/>
   {icon&&<span className="mascot-fx" aria-hidden="true">{icon}</span>}
  </div>
  <div className="mascot-say">
   <div className="mascot-meta"><b>{info.name}</b></div>
   {children?children:<p>{prefix&&<b>{prefix}</b>}{richText?<Text text={richText}/>:text}</p>}
  </div>
 </div>
}
