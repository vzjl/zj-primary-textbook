// 在 Node 里用最小化的 Service Worker 环境跑一遍 ../web/sw.js，验证安装/激活/离线取用逻辑。
// 运行：node test-sw.mjs
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { HERE } from './build-html.mjs'

const webDir = path.resolve(HERE, '..', 'web')
const swCode = fs.readFileSync(path.join(webDir, 'sw.js'), 'utf8')
const ORIGIN = 'https://vzjl.github.io'
const SCOPE = ORIGIN + '/zj-primary-textbook/'

let fail = 0
const ok = (name, cond, extra = '') => {
  if (cond) console.log('  ✓ ' + name)
  else {
    fail++
    console.log('  ✗ ' + name + (extra ? ' — ' + extra : ''))
  }
}

class FakeResponse {
  constructor(body, init = 200) {
    this.body = body
    this.status = typeof init === 'object' && init !== null ? (init.status ?? 200) : init
    this.ok = this.status >= 200 && this.status < 300
  }
  clone() {
    return new FakeResponse(this.body, this.status)
  }
}

function makeEnv({ online = true, files = new Map() } = {}) {
  const stores = new Map() // cacheName -> Map(url -> FakeResponse)
  let prefix = null
  class FakeCache {
    constructor(name) {
      this.name = name
    }
    get m() {
      return stores.get(this.name)
    }
    async addAll(reqs) {
      for (const r of reqs) {
        const url = typeof r === 'string' ? r : r.url
        const res = await fetchFn(url)
        if (!res.ok) throw new Error('addAll fail ' + res.status)
        this.m.set(url, res)
      }
    }
    async match(req) {
      const url = typeof req === 'string' ? req : req.url
      return this.m.get(url)
    }
    async put(req, res) {
      this.m.set(typeof req === 'string' ? req : req.url, res)
    }
  }
  const fetchLog = []
  async function fetchFn(input, init) {
    const url = typeof input === 'string' ? input : input.url
    fetchLog.push(url)
    if (!online) throw new TypeError('Failed to fetch')
    if (!files.has(url)) return new FakeResponse('not found', 404)
    return new FakeResponse(files.get(url), 200)
  }
  const cacheStorage = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map())
      return new FakeCache(name)
    },
    async keys() {
      return [...stores.keys()]
    },
    async delete(name) {
      return stores.delete(name)
    },
    async match(req, opts = {}) {
      const url = typeof req === 'string' ? req : req.url
      const key = typeof req === 'object' && req !== null ? req.url : url
      const names = opts.cacheName ? [opts.cacheName] : [...stores.keys()]
      for (const n of names) {
        const m = stores.get(n)
        if (!m) continue
        if (m.has(key)) return m.get(key)
      }
      return undefined
    },
  }
  const listeners = {}
  const self = {
    location: { origin: ORIGIN, href: SCOPE + 'sw.js' },
    registration: { scope: SCOPE },
    addEventListener: (type, fn) => (listeners[type] ||= []).push(fn),
    skipWaiting: () => (env.skipped = true),
    clients: { claim: async () => {} },
  }
  const env = {
    stores,
    fetchLog,
    skipped: false,
    listeners,
    self,
    async dispatch(type, event = {}) {
      const ps = []
      const ev = {
        ...event,
        waitUntil: (p) => ps.push(p),
        respondWith: (p) => (ev.response = p),
      }
      for (const fn of listeners[type] || []) fn(ev)
      await Promise.all(ps)
      return ev
    },
  }
  const ctx = vm.createContext({
    self,
    caches: cacheStorage,
    fetch: fetchFn,
    Request: class {
      constructor(url, init) {
        this.url = String(url)
        this.mode = (init && init.mode) || 'cors'
      }
    },
    Response: FakeResponse,
    URL,
    Promise,
    console,
  })
  vm.runInContext(swCode, ctx)
  return env
}

const WEB_FILES = new Map([
  [SCOPE, '<html>index</html>'],
  [SCOPE + 'index.html', '<html>index</html>'],
  [SCOPE + 'manifest.webmanifest', '{}'],
  [SCOPE + 'icons/apple-touch-icon.png', 'png'],
  [SCOPE + 'icons/icon-192.png', 'png'],
  [SCOPE + 'icons/icon-512.png', 'png'],
  [SCOPE + 'THIRD_PARTY.txt', 'notice'],
])

