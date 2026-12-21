import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

import {foundations as lessons} from '../src/foundations.ts'


const b=await chromium.launch({channel:'msedge'})
try{await Promise.all([320,390,1280].map(async w=>{
const p=await b.newPage({viewport:{width:w,height:844},offline:true,isMobile:w<800,hasTouch:true})
const bad=[]
p.setDefaultTimeout(4400)
p.on('pageerror',e=>{bad.push(e.message);console.log(e.message.slice(0,100))})
p.on('request',e=>{if(/^http/.test(e.url()))bad.push(e.url())})
const q=s=>p.locator(s)
const shot=async s=>{if(w===390)await p.screenshot({path:'research/foundation/'+s+'.png'})}
await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
await q('.cover').waitFor()
await shot('start')
let count=0
for(let stage=0;stage<5;stage++){
 await q('.bands button').nth(stage).tap()
 if(stage<2){
  await q('.filters button').nth(1).tap()
  assert(await q('[data-item]').count()>1)
  await q('.filters button').first().tap()
 }
 for(let [id,l] of Object.entries(lessons)){
 if(l.stage!==stage)continue
 try{
 await q('[data-item='+id+']').tap()
 assert.equal(await q('.basic h1').innerText(),l.name)
 const check=async i=>{
 const dims=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('.formula')).map(x=>x.scrollWidth-x.clientWidth)])
 if(Math.max(...dims)>2)bad.push([id,i,dims])
 if(await q('.katex-error').count())bad.push([id,i,'latex'])
 if(/undefined|NaN/.test(await q('.basic').innerText()))bad.push([id,i,'undefined'])
 }
 await check(0)
 if(id==='dataTable'){
 await q('th button').nth(1).tap()
 assert.deepEqual(await q('.lit').allTextContents(),['180','20','200'])
 }else{
 const input=q('.basic input')
 if(await input.count()){await input.press('End');await check('end');await input.press('Home')}
 const buttons=q('.tryit button, .proof button')
 for(let j=0;j<await buttons.count();j++)await buttons.nth(j).tap()
 }
 await check('interact')
 await shot(id)
 await q('.turns button').last().tap()
 await check(1)
 await q('summary').last().tap();await check('details')
 await q('.turns button').last().tap()
 await q('.readprompt summary').tap()
 const tokens=q('.readprompt button')
 for(let j=0;j<await tokens.count();j++)await tokens.nth(j).tap()
 await check('reading')
 for(let j=0;j<2;j++)await q('.reveal').tap()
 await q('summary').last().tap()
 await check(2)
 await q('.turns button').last().tap()
 assert.equal(await q('svg.mini,.tryit,.reveal,.proof').count(),0)
 await q('.choices').getByRole('button',{name:l.options[(l.correct+1)%3],exact:true}).tap()
 assert.match(await q('.basic > [role=status]').innerText(),/检查/)
 if(await q('.probe').count()){
 await q('.probe summary').tap()
 await q('.probe button').first().tap()
 await q('.probe .explain').waitFor()
 await check('probe')
 }
 await q('.choices').getByRole('button',{name:l.options[l.correct],exact:true}).tap()
 assert.match(await q('.basic > [role=status]').innerText(),/答对/)
 await q('.basic summary').first().tap()
 await q('.recall input').fill('1/0')
 await q('.recall form button').tap()
 assert.match(await q('.recall [role=status]').innerText(),/不能是零/)
 await check(3)
 await q('header button').tap()
 assert.match(await q('[data-item='+id+']').innerText(),/需要巩固/)
 count++
 }catch(e){console.log('failed',w,id,e.message.slice(0,260));throw e}
 }
}
await p.reload()
await q('.cover').tap()
await q('.choices').waitFor()
await q('header button').tap()
await p.clock.install({time:new Date(Date.now()+86410000)})
await q('.bands button').first().tap()
await q('.filters button').nth(2).tap()
assert.equal(await q('[data-item]').count(),Object.values(lessons).filter(l=>l.stage===0).length)
await q('[data-item=dataTable]').tap()
await q('.recall input').fill('4/40')
await q('.recall form button').tap()
assert.match(await q('.basic').innerText(),/一周/)
assert.deepEqual(bad,[])
console.log('PASS',w,count)
await p.close()
}))}finally{await b.close()}
