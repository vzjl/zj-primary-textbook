import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage({viewport:{width:360,height:780},offline:true,hasTouch:true,isMobile:true})
p.setDefaultTimeout(4000)
let errors=[]
p.on('request',r=>{if(r.url().startsWith('http')) errors.push('external')})
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{for(const key of ['localStorage','indexedDB'])Object.defineProperty(window,key,{get(){throw new DOMException('Storage disabled','SecurityError')}})})
await p.goto(pathToFileURL('delivery/拾阶数学·2027新高考全国Ⅰ卷完整版.html').href)
await p.locator('.cover').tap()
await p.locator('th button').nth(1).tap()
await p.locator('.turns button').last().tap()
await p.getByText(/禁止保存/).waitFor()
await p.locator('.pathway button').last().tap()
await p.getByText('12/30',{exact:true}).tap()
await p.getByText(/这次答对/).waitFor()
await p.locator('header button').tap()
await p.locator('.bands button').nth(1).tap()
await p.locator('[data-item=parallel]').tap()
await p.locator('svg.prism').waitFor()
assert.deepEqual(errors,[])
console.log('PASS storage blocked')
}finally{await b.close()}
