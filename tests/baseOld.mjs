import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
const check={tancenter:"60",addition:"-3",trig:"2",tangent:"13",cosine:'60',area:'8',twice:'1/3',extend:'45',even:'270',speed:'1',complex:'1',median:'6',vector:'2',ratio:'2',distance:'1'}
const links={cosine:'area',twice:'extend',even:'speed',stop:'tail',tail:'conditional',parallel:'distance'}
try{await Promise.all([390,320,1280].map(async w=>{
const p=await b.newPage({viewport:{width:w,height:844},offline:true,isMobile:w<800,hasTouch:true})
p.setDefaultTimeout(3500)
const bad=[]
p.on('pageerror',e=>{bad.push(e.message);console.log(e.message.slice(0,110))})
p.on('request',e=>{if(/^http/.test(e.url()))bad.push(e.url())})
const q=s=>p.locator(s)
const shot=async s=>{if(w===390)await p.screenshot({path:'research/foundation/'+s+'.png'})}
await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
let count=0
for(let stage=0;stage<5;stage++){
 await q('.bands button').nth(stage).tap()
 if(stage===2)await shot('catalog')
 const items=await q('section button[data-item]').evaluateAll(els=>els.map(e=>e.dataset.item))
 for(let id of items){
 if((await q('[data-item='+id+'] .examtag').count())&&/^(dataTable|fraction|subset|complement|coordinates|basis|wind|mirror|squareI|divideI|input|period|sequence|sumDiff|cancel|chance|root|hinge|midpoint|cone|axes|focus26|point24|corner25|hyper|standard|classicProb|seqSum|vecCoord|derivMono|lineConic|expectVal|chiSquare|derivExt|vecNormal|vietaChord|compFunc|seqSplit|seqShift|derivParam|conicFixed|funcZero|logicUse|quadIneq|amgm|normalDist|counting|doubleAngle|commonTan|circumSphere|radian|special|power|rise|sign|line|pyramid|parabola|natural|domain|expMono|logOps|expBridge|expCross|rate|reverse|negative|common|expand|balance)$/.test(id))continue
 if(['normal','angle','ellipse','wave','slope'].includes(id))continue
 await q('[data-item='+id+']').tap()
 try{
 await q('.focus').waitFor()
 await q('.focus .pathway button').first().tap()
 assert((await q('.focus small').first().innerText()).includes(['0～40','40～60','60～80','80～100','100～120'][stage]),id)
 const n=await q('.focus .pathway button').count()
 for(let i=0;i<n-1;i++){
 if(i){await p.waitForTimeout(150);await q('.turns button').last().tap()}
 await q('.pathway button[aria-pressed=true]').filter({hasText:'第 '+(i+1)+' 步'}).waitFor()
 if(id==='area'){
 const f=p.frameLocator('iframe')
 const r=f.locator('input[type=range]')
 await r.first().waitFor()
 if(i===0){await r.nth(2).press('ArrowRight');await p.waitForTimeout(200)
 const stat=await f.locator('body').evaluate(()=>window.LAB.current.readout(window.__LAB.st))
 assert(Math.abs(stat.rc-3.04)<1e-6)}
 }
 if(i===1&&id==='twice')await p.getByText('原题角度',{exact:true}).tap()
 if(i===1&&['cosine','twice','area','distance','parallel','even','addition'].includes(id)||i===2&&['extend','speed','tancenter'].includes(id))await shot(id)
 const dims=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('.formula')).map(x=>x.scrollWidth-x.clientWidth)])
 if(Math.max(...dims)>2)bad.push([id,i,dims])
 if(await q('.katex-error').count())bad.push([id,i,'latex'])
 }
 await p.waitForTimeout(120);await q('.turns button').last().tap()
 if(check[id]){
 const input=q('.focus form input')
 for(let v of ['999',check[id]]){
 await input.fill(v);await q('form button').tap()
 assert.equal((await q('[role=status]').innerText()).includes('结果正确'),v!== '999')
 }}
 if(await q('.reveal').count())await q('.reveal').tap()
 await q('.focus summary').last().tap()
 if(id==='cosine')await shot('review')
 if(links[id]){
 await q('.jump').last().tap()
 assert((await q('.jump').first().innerText()).includes('回看'))
 await q('.jump').first().tap()
 }
 await q('header button').tap()
 count++
 }catch(e){console.log('failure',w,id,e.message.slice(0,190));throw e}
 }
}
assert.deepEqual(bad,[])
console.log('PASS',w,count)
await p.close()
}))}finally{await b.close()}