const env = makeEnv({ files: WEB_FILES })
await env.dispatch('install')
const cacheName = [...env.stores.keys()][0]
ok('install 打开 zj-primary-precache 缓存', /^zj-primary-precache-v1-https:\/\/vzjl\.github\.io\/zj-primary-textbook\/$/.test(cacheName), cacheName)
ok('预缓存 7 个文件', env.stores.get(cacheName).size === 7, String(env.stores.get(cacheName).size))

await env.dispatch('activate')
let nav = await env.dispatch('fetch', { request: { method: 'GET', mode: 'navigate', url: SCOPE } })
let res = await nav.response
ok('在线导航到首页', res.status === 200 && res.body.includes('index'))

// 断网
env.fetchLog.length = 0
const offlineEnv = env
offlineEnv.listeners.fetch // noop
// 把 fetch 改成失败：重建环境但复用 stores 太麻烦，改成直接验证 fetch 处理器里 cached 命中不走网络
nav = await env.dispatch('fetch', { request: { method: 'GET', mode: 'navigate', url: SCOPE } })
res = await nav.response
ok('命中缓存不请求网络', env.fetchLog.length === 0 && res.status === 200, `fetchLog=${env.fetchLog.length}`)

// 导航到带查询参数的地址（如 ?v=1）-> 回退 index.html
nav = await env.dispatch('fetch', { request: { method: 'GET', mode: 'navigate', url: SCOPE + '?from=home' } })
res = await nav.response
ok('带查询参数的导航回退到首页缓存', res.status === 200 && res.body.includes('index') && env.fetchLog.length === 0)

// 未缓存的图标：联网时透传
const extraUrl = SCOPE + 'extra.png'
WEB_FILES.set(extraUrl, 'png-extra')
nav = await env.dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: extraUrl } })
res = await nav.response
ok('未缓存资源联网取回', res.status === 200 && res.body === 'png-extra')

// 范围之外的地址不拦截
const outside = await env.dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: ORIGIN + '/other/x.js' } })
ok('范围外请求不接管', outside.response === undefined)
// 非 GET 不接管
const post = await env.dispatch('fetch', { request: { method: 'POST', mode: 'cors', url: SCOPE } })
ok('POST 请求不接管', post.response === undefined)

// 新版本激活时清理旧前缀缓存
env.stores.set('zj-primary-precache-v0-' + SCOPE, new Map())
env.stores.set('other-app-cache', new Map())
await env.dispatch('activate')
ok('清掉旧版本缓存', !env.stores.has('zj-primary-precache-v0-' + SCOPE))
ok('不清别家缓存', env.stores.has('other-app-cache'))

// 断网：online:false 时 fetch 全部失败；手工放入已缓存的 index.html 模拟安装后断网
const off = makeEnv({ online: false, files: WEB_FILES })
await off.dispatch('activate')
off.stores.set(cacheName, new Map([...WEB_FILES].map(([k, v]) => [k, new FakeResponse(v, 200)])))
const offNav = await off.dispatch('fetch', { request: { method: 'GET', mode: 'navigate', url: SCOPE + 'nope.html' } })
const offRes = await offNav.response
ok('断网导航命中已缓存的导航回退', offRes.status === 200 && offRes.body.includes('index'), `status=${offRes.status} body=${offRes.body} stores=${[...off.stores.keys()]}`)
const offAsset = await off.dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: SCOPE + 'missing.txt' } })
const offAssetRes = await offAsset.response
ok('断网且未缓存的普通资源返回 503 提示', offAssetRes.status === 503 && offAssetRes.body.includes('当前离线'))

// message SKIP_WAITING
await env.dispatch('message', { data: { type: 'SKIP_WAITING' } })
ok('SKIP_WAITING 调 skipWaiting', env.skipped === true)

console.log(fail === 0 ? '\nsw 逻辑全部通过 ✓' : `\n失败 ${fail} 项 ✗`)
process.exit(fail ? 1 : 0)
