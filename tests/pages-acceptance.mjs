import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { build } from 'vite'
import { chromium, webkit, expect } from '@playwright/test'
import { foundations } from '../src/foundations.ts'

const widths = [320,360,390,430,768,1280]
const screenshotDir = '.local/v2027_5_screenshots'
await mkdir(screenshotDir,{recursive:true})
const root = resolve('web')
const scope = '/ShiJieMath/'
const types = {html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf',webp:'image/webp'}
const originalWorker = await readFile(resolve(root,'sw.js'),'utf8')
const cachedPaths = [...originalWorker.matchAll(/url:"([^"]+)"/g)].map(([,path])=>path)
const siteFiles = (await readdir(root,{recursive:true})).map(path=>path.replaceAll('\\','/'))
  .filter(path=>/\.[a-z\d]+$/i.test(path)&&!/^sw\.js$|^workbox-.*\.js$/.test(path))
assert.deepEqual(cachedPaths.sort(),siteFiles.sort())
assert(cachedPaths.includes('cache-cleanup.js'))
const expectFailure = originalWorker.replace('precacheAndRoute([','precacheAndRoute([{url:"missing-probe.html",revision:"test-fail"},')
assert.notEqual(expectFailure,originalWorker)
let worker = originalWorker
let failObsoleteCacheDeletion = false
const galleryBuild = await build({configFile:false,publicDir:false,logLevel:'error',
 build:{write:false,assetsInlineLimit:10_000_000,cssCodeSplit:false,modulePreload:false,
  rollupOptions:{input:'tests/math-gallery.tsx',output:{format:'iife',codeSplitting:false}}}})
const galleryScript = galleryBuild.output.find(x=>x.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
const galleryStyles = galleryBuild.output.find(x=>x.fileName.endsWith('.css')).source
const server = createServer(async (req,res)=>{
 const url = new URL(req.url,'http://localhost')
 if (!url.pathname.startsWith(scope)) return res.writeHead(404).end()
 let file = decodeURIComponent(url.pathname.slice(scope.length))
 if (!file||file.endsWith('/')) file += 'index.html'
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',types[file.split('.').at(-1)] || 'application/octet-stream')
 if (file==='sw.js') return res.end(worker)
 if (file==='cache-cleanup.js' && failObsoleteCacheDeletion) {
  const cleaner=await readFile(resolve(root,file),'utf8')
  return res.end("const originalDelete = caches.delete.bind(caches); caches.delete = name => name.startsWith('shijie-math-precache-v1-') ? Promise.reject(Error('test cleanup failure')) : originalDelete(name);\n"+cleaner)
 }
 if (file==='math-gallery-test.html') return res.end(`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${galleryStyles}</style><div id="root"></div><script>${galleryScript}</script>`)
 const path = resolve(root,file)
 if (!path.startsWith(root+sep)) return res.writeHead(404).end()
 try {res.end(await readFile(path))} catch {res.writeHead(404).end()}
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url = `http://127.0.0.1:${server.address().port}${scope}`
async function hit(page,id) {
 const button=page.locator('[data-item="'+id+'"]')
 if (await button.count()) return button.click()
 await page.getByRole('searchbox').fill(foundations[id]?.name || id)
 return page.locator('.s-hit').first().click()
}
const backToCatalog = p => p.locator('header').getByRole('button',{name:'课程目录'}).click()
const caption = (p,text) => p.locator('.pwa-status').getByRole('status').filter({hasText:text})
const screenshot = (locator,file) => locator.screenshot({path:`${screenshotDir}/${file}.png`,animations:'disabled'})
const noHorizontalScroll = loc => loc.evaluate(el=>el.scrollWidth <= el.clientWidth+2)
async function waitForProgress(page,key,field,value) {
 await page.waitForFunction(async ({key,field,value})=>{
  const db=await new Promise((resolve,reject)=>{
   const open=indexedDB.open('shijie-math',1)
   open.onsuccess=()=>resolve(open.result)
   open.onerror=()=>reject(open.error)
  })
  try {
   const result=await new Promise((resolve,reject)=>{
    const read=db.transaction('progress').objectStore('progress').get(key)
    read.onsuccess=()=>resolve(read.result)
    read.onerror=()=>reject(read.error)
   })
   return result?.[field]===value
  } finally {db.close()}
 },{key,field,value})
}
async function backup(page) {
 const panel=page.locator('.backup')
 const summary=panel.locator('summary')
 if (!(await panel.getAttribute('open')!==null)) await summary.click()
 const exported=page.waitForEvent('download')
 await panel.getByRole('button',{name:'导出进度'}).click()
 return readFile(await (await exported).path(),'utf8')
}
async function restore(page,raw) {
 const panel=page.locator('.backup')
 if (await panel.getAttribute('open')===null) await panel.locator('summary').click()
 await panel.locator('input[type=file]').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(raw)})
 await expect(panel.getByRole('status')).toContainText('校验通过')
 await Promise.all([page.waitForEvent('load'),panel.getByRole('button',{name:'确认恢复'}).click()])
}

async function pwa(browser,label) {
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,acceptDownloads:true})
 const p=await context.newPage()
 const outbound=[],errors=[]
 p.on('request',request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith(url))outbound.push(new URL(request.url()).origin)})
 p.on('pageerror',error=>errors.push(error.message))
 try {
  await p.goto(url)
  await caption(p,'课程已缓存').waitFor()
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  const manifest=await (await p.request.get(url+'manifest.webmanifest')).json()
  assert.equal(await p.title(),'拾阶数学·2027 新高考全国Ⅰ卷')
  await expect(p.locator('.trial header')).toContainText('全国Ⅰ卷·2027')
  assert.equal(manifest.name,'拾阶数学·2027 新高考全国Ⅰ卷')
  assert.equal(manifest.id,scope)
  assert.equal(manifest.scope,scope)
  assert.equal(manifest.start_url,scope)
  assert.equal(manifest.theme_color,'#f7f8f4')
  assert.equal(await p.locator('link[rel=apple-touch-icon]').getAttribute('sizes'),'180x180')
  for(const icon of [...manifest.icons.map(x=>x.src),'icons/apple-touch-icon.png']){
    const png=await (await p.request.get(url+icon)).body()
    const size=icon.includes('512')?512:icon.includes('192')?192:180
    assert.equal(png.readUInt32BE(16),size)
    assert.equal(png.readUInt32BE(20),size)
  }
  await context.setOffline(true)
  await p.reload()
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await hit(p,'dataTable')
  await p.getByRole('button',{name:'自测',exact:true}).click()
  await p.locator('.choices').getByText(foundations.dataTable.options[foundations.dataTable.correct],{exact:true}).click()
  await backToCatalog(p)
  const original=await backup(p)
  assert.equal(JSON.parse(JSON.parse(original).local['base-v1-dataTable']).first,true)
  await p.evaluate(()=>localStorage.removeItem('base-v1-dataTable'))
  await restore(p,original)
  assert.deepEqual(JSON.parse(await backup(p)),JSON.parse(original))
  await p.getByRole('searchbox').fill('二次函数')
  await p.locator('.s-hit').first().waitFor()
  await p.locator('[data-item=sets]').click()
  await p.locator('.lab svg').first().waitFor()
  await p.goto(url+'?unit=quad')
  await p.locator('.lab').waitFor()
  await waitForProgress(p,'v1','course','quad')
  await p.goto(url+'?unit=exp&part=graphs')
  await p.locator('header').getByText('拾阶数学').waitFor()
  await waitForProgress(p,'exp-v1','page',2)
  await p.goto(url)
  for (const demo of ['physics-newton2','history-shangyang']) {
    await p.goto(url+'demos/'+demo+'/')
    await p.locator('.cover').click()
    await p.locator('.leaf h1').waitFor()
  }
  await p.goto(url)
  const preUpdate = JSON.parse(await backup(p))
  assert.equal(preUpdate.progress.v1.course,'quad')
  assert.equal(preUpdate.progress['exp-v1'].page,2)
  await restore(p,JSON.stringify(preUpdate))
  assert.deepEqual(JSON.parse(await backup(p)),preUpdate)
  if(label==='Chromium'){
   await caption(p,'课程已缓存').waitFor()
   await p.locator('.pwa-status').getByRole('button',{name:/检查更新|重试/}).click()
   await caption(p,'当前离线').waitFor()
   await context.setOffline(false)
   worker=expectFailure
   await p.getByRole('button',{name:'重试'}).click()
   await caption(p,'新版缓存失败').waitFor()
   await context.setOffline(true)
   await p.reload()
   assert.deepEqual(JSON.parse(await backup(p)),preUpdate)
   await context.setOffline(false)
   const oldCache='shijie-math-precache-v1-'+url
   await p.evaluate(name=>caches.open(name).then(()=>true),oldCache)
   failObsoleteCacheDeletion=true
   worker=originalWorker+'\n/* sw update fixture */'
   await p.locator('.pwa-status').getByRole('button',{name:/检查更新|重试/}).click()
   const update=p.getByRole('button',{name:'载入新版'})
   await update.waitFor()
   await Promise.all([p.waitForEvent('load'),update.click()])
   assert.deepEqual(JSON.parse(await backup(p)),preUpdate)
   assert(await p.evaluate(name=>caches.has(name),oldCache))
   failObsoleteCacheDeletion=false
   worker=originalWorker+'\n/* sw cleanup retry fixture */'
   await p.locator('.pwa-status').getByRole('button',{name:/检查更新|重试/}).click()
   await update.waitFor()
   await Promise.all([p.waitForEvent('load'),update.click()])
   assert(!(await p.evaluate(name=>caches.has(name),oldCache)))
   worker=originalWorker
  }
  assert.deepEqual(outbound,[])
  assert.deepEqual(errors,[])
  console.log('PASS',label,'Pages path, manifest/icons, cache activation, offline lessons and demos, progress backup restore',label==='Chromium'?'and failed/successful SW update':'')
 } finally {await context.close()}
}

