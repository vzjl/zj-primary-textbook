import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const HERE = path.dirname(fileURLToPath(import.meta.url))

export function parseOnly(argv) {
  const i = argv.indexOf('--only')
  const raw = argv.find((a) => a.startsWith('--only='))?.slice(7) || (i >= 0 ? argv[i + 1] : 'all')
  return ['math', 'chinese', 'all'].includes(raw || '') ? raw : 'all'
}

export const TITLES = {
  math: '拾阶小学 · 二年级上册数学互动教材',
  chinese: '拾阶小学 · 二年级上册语文互动教材',
  all: '拾阶小学 · 二年级上册（数学+语文）互动教材',
}

// Web 应用（PWA）版与单文件离线版共用同一套打包逻辑，只在头部标签上不同。
const PWA_HEAD = [
  '<link rel="manifest" href="./manifest.webmanifest" />',
  '<link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="拾阶小学" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
].join('')

export async function buildHtml({ only = 'all', pwa = false } = {}) {
  process.chdir(HERE)
  const res = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    mode: 'portable',
    // 网页版部署到任意子路径（如 GitHub Pages 的 /仓库名/）时，所有资源用相对路径。
    base: pwa ? './' : '/',
    define: { __ONLY__: JSON.stringify(only), __PWA__: JSON.stringify(pwa) },
    build: {
      write: false,
      cssCodeSplit: false,
      assetsInlineLimit: 100000000,
      modulePreload: false,
      rollupOptions: {
        input: path.resolve(HERE, 'src/main.tsx'),
        output: { format: 'iife', codeSplitting: false, inlineDynamicImports: true },
      },
    },
  })

  const files = res.output
  const chunks = files.filter((x) => x.type === 'chunk')
  if (chunks.length !== 1) throw new Error('expected exactly one js chunk')
  const js = chunks[0].code.replace(/<\/script/gi, '<\\/script')
  const cssFile = files.find((x) => x.fileName.endsWith('.css'))
  const css = cssFile ? cssFile.source : ''
  if (css.includes('url(/assets')) throw new Error('css references external assets')

  let html = fs.readFileSync(path.resolve(HERE, 'index.html'), 'utf8')
  html = html
    .replace(/<title>[^<]*<\/title>/, `<title>${TITLES[only]}</title>`)
    .replace('</head>', () => `${pwa ? PWA_HEAD : ''}<style>${css}</style></head>`)
    .replace(
      '<div id="root"></div>',
      '<div id="root">正在打开互动教材… 若一直停在这里，请用较新的 Chrome / Edge / Safari 浏览器打开。</div>',
    )
    .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>\s*/g, '')
    .replace('</body>', () => {
      const noticePath = path.resolve(HERE, 'NOTICE.txt')
      const notice = fs.existsSync(noticePath) ? fs.readFileSync(noticePath, 'utf8') : ''
      return `<template id="notice">${notice.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template><script>${js}\n</script></body>`
    })
  return html
}
