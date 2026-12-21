import { test, expect, type Page, type Locator } from '@playwright/test'
import { courses } from '../src/content'
import { equivalent } from '../src/grade'
const errors = new Map<Page, string[]>()
test.beforeEach(async ({ page: p }) => {
  const err: string[] = []
  errors.set(p, err)
  p.on('pageerror', (e) => err.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) err.push(r.url() + ' ' + r.status())
  })
  p.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith('http://127.0.0.1'))
      err.push('external ' + r.url())
  })
  await p.goto('/?unit=sets')
  await p.locator('article').waitFor()
})
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
})
async function shot(p: Page, name: string) {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'docs/' + name + '.png', fullPage: true })
}
async function size(p: Page) {
  expect(
    await p.evaluate(() =>
      [
        document.documentElement.scrollWidth - innerWidth,
        ...Array.from(document.querySelectorAll('.formula')).map((x) =>
          Math.max(0, x.scrollWidth - x.clientWidth - 1),
        ),
      ].some((x) => x > 0),
    ),
  ).toBeFalsy()
  await expect(p.locator('.katex-error')).toHaveCount(0)
  await expect(p.locator('article')).not.toContainText(/NaN|Infinity|undefined/)
}
async function select(p: Page, i: number, j?: number) {
  const mobile = p.viewportSize()!.width <= 840
  if (mobile) await p.locator('.menu').click()
  const region = p.locator(mobile ? 'dialog' : 'aside')
  await region.locator('.course').nth(i).click()
  if (j !== undefined) {
    if (mobile) await p.locator('.menu').click()
    await region.locator('.timeline button').nth(j).click()
  }
}
async function touch(p: Page, loc: Locator, dx: number, dy: number) {
  const c = await p.context().newCDPSession(p)
  const r = (await loc.boundingBox())!
  for (let i = 0; i <= 10; i++) {
    const x = r.x + r.width / 2 + (dx * i) / 10,
      y = r.y + r.height / 2 + (dy * i) / 10
    await c.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [{ x, y }],
    })
  }
  await p.waitForTimeout(170)
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await c.detach()
  await p.waitForTimeout(530)
}
async function place(p: Page, n: number, x: number, y: number) {
  const d = p.getByRole('button', { name: n + ' 号', exact: true })
  const src = (await d.boundingBox())!,
    dst = (await p.locator('.venn').boundingBox())!
  await touch(
    p,
    d,
    dst.x + (x / 480) * dst.width - src.x - src.width / 2,
    dst.y + (y / 310) * dst.height - src.y - src.height / 2,
  )
}
async function fill(p: Page, v: string) {
  await p.locator('math-field').click({ position: { x: 30, y: 30 } })
  await p.waitForTimeout(260)
  await p.keyboard.press('Control+a')
  await p.keyboard.type(v)
  await p.locator('h3').click()
  await p.waitForTimeout(350)
}
test('touch drag, reset, hints, diagnosis, jump back, restore', async ({ page: p }) => {
  await place(p, 5, 240, 110)
  await expect(p.locator('.r3')).toHaveCount(2)
  await place(p, 6, 343, 103)
  await expect(p.locator('.ok')).toBeVisible()
  await expect(p.locator('.lists .formula').last()).toHaveAttribute('data-latex', '\\{3,4,5,6\\}')
  await shot(p, 'sets')
  await p.reload()
  await expect(p.locator('.ok')).toBeVisible()
  await p.locator('.reset').tap()
  await expect(p.locator('.r0')).toHaveCount(2)
  await p.getByRole('button', { name: '5 号' }).tap()
  await p.locator('.zones button').last().tap()
  await place(p, 6, 343, 103)
  await p.locator('.next').scrollIntoViewIfNeeded()
  await p.locator('.next').tap()
  await p.locator('.hint').tap()
  await p.locator('.hint').tap()
  await expect(p.locator('.quiz .tip')).toHaveCount(2)
  await p.locator('.options button').first().tap()
  await p.locator('.submit').tap()
  await p.locator('.feedback button').tap()
  await p.locator('.diagnosis .zones button').last().tap()
  await shot(p, 'diagnosis')
  await p.locator('.diagnosis .outline').tap()
  await expect(p.locator('h2').first()).toContainText('认识集合')
  await p.locator('.back').tap()
  await expect(p.locator('.diagnosis')).toBeVisible()
  await p.locator('.options button').first().tap()
  await p.locator('.options button').nth(2).tap()
  await p.locator('.options button').nth(4).tap()
  await p.locator('.submit').tap()
  await expect(p.locator('.ok')).toBeVisible()
  await p.locator('.next').scrollIntoViewIfNeeded()
  await p.locator('.next').tap()
  await place(p, 3, 115, 160)
  await expect(p.locator('.lists .formula').first()).toHaveAttribute('data-latex', 'A\\cap B=\\{5\\}')
  await expect(p.locator('.lists .formula').last()).toHaveAttribute(
    'data-latex',
    'A\\cup B=\\{1,2,3,4,5,6\\}',
  )
})
test('mobile quadratic touch sliders and boundary cases', async ({ page: p }) => {
  await select(p, 1, 2)
  const [a, b, c] = await Promise.all([0, 1, 2].map(async (n) => p.locator('input[type=range]').nth(n)))
  await a.waitFor()
  const curve = p.locator('.board path[stroke="#12785f"]').first()
  const original = await curve.getAttribute('d')
  await touch(p, a, -45, 0)
  await expect(p.locator('.equation .formula')).toHaveAttribute('data-latex', 'y=-x^2')
  expect(await curve.getAttribute('d')).not.toEqual(original)
  await a.fill('1')
  await b.fill('-2')
  await c.fill('-3')
  await expect(p.locator('.data')).toContainText('顶点 (1, -4)')
  await expect(p.locator('.data')).toContainText('(-1, 0)、(3, 0)')
  await shot(p, 'quadratic')
  await p.reload()
  await expect(p.locator('.data')).toContainText('顶点 (1, -4)')
  for (const [A, B, C, expected] of [
    [0, 0, 0, '整条横轴'],
    [0, 0, 2, '横轴交点 无'],
    [0, -1, 4, '(4, 0)'],
    [1, 2, 1, '(-1, 0)'],
    [-2, 4, 4, '顶点 (1, 6)'],
    [2, -4, -4, '顶点 (1, -6)'],
    [1, -4, -4, '顶点 (2, -8)'],
    [1, 0, 4, '横轴交点 无'],
  ] as const) {
    await a.fill(String(A))
    await b.fill(String(B))
    await c.fill(String(C))
    await expect(p.locator('.data')).toContainText(expected)
    await size(p)
  }
})
test('drag both curve points, slope, coincidence, restore', async ({ page: p }) => {
  await select(p, 2)
  await p.locator('.point.Q').waitFor()
  await touch(p, p.locator('.point.Q'), 45, 60)
  await expect(p.locator('.data')).toContainText('水平距离 4')
  await select(p, 2, 1)
  await p.locator('.point.P').waitFor()
  const rect = (await p.locator('.board').boundingBox())!
  await touch(p, p.locator('.point.P'), -rect.width / 7.2, 0)
  await expect(p.locator('.legend')).toContainText('P (0, 0)')
  await touch(p, p.locator('.point.Q'), rect.width / 7.2, 0)
  await expect(p.locator('.legend')).toContainText('Q (3, 9)')
  await p.locator('.reset').tap()
  await shot(p, 'secant')
  await p.getByRole('button', { name: '0.01', exact: true }).tap()
  await expect(p.locator('.data')).toContainText('割线斜率 2.01')
  await p.getByRole('button', { name: '重合', exact: true }).tap()
  await expect(p.locator('.data')).toContainText('切线斜率 2')
  await expect(p.locator('.point.Q')).toHaveCSS('opacity', '0')
  await size(p)
  await shot(p, 'tangent')
  await p.reload()
  await expect(p.locator('.data')).toContainText('切线斜率 2')
  await p.locator('input[type=range]').first().fill('3')
  await expect(p.locator('.data')).toContainText('割线斜率 4')
  await p.locator('input[type=range]').last().fill('6')
  await expect(p.locator('.data')).toContainText('割线斜率 0')
})
test('actual math keyboard and grading', async ({ page: p }) => {
  await select(p, 2, 6)
  const m = p.locator('math-field')
  await m.tap()
  await expect.poll(() => p.evaluate(() => (window as any).mathVirtualKeyboard.visible)).toBeTruthy()
  await p.waitForTimeout(500)

  await fill(p, '2x-1')
  await p.locator('.submit').tap()
  await expect(p.locator('.feedback')).toContainText('还没答对')
  await fill(p, '4x-4')
  await p.locator('.submit').tap()
  await expect(p.locator('.ok')).toBeVisible()
  await shot(p, 'answer')
})
test('equivalence boundaries', () => {
  for (const v of ['4x-4', '4(x-1)', '2x+2x-4', '(8x-8)/2', 'y=4x-4', '\\frac{8x-8}{2}'])
    expect(equivalent(v, '4x-4'), v).toBe('right')
  for (const v of ['4x-4+0/x', '4x-4.00000001', '4x-5', '4x+', '4x-4+x^2', '1/0', ''])
    expect(equivalent(v, '4x-4'), v).not.toBe('right')
})