async function widthsCheck(browser) {
 for(const width of widths){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<640,deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  try {
   await p.goto(url)
   const picker=p.getByRole('combobox')
   await picker.click()
   await expect(picker).toHaveAttribute('aria-expanded','true')
   if(width<640) {
    await expect(p.getByRole('dialog')).toBeVisible()
    await p.getByRole('dialog').screenshot({path:`${screenshotDir}/picker-${width}.png`,animations:'disabled'})
    await p.keyboard.press('Escape')
    await expect(picker).toHaveAttribute('aria-expanded','false')
    await picker.click()
    await p.goBack()
    await expect(picker).toHaveAttribute('aria-expanded','false')
    await picker.click()
    await p.mouse.click(12,12)
    await expect(picker).toHaveAttribute('aria-expanded','false')
    await picker.click()
    await p.getByRole('option').nth(1).click()
   } else {
    await expect(p.getByRole('dialog')).toHaveCount(0)
    await p.keyboard.press('End')
    await expect(picker).toHaveAttribute('aria-activedescendant',await p.getByRole('option').last().getAttribute('id'))
    await p.keyboard.press('Home')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
   }
   await expect(picker).toHaveAttribute('aria-expanded','false')
   await expect(picker).not.toHaveAccessibleName(/每组/)
   if(width>=640) {
    await picker.click()
    await screenshot(p.locator('.catalog-picker-dropdown'),`picker-${width}`)
    await p.keyboard.press('Escape')
   }
   const physics='demos/physics-newton2/'
   await p.goto(url+physics)
   await p.locator('.cover').click()
   const lab=p.locator('.newton-lab')
   const svg=lab.locator('svg')
   const right=p.getByRole('slider',{name:'向右拉力 F1'})
   let key=0
   for(const state of [
    {name:'right',net:6,left:1,right:1},
    {name:'left',net:-2,left:1,right:1},
    {name:'balance',net:0,left:1,right:1},
    {name:'removed',net:-4,left:1,right:0},
   ]){
    if (key===1) {await right.press('Home');await right.press('ArrowRight')}
    if (key===2) await right.press('ArrowRight')
    if (key===3) await p.getByRole('button',{name:'撤去 F₁ 瞬间',exact:true}).click()
    await expect(lab.locator('.newton-equations span').first()).toContainText(`= ${state.net} N`)
    await expect(svg.locator('[data-arrow=left]')).toHaveCount(state.left)
    await expect(svg.locator('[data-arrow=right]')).toHaveCount(state.right)
    await expect(svg.locator('[data-arrow=acceleration]')).toHaveCount(state.net===0?0:1)
    const geometry=await svg.evaluate(element=>{
     const bounds=element.getBBox()
     const acceleration=element.querySelector('[data-acceleration]').getBBox()
     const block=element.querySelector('[data-block]').getBBox()
     const scale=element.getBoundingClientRect().width/440
     const labels=[...element.querySelectorAll('text')].filter(n=>/^F[₁₂]/.test(n.textContent)).map(n=>n.getBBox())
     const a=element.querySelector('[data-arrow=acceleration] line')
     return {width:bounds.width, gap:(block.y-acceleration.y-acceleration.height)*scale,
      horizontal:labels.every(label=>label.x>=14&&label.x+label.width<=426),
      side:a?Math.sign(Number(a.getAttribute('x2'))-220):0}
    })
    assert(geometry.width<=440 && geometry.horizontal && geometry.gap>=24,`${width} ${state.name}: ${JSON.stringify(geometry)}`)
    assert.equal(geometry.side,Math.sign(state.net))
    assert(await noHorizontalScroll(lab))
    await screenshot(lab,`physics-${width}-${state.name}`)
    key++
   }
   await p.goto(url+'demos/history-shangyang/')
   await p.locator('.cover').click()
   assert(await noHorizontalScroll(p.locator('main')))
   const historyShot=async view=>{
    await p.evaluate(()=>window.scrollTo(0,0))
    await p.screenshot({path:`${screenshotDir}/history-${width}-${view}.png`,fullPage:true,animations:'disabled'})
   }
   await historyShot('intro')
   for(const [text,name] of [['② 核心措施','measures'],['③ 影响与局限','results'],['④ 分封 vs 县制','compare']]){
    await p.getByRole('button',{name:text,exact:true}).click()
    await historyShot(name)
   }
   await p.getByRole('button',{name:'真题',exact:true}).click()
   await p.getByText('展开可视化史料拆解',{exact:false}).click()
   await historyShot('source')
   await p.getByRole('button',{name:'自测',exact:true}).click()
   await p.getByRole('button',{name:'展开辅助图'}).click()
   await p.locator('.choices button').first().click()
   assert(await noHorizontalScroll(p.locator('main')))
   await historyShot('quiz')
   await p.goto(url+'math-gallery-test.html')
   await expect(p.locator('[data-math-figure]')).toHaveCount(28)
   for(const helper of await p.getByRole('button',{name:'展开辅助图'}).all()) await helper.click()
   for(const figure of await p.locator('[data-math-figure]').all()) assert(await noHorizontalScroll(figure))
   for(const group of [0,1,2,3]) {
    const count=7
    const first=group*count
    const ids=await p.locator('[data-math-figure]').evaluateAll((items,{first,count})=>items.slice(first,first+count).map(el=>el.dataset.mathFigure),{first,count})
    await p.locator('[data-math-figure]').evaluateAll((items,ids)=>{for(const item of items)item.hidden=!ids.includes(item.dataset.mathFigure)},ids)
    await screenshot(p.locator('main'),`math-${width}-${group+1}`)
   }
   assert.deepEqual(errors,[])
   console.log('PASS',width,'picker, 4 force states, 6 history views, 28 math figure groups')
  } finally {await p.close()}
 }
}

try {
 const browser=await chromium.launch({channel:'msedge'})
 try { await pwa(browser,'Chromium'); if (!process.argv.includes('--pwa-only')) await widthsCheck(browser) } finally {await browser.close()}
 if (process.argv.includes('--webkit')) {
  const apple=await webkit.launch()
  try {await pwa(apple,'WebKit')} finally {await apple.close()}
 }
} finally {await new Promise(resolve=>server.close(resolve))}
