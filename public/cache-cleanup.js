/* 与 Workbox 预缓存同作用域。清理历史缓存失败时允许已完整安装的新版本激活。 */
self.addEventListener('activate', event => {
  const scope = self.registration.scope
  const prefix = 'shijie-math-precache-'
  const active = prefix + 'v2-' + scope
  event.waitUntil((async () => {
    try {
      const names = await caches.keys()
      await Promise.allSettled(names
        .filter(name => name.startsWith(prefix) && name.endsWith('-' + scope) && name !== active)
        .map(name => caches.delete(name)))
    } catch {
      // 缓存枚举不可用时保留旧缓存，下一次激活可重试。
    }
  })())
})