test('screen keyboard only', async ({ page: p }) => {
  await select(p, 2, 6)
  const m = p.locator('math-field')
  await m.tap()
  const press = async (s: string) =>
    p
      .locator('.MLK__keycap')
      .filter({ hasText: new RegExp('^' + s + '$') })
      .tap()
  await press('4')
  await press('x')
  await press('−')
  await press('3')
  await press('退格')
  await press('4')
  await expect(m).toHaveJSProperty('value', '4x-4')
  await p.screenshot({ path: 'docs/keyboard.png' })
  await press('完成')
  await expect.poll(() => p.evaluate(() => (window as any).mathVirtualKeyboard.visible)).toBeFalsy()
  await p.locator('.submit').tap()
  await expect(p.locator('.ok')).toBeVisible()
})
for (const width of [320, 375, 390, 430, 1366]) {
  test('complete 3 courses @' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: width === 320 ? 650 : 860 })
    const answers = [
      ['move', [2, 4], [0], '4', [2, 3], '4'],
      ['9', [1], [1], '2', [2], '9', [0, 2]],
      ['2', '2', null, '6', '2x-1', '7', '4x-4'],
    ]
    for (const [i, c] of courses.entries()) {
      if (i !== 0) await select(p, i)
      for (const [j, step] of c.steps.entries()) {
        const ans = answers[i][j]
        await expect(p.locator('article h2')).toContainText(step.title)
        if (step.lab && !step.lab.includes('venn') && step.lab !== 'union')
          await p.locator('.board svg').first().waitFor()
        if (step.independent) await expect(p.locator('.hint,.lab,.derive')).toHaveCount(0)
        await size(p)
        if (step.derivation) {
          for (let n = 1; n < step.derivation.length; n++) await p.locator('.derive button').click()
          if (i === 2 && j === 2 && width === 375) await shot(p, 'derivation')
          await size(p)
        }
        if (ans === 'move') {
          for (const n of [5, 6]) {
            await p.getByRole('button', { name: n + ' 号' }).click()
            await p
              .locator('.zones button')
              .nth(n === 5 ? 3 : 2)
              .click()
          }
        } else if (ans) {
          if (Array.isArray(ans)) {
            for (const n of ans) await p.locator('.options button').nth(n).click()
          } else if (step.quiz?.kind === 'math') await fill(p, ans)
          else await p.locator('input[aria-label=数字答案]').fill(ans)
          await p.locator('.submit').click()
          await expect(p.locator('.quiz .ok')).toBeVisible()
        }
        await size(p)
        await p.locator('.next').click()
      }
      await expect(p.locator('dialog h2')).toContainText('本课已完成')
      await expect(p.locator('.record small').nth(i)).toHaveText(
        c.steps.length + ' / ' + c.steps.length + ' 步',
      )
      if (width === 390 && i === 2) await p.screenshot({ path: 'docs/complete.png' })
      await p.locator('.close').click()
    }
    await p.reload()
    await expect(p.locator('.quiz .ok')).toBeVisible()
    await select(p, 0, 0)
    await p.locator('.next').click()
    await expect(p.locator('article h2')).toContainText('找出交集')
  })
}

