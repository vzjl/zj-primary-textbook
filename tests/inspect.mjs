import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'msedge' })
try {
  for (const [width, height] of [
    [1366, 900],
    [390, 844],
  ]) {
    const m = width < 600
    const p = await b.newPage({ viewport: { width, height }, isMobile: m, hasTouch: m })
    p.on('pageerror', (e) => console.log(e.message))
    p.on('console', (msg) => {
      if (msg.type() === 'error') console.log(msg.text().slice(0, 190))
    })
    await p.goto('http://127.0.0.1:4173/?unit=sets')
    await p.waitForSelector('.venn', { timeout: 4000 })
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: 'docs/start' + width + '.png', fullPage: true })
    if (!m) {
      for (const [title, action] of [
        ['二次函数', '拖动三个参数'],
        ['导数与切线', '两点连成割线'],
      ]) {
        await p.locator('.course').filter({ hasText: title }).click()
        await p.locator('.timeline button').filter({ hasText: action }).click()
        await p.waitForTimeout(650)
        await p.screenshot({ path: 'research/' + title + '.png', fullPage: true })
      }
    }
  }
} finally {
  await b.close()
}
