// 构建 iPhone / 浏览器可用的网页版（PWA）到 ../web/。
// 用法：node pwa.mjs
// 生成：index.html（单文件内联 JS/CSS）、manifest.webmanifest、sw.js、icons/*、THIRD_PARTY.txt
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { HERE, buildHtml } from './build-html.mjs'

const ROOT = path.resolve(HERE, '..')
const OUT = path.resolve(ROOT, 'web')
const PUBLIC = path.resolve(ROOT, 'public')

const VERSION = process.env.ZJ_VERSION || new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 12)

function readPngSize(buf) {
  // PNG 头：8 字节签名 + IHDR 块（宽高各 4 字节大端）
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
}

const icons = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png'].map((name) => {
  const file = path.join(PUBLIC, 'icons', name)
  if (!fs.existsSync(file)) throw new Error('缺少图标：public/icons/' + name)
  const meta = readPngSize(fs.readFileSync(file))
  return { name, ...meta }
})
for (const it of icons) console.log(`图标 ${it.name}: ${it.w}x${it.h}`)

const manifest = {
  id: './',
  name: '拾阶小学 · 二年级上册互动教材',
  short_name: '拾阶小学',
  description: '浙江小学二年级上册语文、数学互动教材：会讲解、能动手、纯离线。',
  lang: 'zh-CN',
  dir: 'ltr',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'portrait-primary',
  theme_color: '#f7f8f4',
  background_color: '#f7f8f4',
  icons: [
    { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  ],
}

function swSource() {
  return `/* 拾阶小学互动教材 Service Worker —— 由 primary/pwa.mjs 生成，版本 ${VERSION}。
   只缓存课程文件；学习进度仍由页面自己存在 localStorage，不经过这里。 */
const VERSION = ${JSON.stringify(VERSION)}
const SCOPE = self.registration.scope
const PREFIX = 'zj-primary-precache-'
const CACHE = PREFIX + 'v1-' + SCOPE

// 预缓存清单：全部在 scope 之内。
const PRECACHE = [
  SCOPE,
  SCOPE + 'index.html',
  SCOPE + 'manifest.webmanifest',
  SCOPE + 'icons/apple-touch-icon.png',
  SCOPE + 'icons/icon-192.png',
  SCOPE + 'icons/icon-512.png',
  SCOPE + 'THIRD_PARTY.txt',
]

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    // 逐个取回并写入：单个失败就让安装失败，旧缓存保持不变。
    await cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 清理本应用旧版本缓存；失败不影响新版激活。
    try {
      const names = await caches.keys()
      await Promise.allSettled(names
        .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
        .map((name) => caches.delete(name)))
    } catch { /* 下次激活可重试 */ }
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

async function fromCache(request) {
  const hit = await caches.match(request, { ignoreSearch: true })
  return hit || undefined
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (!url.href.startsWith(SCOPE)) return

  event.respondWith((async () => {
    const cached = await fromCache(req)
    if (cached) return cached
    if (req.mode === 'navigate') {
      const shell = await fromCache(SCOPE + 'index.html')
      if (shell) return shell
    }
    try {
      const res = await fetch(req)
      return res
    } catch {
      if (req.mode === 'navigate') {
        const shell = await fromCache(SCOPE + 'index.html')
        if (shell) return shell
      }
      return new Response('当前离线，且这一文件还没有缓存。请联网后重新打开一次。', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
  })())
})
`
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })

  const html = await buildHtml({ only: 'all', pwa: true })
  if (!html.includes('rel="manifest"')) throw new Error('网页版 html 缺少 manifest 链接')
  if (!html.includes('./manifest.webmanifest')) throw new Error('网页版 html 缺少相对 manifest 路径')
  fs.writeFileSync(path.join(OUT, 'index.html'), html)

  fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n')

  const sw = swSource()
  fs.writeFileSync(path.join(OUT, 'sw.js'), sw)

  fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true })
  for (const name of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) {
    fs.copyFileSync(path.join(PUBLIC, 'icons', name), path.join(OUT, 'icons', name))
  }
  fs.copyFileSync(path.join(PUBLIC, 'THIRD_PARTY.txt'), path.join(OUT, 'THIRD_PARTY.txt'))

  const hash = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12)
  console.log(`web/ 已生成（版本 ${VERSION}，html sha256 ${hash}）`)
  console.log('  index.html', (fs.statSync(path.join(OUT, 'index.html')).size / 1024).toFixed(1) + ' KB')
  console.log('  manifest.webmanifest, sw.js, icons/3 枚, THIRD_PARTY.txt')
}

await main()
