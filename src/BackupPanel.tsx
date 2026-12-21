import {useState} from 'react'
import {exportBackup,restoreBackup,parseBackup,maxBytes} from './backup'
import {scope} from './storage'

export function BackupPanel(){
 const [message,show]=useState('')
 const [pending,set]=useState('')
 function failure(e:unknown){
  show(e instanceof SyntaxError?'无法读取 JSON，请检查文件。':e instanceof DOMException?'本机存储不可用或空间不足。':e instanceof Error?e.message:'操作失败')
 }
 async function save(){
  try{
   const raw=await exportBackup()
   if(navigator.userAgent.includes('ShiJieOffline/1')){
    show(window.prompt('shijie:export',raw)==='ok'?'请在系统文件选择器中保存。':'无法打开文件选择器。')
    return
   }
   const a=document.createElement('a')
   a.download='拾阶-'+scope.subject+'-'+scope.course+'-'+Date.now()+'.json'
   a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   show('已生成备份，请妥善保存下载的 JSON 文件。')
  }catch(e){failure(e)}
 }
 async function load(file?:File){
  set('');show('')
  if(!file)return
  try{
   if(file.size>maxBytes)throw Error('备份超过 4 MB')
   const raw=await file.text()
   const b=parseBackup(raw)
   set(raw);show('校验通过，共 '+(Object.keys(b.local).length+Object.keys(b.progress).length)+' 条记录。恢复将替换当前课程的本机进度。')
  }catch(e){failure(e)}
 }
 return <details className="backup"><summary>备份与恢复学习进度</summary>
 <p>仅保存在本机。JSON 包含答题、笔记和复习记录，请勿公开分享。</p>
 <button type="button" onClick={save}>导出进度</button>
 <label>导入进度 <input type="file" accept=".json,application/json" onChange={e=>{void load(e.target.files?.[0]);e.target.value=''}}/></label>
 <p role="status">{message}</p>
 {pending&&<><button onClick={async()=>{
  try{await restoreBackup(pending);set('');show('已恢复，正在重新打开课程。');setTimeout(()=>location.reload(),700)}
  catch(e){failure(e)}
 }}>确认恢复</button><button onClick={()=>{set('');show('已取消，进度未更改。')}}>取消</button></>}
 </details>
}

