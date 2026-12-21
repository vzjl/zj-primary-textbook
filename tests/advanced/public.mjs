import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import QR from 'qrcode'
const url = process.argv[2] || 'http://127.0.0.1:4173/'
const prefix = process.argv[2] ? 'cloudbase' : 'public'
if(process.argv[2])assert.equal(new URL(url).protocol,'https:')

const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => console.error(e.message))
  p.on('requestfailed', (r) =>
    console.log('request failed', r.url().split('?')[0], r.failure()?.errorText),
  )
  const resp = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
  console.log(resp.status(), p.url().split('?')[0], await p.title())
  assert.equal(new URL(p.url()).origin, new URL(url).origin)
  await p.locator('[data-item=sets]').waitFor()
  assert.equal(await p.locator('.paths a').count(), 11)
  await QR.toFile('docs/advanced/'+(process.argv[2]?'腾讯云访问':'公开访问')+'.png', url, { width: 580, margin: 4 })
  await p.screenshot({ path: 'docs/advanced/'+prefix+'-catalog.png', fullPage: true })
  await p.locator('.catalog-head button').last().tap()
  await p.locator('[data-item=transfer]').tap()
  await p.locator('.segments button[aria-pressed=true]').waitFor()
  assert.equal(await p.locator('.segments button').last().getAttribute('aria-pressed'), 'true')
  await p.getByRole('link', { name: '课程目录' }).tap()
  await p.locator('.catalog-lead').getByText('换元 · 迁移解答').waitFor()
  await p.locator('[data-item=sets]').click()
  await p.locator('.venn').waitFor()
  await p.locator('.exp-link').click()
  await p.locator('[data-item=diag]').click()
  await p.locator('.diag-options').waitFor()
  console.log(
    'home, advanced OK',
    await p
      .locator('body')
      .innerText()
      .then((t) => t.slice(0, 190)),
  )
  await p.screenshot({ path: 'docs/advanced/'+prefix+'-390.png', fullPage: true })
  await p.locator('.level2:visible').tap()
  await p.locator('.options button').nth(1).tap()
  await p.locator('.predict button').first().tap()
  await p.locator('.canvas svg').nth(1).waitFor()
  await p.locator('.presets button').nth(2).tap()
  const check = async () => {
    await p.getByText('0.7574', { exact: true }).first().waitFor()
    assert.deepEqual(await p.locator('.measure b').allInnerTexts(), ['0.5', '1.4142', '0.7574'])
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await check()
  await p.waitForTimeout(450)
  await p.reload()
  await check()
  await p.locator('.linked').scrollIntoViewIfNeeded()
  await p.screenshot({ path: 'docs/advanced/'+prefix+'-graph.png' })
  console.log('PASS public visitor, linked graph, reload and width')
} finally {
  await browser.close()
}
