import {openDB} from 'idb'
import {database,scope,storage} from './storage'
import {foundations} from './foundations'
import {units} from './units'
import {courses} from './content'

const format='shijie-progress'
const keys=['math-last','normal-step','trial-stage','foundation-last',
 ...Array.from({length:5},(_,i)=>'lesson-path-'+i),
 ...Object.keys(foundations).map(id=>'base-v1-'+id),
 ...Object.keys(units).map(id=>'level-progress-'+id)]
const records=['v1','exp-v1']
export const maxBytes=4*1024*1024
type Dict=Record<string,unknown>
function check(ok:unknown,message='备份格式或进度值无效'):asserts ok{
 if(!ok)throw Error(message)
}
const dict=(v:unknown):v is Dict=>!!v&&typeof v==='object'&&!Array.isArray(v)
const int=(v:unknown,max=Number.MAX_SAFE_INTEGER,min=0)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
const numbers=(v:unknown):v is number[]=>Array.isArray(v)&&v.every(Number.isFinite)
const text=(v:unknown)=>typeof v==='string'
const result=(v:unknown)=>typeof v==='string'&&['right','wrong','invalid'].includes(v)
const bool=(v:unknown)=>typeof v==='boolean'
function fields(v:unknown,tests:Record<string,(n:unknown)=>boolean>){
 check(dict(v))
 for(const [k,val] of Object.entries(v))check(Object.hasOwn(tests,k)&&tests[k](val))
}
function validateLocal(key:string,s:unknown){
 check(typeof s==='string' && keys.includes(key))
 if(key.endsWith('-last')){check(/^[\w-]{1,80}$/.test(s));return}
 if(key.startsWith('base-v1-')){
  fields(JSON.parse(s),{step:v=>int(v,3),round:v=>int(v,1e7),due:v=>int(v,8640000000000000),first:bool,recovered:bool,recent:bool})
  return
 }
 const n=Number(s)
 const max=key==='normal-step'?10:key==='trial-stage'?4:key.startsWith('lesson-path-')?100:units[key.slice(15)].steps.length
 check(String(n)===s&&int(n,max,key.startsWith('lesson-path-')?-1:0))
}
function checkState(state:unknown){
 fields(state,{values:numbers,revealed:int,choice:numbers,input:text,result,hint:int,diagnosis:int,done:bool})
}
function validateRecord(key:string,value:unknown){
 check(dict(value)&&records.includes(key))
 if(key==='v1'){
  const {course,steps,work}=value
  check(courses.some(c=>c.id===course)&&dict(steps)&&dict(work))
  for(const [id,step] of Object.entries(steps)) check(courses.find(c=>c.id===id)?.steps.some(s=>s.id===step))
  for(const [id,state] of Object.entries(work)){
   check(courses.some(c=>c.steps.some(s=>c.id+'/'+s.id===id)))
   checkState(state)
  }
  return
 }
 const {page,diag,foundation,basics,view,model,step,entries,exam,compared,explain}=value
 check(int(page,5)&&numbers(diag)&&diag.length<=4&&diag.every(x=>int(x,3))&&int(foundation,3)&&dict(basics))
 check(dict(view)&&(view.zoom===undefined||bool(view.zoom))&&Number.isFinite(view.x)&&int(view.mode,2)&&bool(view.moved)&&bool(view.show))
 check(int(model,1)&&numbers(step)&&step.length===2&&step.every(n=>int(n,5))&&dict(entries)&&int(exam,1)&&bool(compared)&&text(explain))
 for(const k of ['due','back','ratio','predict'])if(k in value)check(int(value[k],k==='due'?8640000000000000:k==='back'?5:2))
 Object.values(basics).forEach(checkState)
 for(const item of Object.values(entries)){
  fields(item,{input:text,hints:int,note:text,result,checks:numbers,
   attempts:v=>Array.isArray(v)&&v.every(a=>dict(a)&&int(a.at)&&text(a.answer)&&text(a.notes)&&int(a.hints)&&bool(a.correct))})
 }
}
type Backup={format:string;version:number;subject:string;course:string;local:Record<string,string>;progress:Dict}
export function parseBackup(raw:string):Backup{
 check(new Blob([raw]).size<=maxBytes,'备份超过 4 MB')
 const b=JSON.parse(raw,(key,v)=>{
  check(!['__proto__','constructor','prototype'].includes(key))
  return v
 })
 check(dict(b)&&b.format===format&&b.version===1,'文件类型或版本不兼容')
 check(b.subject===scope.subject&&b.course===scope.course,'学科或课程不匹配')
 check(Object.keys(b).every(k=>['format','version','subject','course','local','progress'].includes(k)))
 check(dict(b.local)&&dict(b.progress))
 for(const [k,s] of Object.entries(b.local))validateLocal(k,s)
 for(const [k,v] of Object.entries(b.progress))validateRecord(k,v)
 check(Object.keys(b.local).length+Object.keys(b.progress).length>0,'没有可恢复的进度')
 return b as Backup
}
function localSnapshot(){
 const local:Record<string,string>={}
 for(const k of keys){const v=storage.getItem(k);if(v!==null)local[k]=v}
 return local
}
async function connect(){
 return openDB(database,1,{upgrade(db){db.createObjectStore('progress')}})
}
export async function exportBackup(){
 const local=localSnapshot()
 const db=await connect()
 try{
  const progress:Dict={}
  for(const k of records){const v=await db.get('progress',k);if(v!==undefined)progress[k]=v}
  const raw=JSON.stringify({format,version:1,...scope,local,progress})
  parseBackup(raw)
  return raw
 }finally{db.close()}
}
function replaceLocal(data:Record<string,string>){
 for(const k of keys)if(!Object.hasOwn(data,k))storage.removeItem(k)
 for(const [k,v] of Object.entries(data))storage.setItem(k,v)
}
export async function restoreBackup(raw:string){
 const data=parseBackup(raw)
 const db=await connect()
 try{
  const before=localSnapshot()
  const tx=db.transaction('progress','readwrite')
  try{
   replaceLocal(data.local)
   await Promise.all(records.map(k=>Object.hasOwn(data.progress,k)?tx.store.put(data.progress[k],k):tx.store.delete(k)))
   await tx.done
  }catch(error){
   try{tx.abort()}catch{/* transaction already aborted */}
   await tx.done.catch(()=>{})
   replaceLocal(before)
   throw error
  }
 }finally{db.close()}
}