test.describe('desktop input', () => {
  test.use({ isMobile: false, hasTouch: false, viewport: { width: 1366, height: 900 } })
  test('mouse dragging, keyboard shortcuts and local phone page', async ({ page: p }) => {
    await shot(p, 'start1366')
    const stage = p.locator('.venn'),
      tray = p.locator('.token.r0')
    const rect = (await stage.boundingBox())!
    for (const x of [240, 343]) {
      const chip = (await tray.first().boundingBox())!
      await p.mouse.move(chip.x + chip.width / 2, chip.y + chip.height / 2)
      await p.mouse.down()
      await p.mouse.move(rect.x + (x / 480) * rect.width, rect.y + rect.height * 0.4, { steps: 12 })
      await p.mouse.up()
    }
    await expect(p.locator('.ok')).toBeVisible()
    await p.locator('.next').click()
    await p.locator('.prev').click()
    await expect(p.locator('.ok')).toBeVisible()
    await select(p, 1, 2)
    await p.locator('input[type=range]').first().press('Home')
    await expect(p.locator('.equation .formula')).toHaveAttribute('data-latex', 'y=-2x^2')
    await select(p, 2, 1)
    const point = p.locator('.point.Q')
    await point.waitFor()
    const qr = (await point.boundingBox())!,
      g = (await p.locator('.board').boundingBox())!
    await p.mouse.move(qr.x + 23, qr.y + 23)
    await p.mouse.down()
    await p.mouse.move(qr.x + 23 - (2 * g.width) / 7.2, qr.y + 23, { steps: 20 })
    await p.mouse.up()
    await expect(p.locator('.legend')).toContainText('Q (0, 0)')
    await p.locator('.reset').click()
    await expect(p.locator('.legend')).toContainText('Q (2, 4)')
    await p.locator('.lab').screenshot({ path: 'docs/desktop-graph.png' })
    await p.goto('/phone')
    await expect(p.locator('h2')).toContainText('手机访问')
    expect(await p.locator('img').count()).toBeGreaterThan(0)
  })
})
test('empty, incorrect and corrected numeric answer; no hints', async ({ page: p }) => {
  await shot(p, 'start390')
  await select(p, 0, 5)
  const submit = p.locator('.submit')
  await submit.tap()
  await expect(p.locator('.feedback')).toContainText('填写一个数字')
  await p.locator('input').fill('6')
  await submit.tap()
  await expect(p.locator('.feedback')).toContainText('还没答对')
  await expect(p.locator('.hint,.tip,.derive,.lab,.diagnosis')).toHaveCount(0)
  await p.locator('input').fill('４')
  await submit.tap()
  await expect(p.locator('.ok')).toBeVisible()
})
