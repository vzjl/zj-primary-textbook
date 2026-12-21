import { chromium } from '@playwright/test'
const b = await chromium.launch({ channel: 'msedge' })
try {
  for (const width of [1366, 390, 320]) {
    const p = await b.newPage({
      viewport: { width, height: width < 400 ? 844 : 880 },
      isMobile: width < 600,
      hasTouch: width < 600,
    })
    p.setDefaultTimeout(4800)
    p.on('pageerror', (e) => console.log(e.message))
    await p.goto('http://127.0.0.1:4173/?unit=exp')
    const capture = async (name, loc) => {
      await p.evaluate(() => document.fonts.ready)
      const opt = { path: 'docs/advanced/' + name + '-' + width + '.png' }
      if (loc) await p.locator(loc).screenshot(opt)
      else await p.screenshot({ ...opt, fullPage: true })
    }
    await p.locator('.diag-options').waitFor()
    await capture('diagnosis')
    await p.locator('.level2:visible').click()
    await p.locator('.options button').nth(1).click()
    await p.locator('.predict button').first().click()
    await p.locator('.presets button').nth(2).click()
    await p.locator('.linked .outline').click()
    await p.waitForTimeout(350)
    await capture('dual', '.linked')
    await p.locator('.level3:visible').click()
    await p.locator('.steps-track button').nth(4).click()
    await capture('steps')
    await p.locator('.level4:visible').click()
    await p.locator('.segments button').last().click()
    await capture('transfer')
    await p.close()
  }
} finally {
  await b.close()
}
