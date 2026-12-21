import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({isMobile:true,offline:true,hasTouch:true,viewport:{width:360,height:780}})
p.setDefaultTimeout(3700)
const target=pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href
const client=await p.context().newCDPSession(p)
const q=s=>p.locator(s)
const shot=async s=>p.screenshot({path:'research/foundation/mob-'+s+'.png'})
for(const [stage,id] of [[0,'power'],[0,'midpoint'],[0,'input'],[0,'natural'],[0,'axes'],[1,'rate'],[1,'reverse'],[1,'parabola'],[1,'domain'],[1,'line']]){
 await p.goto(target+'#home')
 await p.reload()
 await q('.bands button').nth(stage).tap()
 await q('[data-item='+id+']').tap()
 const el=q('.basic input').first()
 await el.evaluate(e=>e.scrollIntoView({block:'center'}))
 await p.waitForTimeout(120)
 const box=await el.boundingBox(),before=await el.inputValue(),message=await q('.tryit').innerText()
 let left=Number(before)===60?.87:.05,right=left===.87?.1:.85
 const start=await p.evaluate(()=>scrollY)
 for(let i=0;i<=10;i++){
 const x=box.x+box.width*(left+(right-left)*i/10),y=box.y+box.height/2
 await client.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',touchPoints:[{x,y}]})
 }
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await p.waitForTimeout(150)
 const after=await el.inputValue()
 assert.notEqual(after,before,id)
 assert.notEqual(message,await q('.tryit').innerText(),id)
 assert.equal(start,await p.evaluate(()=>scrollY),id)
 console.log('drag',id,before,after)
 if(['midpoint','rate','parabola'].includes(id))await shot(id)
}
await p.reload()
await q('.bands button').first().tap()
await q('[data-item=dataTable]').tap()
await q('.pathway button').nth(2).tap()
await q('.readprompt summary').tap()
await q('.readprompt button').nth(1).tap()
await shot('terms')
await q('.pathway button').last().tap()
await q('.choices').getByText('12/50',{exact:true}).tap()
await q('.probe summary').tap()
await q('.probe button').first().tap()
await shot('diagnose')
await q('header button').tap()
await p.reload()
await q('.cover').tap()
assert.match(await q('.basic').innerText(),/合唱/)
console.log('PASS mobile')
}finally{await browser.close()}
