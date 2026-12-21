import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const expected={normal:['AP','A','ABP'],parallel:['BC₁','内','否'],rec:['n＋1','1','3'],stop:['1/3','2/9','4/27','8/27'],pyramid:['AC','PB','AB'],focus26:['1','2','3'],point24:['9','12','0.5'],corner25:['10','1/9','9'],hinge:['2','8','3']}
const b=await chromium.launch({channel:'msedge'})
try{await Promise.all([320,390,1280].map(async width=>{
 const p=await b.newPage({offline:true,isMobile:width<600,hasTouch:true,viewport:{width,height:844}})
 p.setDefaultTimeout(3500)
 const q=s=>p.locator(s)
 await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
 await q('.bands button').nth(1).tap()
 await q('.filters button').nth(1).tap()
 for(const [id,row] of Object.entries(expected)){
 await q('[data-item='+id+']').tap()
 if(id==='pyramid'){
 const client=await p.context().newCDPSession(p),svg=q('.proof svg')
 await svg.evaluate(s=>s.scrollIntoView({block:'center'}))
 const before=await svg.innerHTML(),r=await svg.boundingBox()
 const x=r.x+r.width/2,y=r.y+r.height/2
 for(const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x:x+60,y:y+45}]],['touchEnd',[]]])await client.send('Input.dispatchTouchEvent',{type,touchPoints})
 await p.waitForTimeout(700)
 assert.notEqual(await svg.innerHTML(),before)
 await p.evaluate(()=>{for(const e of ['pointerdown','pointerup','click']) window.addEventListener(e,x=>console.log(e+x.target.innerText),{capture:true,once:true})})
 p.on('console',m=>console.log(width,m.text().slice(0,45)))
 await p.getByText('连 AC',{exact:true}).tap()
 await p.waitForTimeout(350)
 console.log(width,await q('.proof .explain').innerText())
 await p.screenshot({path:'research/foundation/touch'+width+'.png'})
 await q('.proof svg [stroke-dasharray]').waitFor({state:'attached'})
 if(width===390)await p.screenshot({path:'research/foundation/rotation.png'})
 }
 await q('.pathway button').nth(await q('.basic').count()?2:-1).tap()
 await q('.papercheck summary').tap()
 for(let i=0;i<row.length;i++){
 const input=q('.papercheck input'),btn=q('.papercheck form button')
 await input.fill('9999')
 await btn.tap()
 await q('.papercheck .clue').waitFor()
 await input.fill(row[i]);await btn.tap()
 await q('.papercheck .clue').waitFor({state:'hidden'})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 }
 assert.match(await q('.papercheck').innerText(),/关键结果已对上/)
 await q('header button').tap()
 }
 console.log('Proof PASS',width)
 await p.close()
}))}finally{await b.close()}
