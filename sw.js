/* 拾阶小学互动教材 Service Worker —— 由 primary/pwa.mjs 生成，版本 202612210346。
   只缓存课程文件；学习进度仍由页面自己存在 localStorage，不经过这里。 */
const VERSION = "202612210346"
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
