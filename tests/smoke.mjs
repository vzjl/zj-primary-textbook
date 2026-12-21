import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 740 },
  })
  await p.setContent(
    '<meta name="viewport" content="width=device-width"><div id="board" style="width:340px;height:280px"></div><math-field></math-field>',
  )
  for (const path of [
    'jsxgraph/distrib/jsxgraphcore.js',
    'mathlive/mathlive.min.js',
    'katex/dist/katex.min.js',
  ])
    await p.addScriptTag({ path: 'node_modules/' + path })
  console.log(
    await p.evaluate(() => {
      const b = JXG.JSXGraph.initBoard('board', {
        boundingbox: [-3, 5, 3, -1],
        showNavigation: false,
        showCopyright: false,
      })
      const f = b.create('functiongraph', [(x) => x * x])
      const a = b.create('glider', [1, 1, f])
      a.moveTo([2, 4])
      b.update()
      const m = document.querySelector('math-field')
      m.value = '2x-1'
      return [a.X(), a.Y(), m.value, katex.renderToString('x^2').includes('katex-html')]
    }),
  )
} finally {
  await browser.close()
}
