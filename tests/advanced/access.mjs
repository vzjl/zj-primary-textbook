import { chromium } from '@playwright/test'
import QR from 'qrcode'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'msedge' })
try {
  const p = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  p.setDefaultTimeout(6000)
  const root = 'http://127.0.0.1:4173/'
  await p.goto(root + '?unit=sets')
  await p.getByRole('button', { name: '5 号' }).tap()
  await p.locator('.zones button').last().tap()
  await p.locator('.exp-link').tap()
  await p.locator('[data-item=diag]').tap()
  await p.locator('.level4:visible').tap()
  await p.locator('textarea').fill('已在纸上独立验算')
  const f = p.getByLabel('填写答案')
  await f.tap()
  for (const v of '(−∞,0]∪[2,3]') {
    if (/\d/.test(v)) await p.keyboard.type(v)
    else await p.locator('.keys button').getByText(v, { exact: true }).tap()
  }
  assert.equal(await f.inputValue(), '(−∞,0]∪[2,3]')
  await p.locator('.check-answer').tap()
  await p.locator('.self').waitFor()
  await p.locator('.brand').click()
  await p.locator('[data-item=sets]').tap()
  await p.locator('.token.r3').first().waitFor()
  assert.equal(await p.locator('.token.r3').count(), 2)
  await p.locator('.exp-link').click()
  await p.locator('[data-item=paper]').click()
  await p.locator('.self').waitFor()
  console.log(
    'PASS: on-screen symbol keys with hardware digit input; v1 group and v2 first answer persisted separately.',
  )
  await p.goto(root + 'phone')
  const urls = await p
    .locator('section a')
    .evaluateAll((links) => links.map((l) => l.href + '?unit=exp&part=diag'))
  const blocks = []
  for (const url of urls) {
    const res = await p.goto(url)
    assert.equal(res.status(), 200)
    await p.locator('.diag-options').waitFor()
    console.log('PASS: local machine HTTP and UI', url)
    blocks.push(
      '<section><img width="224" height="224" src="' +
        (await QR.toDataURL(url, { width: 448 })) +
        '" alt="进阶专题二维码"/><a href="' +
        url +
        '">' +
        url +
        '</a></section>',
    )
  }
  await p.setViewportSize({ width: 940, height: 530 })
  await p.setContent(
    '<meta charset="utf-8"><style>body{color:#1b5244;background:#f6f8f5;font:17px/1.8 system-ui;text-align:center;padding:8px}section{display:inline-flex;align-items:center;flex-direction:column;gap:8px;margin:18px;background:white;padding:18px;border-radius:18px}a{color:inherit;font-size:16px}h2{margin:10px auto 6px}</style><h2>拾阶数学 · 指数函数与二次换元</h2>手机与电脑连接同一局域网后，扫码直达专题。<br/>' +
      blocks.join('') +
      '<p>电脑开启 Windows 移动热点时，使用热点网卡对应的地址。</p>',
  )
  await p.screenshot({ path: 'docs/advanced/mobile.png', fullPage: true })
} finally {
  await b.close()
}
