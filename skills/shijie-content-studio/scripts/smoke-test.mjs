#!/usr/bin/env node
/**
 * 拾阶离线 HTML · 自动化浏览器渲染与交互冒烟验收脚本
 * 用法：node scripts/smoke-test.mjs <path/to/offline.html> [--ids id1,id2] [--search 关键词]
 */
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const htmlArg = args.find((a) => !a.startsWith('--'))
if (!htmlArg) {
  console.error('用法：node scripts/smoke-test.mjs <path/to/offline.html> [--ids id1,id2] [--search 关键词]')
  process.exit(1)
}
const htmlPath = path.resolve(htmlArg)
if (!fs.existsSync(htmlPath)) {
  console.error(`找不到 HTML 文件：${htmlPath}`)
  process.exit(1)
}
const idsIdx = args.indexOf('--ids')
const targetIds = idsIdx >= 0 && args[idsIdx + 1] ? args[idsIdx + 1].split(',').map((s) => s.trim()).filter(Boolean) : []
const searchIdx = args.indexOf('--search')
const searchWord = searchIdx >= 0 && args[searchIdx + 1] ? args[searchIdx + 1] : ''

const { chromium } = await import('playwright')
const url = pathToFileURL(htmlPath).href
const browser = await chromium.launch({ channel: 'msedge', headless: true }).catch(() => chromium.launch({ headless: true }))

const errors = []
const externalReqs = []
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`) })
page.on('request', (req) => {
  const u = req.url()
  if (/^https?:\/\//i.test(u)) externalReqs.push(u)
})

await page.goto(url, { waitUntil: 'load' })
await page.waitForSelector('button[data-item], a[data-item]', { timeout: 10000 })
const totalItems = await page.locator('button[data-item], a[data-item]').count()
console.log(`✅ 首页正常渲染，当前阶段可见课程入口：${totalItems} 个`)

// 检查手机竖屏横向溢出
const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)
if (mobileOverflow) errors.push('首页在 390px 手机竖屏宽度存在横向溢出！')
else console.log('✅ 390px 手机竖屏排版无横向溢出')

// 检查关键词搜索
if (searchWord) {
  await page.fill('input[type="search"]', searchWord)
  const hitCount = await page.locator('.s-hit').count()
  if (hitCount < 1) errors.push(`首页搜索 "${searchWord}" 无命中结果！`)
  else console.log(`✅ 首页搜索 "${searchWord}" 命中 ${hitCount} 项`)
  await page.click('.s-clear')
}

// 逐一验收目标知识点（若未传 --ids，则自动测首页第 1 个按钮课程）
const idsToTest = targetIds.length
  ? targetIds
  : [await page.locator('button[data-item]').first().getAttribute('data-item')]

for (const id of idsToTest) {
  if (!id) continue
  const btn = page.locator(`button[data-item="${id}"]`).first()
  if ((await btn.count()) === 0) {
    // 尝试用搜索框跳转
    await page.fill('input[type="search"]', id)
    if ((await page.locator('.s-hit').count()) > 0) {
      await page.locator('.s-hit').first().click()
    } else {
      errors.push(`首页目录与搜索均找不到知识点：${id}`)
      continue
    }
  } else {
    await btn.click()
  }
  await page.waitForSelector('h1', { timeout: 8000 })
  const titleText = await page.locator('h1').innerText()

  // 检查 4 步导航按钮
  const stepBtns = page.locator('.pathway button')
  const stepCount = await stepBtns.count()
  if (stepCount < 2) errors.push(`[${id}] 缺少步骤导航按钮`)

  // 若有互动图按钮，点击第二个按钮测试互动切换
  const tryBtns = page.locator('.tryit .tools button')
  if ((await tryBtns.count()) >= 2) {
    await tryBtns.nth(1).click()
  }

  // 逐个步骤点击验证
  for (let s = 1; s < stepCount; s++) {
    await stepBtns.nth(s).click()
    // 第 3 步若存在真题讲解折叠框，尝试展开
    if (s === 2 && (await page.locator('details.walkthrough summary').count()) > 0) {
      await page.locator('details.walkthrough summary').first().click()
    }
    // 第 4 步若有选择题选项，点击第一个选项验证反馈不崩溃
    if (s === stepCount - 1 && (await page.locator('.choices button').count()) > 0) {
      const optCount = await page.locator('.choices button').count()
      await page.locator('.choices button').first().click()
      const statusCount = await page.locator('[role="status"]').count()
      if (statusCount < 1) errors.push(`[${id}] 自测选择后未出现反馈提示`)
      console.log(`✅ [${id}] "${titleText}" 四步渲染 + 互动 + ${optCount} 选项自测均正常`)
    }
  }

  // 返回目录
  const backBtn = page.getByRole('button', { name: '课程目录' })
  if ((await backBtn.count()) > 0) await backBtn.click()
}

// 1280px 桌面宽度检查
await page.setViewportSize({ width: 1280, height: 800 })
const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)
if (desktopOverflow) errors.push('首页在 1280px 桌面宽度存在横向溢出！')
else console.log('✅ 1280px 桌面宽度排版无横向溢出')

await browser.close()

if (externalReqs.length) {
  errors.push(`检测到外部网络请求（违反纯离线要求）：${externalReqs.join(', ')}`)
} else {
  console.log('✅ 100% 纯离线运行，0 外部网络请求')
}

if (errors.length) {
  console.error('\n❌ 冒烟验收发现问题：')
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}
console.log('\n🎉 离线 HTML 全项浏览器冒烟验收通过（0 报错）！')
