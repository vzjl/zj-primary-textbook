import { test, expect, type Page } from '@playwright/test'
import { grade } from '../../src/advanced/answers'
const url = '/?unit=exp'
const open = async (p: Page, n: number) => {
  await p.locator('.level' + n + ':visible').click()
}
const input = (p: Page) => p.getByLabel('填写答案')
const submit = async (p: Page) => {
  await p.locator('.check-answer').click()
}
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page: p }) => {
  const messages: string[] = []
  errors.set(p, messages)
  p.on('pageerror', (e) => messages.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1')) messages.push(r.url())
  })
  p.on('response', (r) => {
    if (r.status() >= 400) messages.push(r.url())
  })
  await p.goto(url)
  await p.locator('.diag-options').waitFor()
})
test.afterEach(async ({ page: p }) => {
  expect(errors.get(p)).toEqual([])
})
async function layout(p: Page) {
  await p.evaluate(() => document.fonts.ready)
  expect(
    await p.evaluate(() =>
      [
        document.documentElement.scrollWidth - innerWidth,
        ...[...document.querySelectorAll('.formula')].map((e) => e.scrollWidth - e.clientWidth),
      ].filter((n) => n > 1),
    ),
  ).toEqual([])
  await expect(p.locator('.katex-error')).toHaveCount(0)
  await expect(p.locator('article')).not.toContainText(/NaN|Infinity|undefined/)
}
async function shot(p: Page, name: string) {
  await p.waitForTimeout(200)
  await p.screenshot({ path: 'docs/advanced/' + name + '.png', fullPage: true })
}
async function touch(p: Page, n: number, delta: number) {
  const graph = p.locator('.dual-chart').nth(n)
  await graph.scrollIntoViewIfNeeded()
  const base = (await graph.locator('.canvas').boundingBox())!
  const dot = (await graph.locator('.dot').boundingBox())!
  const c = await p.context().newCDPSession(p)
  for (let i = 0; i <= 12; i++)
    await c.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [
        {
          x: dot.x + dot.width / 2 + (base.width * delta * i) / 12,
          y: dot.y + dot.height / 2 - (16 * i) / 12,
        },
      ],
    })
  await p.waitForTimeout(170)
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await c.detach()
  await p.waitForTimeout(420)
}
async function discover(p: Page) {
  await open(p, 2)
  await p.locator('.options button').first().click()
  await expect(p.locator('.feedback')).toContainText('翻倍')
  await p.locator('.options button').nth(1).click()
  await expect(p.locator('.canvas')).toHaveCount(0)
  await p.locator('.predict button').first().click()
  await expect(p.locator('.canvas svg')).toHaveCount(2)
}
test('four probes, targeted foundation and return, all foundation checks', async ({ page: p }) => {
  for (const n of [1, 3, 1, 2]) {
    await p.locator('.diag-options button').nth(n).tap()
    await p.locator('.proceed').tap()
  }
  await expect(p.locator('.diagnostic-summary')).toContainText('待确认')
  await shot(p, 'route')
  await p.locator('.proceed').click()
  await expect(p.locator('.topics [aria-pressed=true]')).toHaveText('二次函数')
  for (let i = 0; i < 4; i++) {
    await p.locator('.topics button').nth(i).click()
    if (i < 2) await p.locator('.quiz input').fill('4')
    else
      await p
        .locator('.quiz .options button')
        .nth(i === 2 ? 0 : 1)
        .click()
    await p.locator('.submit').click()
    await expect(p.locator('.quiz .ok')).toBeVisible()
    await layout(p)
  }
  await p.locator('.bottom .primary').click()
  await expect(p.locator('.diagnostic-summary')).toBeVisible()
  await p.reload()
  await expect(p.locator('.diagnostic-summary')).toBeVisible()
  await p.locator('.bottom .rewind').click()
  for (const n of [1, 2, 0, 2]) {
    await p.locator('.diag-options button').nth(n).click()
    await p.locator('.proceed').click()
  }
  await expect(p.locator('.proceed')).toHaveText('去分步训练')
})
test('two-way touch, gate, bounds, zoom, restore, explanation', async ({ page: p }) => {
  await discover(p)
  const read = p.locator('.measure b')
  await touch(p, 0, 0.5 / 5.71)
  expect(Math.abs(Number(await read.first().innerText()) - 0.5)).toBeLessThan(0.04)
  await expect(p.locator('.probe')).toContainText('低于 1')
  await p.locator('.presets button').nth(2).tap()
  await expect(read).toHaveText(['0.5', '1.4142', '0.7574'])
  await p.locator('.zoom').tap()
  await p
    .locator('.linked')
    .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 75))
  await p.screenshot({ path: 'docs/advanced/zoom.png' })
  await p.locator('.zoom').tap()
  await touch(p, 1, (2 - Math.sqrt(2)) / 5.82)
  expect(Math.abs(Number(await read.first().innerText()) - 1)).toBeLessThan(0.04)
  await p.locator('.linked .outline').tap()
  await p.locator('.linked-tools .segments button').first().tap()
  await expect(p.locator('.intervals .formula').nth(1)).toHaveAttribute(
    'data-latex',
    '(0,1]\\cup[2,+\\infty)',
  )
  await p.locator('.linked-tools .segments button').nth(1).tap()
  await expect(p.locator('.intervals .formula').last()).toHaveAttribute('data-latex', '(-\\infty,2]')
  await p.locator('.linked-tools .segments button').last().tap()
  for (const [a, b, c, pass] of [
    [-3, 0.125, 2.6406, true],
    [0, 1, 1, true],
    [1, 2, 1, true],
    [2, 4, 7, true],
    [2.12, +(2 ** 2.12).toFixed(4), +(4 ** 2.12 - 3 * 2 ** 2.12 + 3).toFixed(4), false],
  ] as const) {
    await p.locator('.slider input').fill(String(a))
    await expect(read).toHaveText([a, b, c].map(String))
    await expect(p.locator('.probe.out')).toHaveCount(pass ? 0 : 1)
  }
  await p.locator('textarea').fill('两个指数项有平方关系，指数函数取值为正。')
  await p.locator('.explanation button').click()
  await p.reload()
  await expect(p.locator('.explanation .ok')).toBeVisible()
  await expect(read.first()).toHaveText('2.12')
  await p.locator('.linked .rewind').click()
  await expect(read).toHaveText(['0', '1', '1'])
  await layout(p)
})
test('two guided sequences, first attempts, errors, hint, backtracking', async ({ page: p }) => {
  await open(p, 3)
  for (const [m, answers] of [
    ['main', ['-3', '1,2', '1', '-1,4', '(0,1]∪[2,4]', '(-∞,0]∪[1,2]']],
    ['practice', ['-6', '2,4', '1', '-2,8', '(0,2]∪[4,8]', '(-∞,1]∪[2,3]']],
  ] as const) {
    for (const [i, answer] of answers.entries()) {
      if (m === 'main' && i === 0) {
        await input(p).fill('3')
        await submit(p)
        await expect(p.locator('.feedback')).toContainText('减号')
        await p.locator('.hint').click()
        await p.locator('.hint').click()
        await p.locator('.aux button').first().click()
        await p.locator('.bottom .primary').click()
        await expect(input(p)).toHaveValue('3')
        await expect(p.locator('.tip')).toHaveCount(2)
        await p.locator('.demonstration').tap()
        await expect(p.locator('.note-box')).toContainText('对照示范')
      }
      if (m === 'main' && i === 4) {
        await input(p).fill('[0,1]∪[2,4]')
        await submit(p)
        await expect(p.locator('.feedback')).toContainText('不能')
        await shot(p, 'wrong')
      }
      if (i === 2) await p.locator('.solve .options button').nth(1).click()
      else await input(p).fill(answer)
      await submit(p)
      await expect(p.locator('.solve .ok')).toBeVisible()
      await layout(p)
      await p.locator('.proceed').click()
    }
  }
  await expect(p.locator('.paper-title')).toBeVisible()
  await p.getByText('学习记录', { exact: true }).click()
  await expect(p.locator('dialog')).toContainText('4 / 6 无提示首答正确')
})
test('paper transfer and delayed review, no premature answers', async ({ page: p }) => {
  await p.clock.install({ time: new Date('2026-12-13T10:00:00Z') })
  await open(p, 5)
  await expect(p.locator('.pending')).toBeVisible()
  await open(p, 4)
  await expect(p.locator('.hint,.linked,.self,.tip,.board')).toHaveCount(0)
  await input(p).fill('(-∞,0]∪[1,2]')
  await submit(p)
  await expect(p.locator('.feedback')).toContainText('纸上作答')
  await p.locator('textarea').fill('第一遍按原题填写')
  await submit(p)
  await expect(p.locator('.feedback')).toContainText('独立检查')
  await input(p).fill('［2，3］ U （－∞，0］')
  await submit(p)
  await expect(p.locator('.self')).toBeVisible()
  await expect(p.locator('.subtle')).toContainText('首答不正确')
  await p.locator('.self input').first().check()
  await p.locator('.proceed').click()
  await p.locator('textarea').fill('按递减函数反向回代，验两个边界。')
  await input(p).fill('[-2,-1]∪[0,+∞)')
  await submit(p)
  await expect(p.locator('.self')).toContainText('关系反向')
  await p.locator('.proceed').click()
  await expect(p.locator('.pending')).toContainText('开放时间')
  await p.clock.fastForward(23 * 3600 * 1000)
  await p.reload()
  await expect(p.locator('.pending')).toBeVisible()
  await p.clock.fastForward(3601 * 1000)
  await p.reload()
  await expect(p.locator('.paper-title')).toContainText('隔日')
  await expect(p.locator('.hint,.linked,.self,.tip,.board')).toHaveCount(0)
  await p.locator('textarea').fill('常数前有系数 2，左侧正根为二分之一。')
  await input(p).fill('(-∞,-1]∪[1,2]')
  await submit(p)
  await expect(p.locator('.self')).toContainText('负指数')
  await p.getByText('学习记录', { exact: true }).click()
  await expect(p.locator('dialog')).toContainText('订正后正确')
  await shot(p, 'records')
})
test('reject endpoint and invalid formats; merge unions', () => {
  const a = '(-∞,0]∪[1,2]'
  for (const v of [
    '(-∞,0]∪[1,2)',
    '(0,1]∪[2,4]',
    '(-∞,0)∪[1,2]',
    '[-∞,0]∪[1,2]',
    '(-∞,2]',
    '',
    '[1,2]∪',
  ])
    expect(grade('set', v, a)).not.toBe('right')
  for (const v of ['[1,2]U(-inf,0]', '(-∞,-1]∪(-1,0]∪[1,2]']) expect(grade('set', v, a)).toBe('right')
})
for (const width of [320, 375, 390, 430, 1366])
  test('responsive ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: width === 320 ? 660 : 850 })
    await layout(p)
    await open(p, 1)
    for (let k = 0; k < 4; k++) {
      await p.locator('.topics button').nth(k).click()
      await layout(p)
    }
    await discover(p)
    await p.locator('.presets button').nth(2).click()
    await p.locator('.linked .outline').click()
    await layout(p)
    await open(p, 3)
    for (let k = 0; k < 6; k++) {
      await p.locator('.steps-track button').nth(k).click()
      await layout(p)
    }
    await open(p, 4)
    await layout(p)
    await p.locator('.segments button').last().click()
    await layout(p)
    await open(p, 5)
    await layout(p)
    await p.locator('.brand').click()
    await p.locator('[data-item=sets]').click()
    await expect(p.locator('.venn')).toBeVisible()
    await layout(p)
    await p.locator('.exp-link').click()
    await p.locator('[data-item=recall]').click()
    await expect(p.locator('.pending')).toBeVisible()
  })
