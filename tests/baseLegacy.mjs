import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'msedge'})
try{
for(const w of [390,320,1280]){
 const p=await b.newPage({isMobile:w<500,hasTouch:true,offline:true,viewport:{width:w,height:844}})
 p.setDefaultTimeout(3500)
 const c=await p.context().newCDPSession(p)
 const bad=[]
 p.on('pageerror',e=>{bad.push(e.message); console.log('err',e.message.slice(0,80))})
 p.on('request',q=>{if(/^http/.test(q.url()))bad.push(q.url())})
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const tap=t=>p.getByRole('button',{name:t,exact:true}).first().tap()
 const home=async()=>{await p.waitForTimeout(260);await p.getByText('课程目录',{exact:true}).first().tap();await p.locator('.cover').waitFor()}
 const shot=async s=>{if(w===390)await p.screenshot({path:'research/foundation/old'+s+'.png'})}
 const drag=async el=>{
 await el.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(120)
 let box=await el.boundingBox()
 for(let k=0;k<=7;k++)await c.send('Input.dispatchTouchEvent',{type:k===0?'touchStart':k===7?'touchEnd':'touchMove',touchPoints:k===7?[]:[{x:box.x+box.width*(.22+.087*k),y:box.y+box.height*.49}]})
 await p.waitForTimeout(120)}
 await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
 await p.locator('.cover').waitFor()
 await fit();await shot('home');await tap('40～60');await p.locator('[data-item=normal]').tap()
 for(let i=0;i<11;i++){
 if([0,2,5,7].includes(i))await shot('step'+i)
 if(i===0){const view=p.locator('.prism');let before=await view.innerHTML();await drag(view);assert.notEqual(before,await view.innerHTML());await tap('放大');await tap('复位')}
 if(i===4)await tap('连 AC')
 if(i===6){await tap('PA');await tap('AB')}
 await fit()
 if(i!==10)await tap('下一步')
 }
 await home()
 for(let [key,band] of [['angle','100～120'],['wave','60～80'],['slope','60～80'],['ellipse','40～60']]){
 await tap(band)
 await p.locator('[data-item='+key+']').tap()
 const f=p.frameLocator('iframe')
 const range=f.locator('input[type=range]').first()
 await range.waitFor()
 await p.waitForTimeout(240)
 await fit()
 await shot(key)
 const dims=await f.locator('body').evaluate(e=>[e.scrollWidth,innerWidth,e.scrollHeight,innerHeight])
 console.log(w,key,dims);assert(dims[0]<=dims[1]&&dims[2]<=dims[3]+2)
 if(key!=='wave'){
 const checked=await f.locator('body').evaluate((el,key)=>{
 const m=window.LAB.current
 if(key==='slope')return [-2,0,1.5].every(x0=>[.02,.8,2].every(h=>{let v=m.readout({x0,h});return Math.abs(v.kL-x0/2+h/4)<1e-10&&Math.abs(v.kR-x0/2-h/4)<1e-10}))
 if(key==='angle')return [20,90,160].every(phi=>[-1,0,1].every(o=>Math.abs(m.readout({...m.state,phi,o}).planar-phi)<1e-10))
 return [0,1,2].every(c=>[0,.7,1.8].every(t=>Math.abs(m.readout({a:2,c,t}).sum-4)<1e-9))
 },key)
 assert(checked)
 }
 const canvas=f.locator(key==='wave'?'svg':'canvas').first()
 const hash=()=>canvas.evaluate(el=>el.tagName==='CANVAS'?el.toDataURL():el.innerHTML)
 const before=await hash(),v=await range.inputValue()
 await drag(range)
 assert.notEqual(v,await range.inputValue())
 assert(before!==await hash())
 if(key==='angle'||key==='ellipse'){let t=await hash();await drag(canvas);console.log(key,'touch',t!==await hash());assert(t!==await hash())}
 if(key==='ellipse'){
 const cr=f.locator('input[type=range]').nth(1)
 await cr.press('Home');await p.waitForTimeout(170);assert.match(await f.locator('#verdict').innerText(),/重合/)
 await f.getByText('c = a（退化）',{exact:true}).tap();await p.waitForTimeout(260)
 assert.match(await f.locator('#verdict').innerText(),/线段/)
 await f.getByText('c > a（不存在）',{exact:true}).tap()
 await p.waitForTimeout(300);assert.match(await f.locator('#verdict').innerText(),/不存在/)
 assert(await f.locator('#meter').isHidden())
 }
 await home()
 }
 await tap('0～40');await p.locator('[data-item=sets]').tap();await p.getByRole('button',{name:'5 号'}).tap();await home()
 await tap('80～100');await p.locator('[data-item=graphs]').tap();await p.locator('.options button').first().waitFor();await home()
 assert.deepEqual(bad,[]);await p.close()
}
}finally{await b.close()}
