import {expectedRecallAnswers} from '../scripts/recall-answers.mjs'
import {chromium} from '@playwright/test'
import {foundations} from '../src/foundations.ts'
import {numeric,recall} from '../src/recallData.ts'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(let t=0;t<5;t++){
 const answers=expectedRecallAnswers(t)
 for (const [id,f] of Object.entries(foundations)){
 const [prompt,x,why]=recall(id,t)
 assert(Math.abs(answers[id]-x)<1e-8,id)
 assert(!/undefined|NaN/.test(prompt+why))
 assert(f.options.length===3&&f.feedback.length===3&&f.options[f.correct])
 }
}
for(let [x,v] of [[' １／４ ',.25],['−2',-2],['20%',.2],['0.5',.5],[' 3 / 4 ',.75]])assert.equal(numeric(x),v)
for(let x of ['1/0','1//2','2 3','3e1','  ','3+1'])assert(!Number.isFinite(numeric(x)))
console.log('Recall PASS',Object.keys(foundations).length*5)
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width:360,height:800}})
p.setDefaultTimeout(3400)
const q=s=>p.locator(s)
const shot=async s=>p.screenshot({path:'research/foundation/'+s+'.png'})
await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
let all=[],routes=0
for(let stage=0;stage<5;stage++){
 await q('.bands button').nth(stage).tap()
 const inBand=await q('section [data-item]').evaluateAll(xs=>xs.map(x=>x.dataset.item))
 console.log('band',stage,inBand.length)
 all.push(...inBand)
 const picker=p.getByRole('combobox')
 if(!await picker.count())continue
 await picker.tap()
 const routesInBand=await p.getByRole('option').count()-1
 await p.getByRole('button',{name:'关闭目录选择'}).tap()
 for(let i=0;i<routesInBand;i++){
 routes++
 await picker.tap()
 await p.getByRole('option').nth(i+1).tap()
 const ids=await q('section [data-item]').evaluateAll(xs=>xs.map(x=>x.dataset.item))
 assert(ids.length>=2&&ids.length<=4&&ids.every(id=>inBand.includes(id)))
 assert(!/undefined/.test(await q('main').innerText()))
 if(i===0)await shot('route'+stage)
 assert(!ids.includes('sets'))
 await q('section [data-item]').first().tap()
 for(let k=0;k<ids.length;k++){
 if(await q('iframe').count())await p.waitForTimeout(350)
 assert.match(await q('.routed.routebox').innerText(),new RegExp('第 '+(k+1)+' /'))
 await q('.routed.routebox button').scrollIntoViewIfNeeded()
 await q('.routed.routebox button').tap()
 }
 await q('.cover').waitFor()
 }
 if(await q('.filters button').count())await q('.filters button').first().tap()
}
assert.equal(all.length,new Set(all).size)
for(const [id,f] of Object.entries(foundations)){
 assert(all.includes(id),id)
 assert(!f.back||all.includes(f.back),id+' prev')
 assert(all.includes(f.next),id+' next')
}
console.log('routes PASS',routes,all.length)
await q('.bands button').nth(1).tap()
for(const [id,action] of [['cone','展开侧面'],['parabola','向上开口'],['rate','End'],['reverse','4'],['wind','连起终点']]){
 await q('[data-item='+id+']').tap()
 if(action==='End')await q('input').press('End')
 else if(action==='4'){for(let j=0;j<3;j++)await q('input').press('ArrowRight')}
 else await p.getByRole('button',{name:action,exact:true}).tap()
 await p.waitForTimeout(220)
 await shot('check'+id)
 await q('header button').tap()
}
}finally{await b.close()}
