import './pwa.css'

// 仅网页版（PWA）引入。缓存操作和学习进度使用不同的存储 API：
// 这里的 Service Worker 只缓存课程文件，不读写 localStorage 里的学习进度。
const status = document.createElement('aside')
status.className = 'pwa-status'
status.setAttribute('aria-label', '离线可用状态')
const message = document.createElement('span')
message.setAttribute('role', 'status')
const action = document.createElement('button')
action.type = 'button'
status.append(message, action)
document.body.append(status)

let registration: ServiceWorkerRegistration | undefined
let acceptedUpdate = false

function show(text: string, label?: string, onClick?: () => void) {
  message.textContent = text
  action.hidden = !label
  action.textContent = label || ''
  action.onclick = onClick || null
}

// 浏览器只在 HTTPS 或 localhost 下允许 Service Worker。局域网 http://192.168.x.x 打开时只能在线使用。
const secure = window.isSecureContext

async function showReady() {
  if (!registration) return
  const entry = new URL('index.html', registration.scope)
  const cached = await caches
    .match(entry, { cacheName: 'zj-primary-precache-v1-' + registration.scope, ignoreSearch: true })
    .catch(() => undefined)
  if (registration.waiting || acceptedUpdate) return
  if (cached) show('课程已缓存，可断网学习。', '检查更新', () => void checkForUpdate())
  else show('本机离线缓存不可用。可联网重新缓存课程。', '重新缓存', () => void refreshCache())
}

async function refreshCache() {
  if (!navigator.onLine) {
    show('联网后可重新缓存课程，或打开已下载的离线 HTML。', '重新缓存', () => void refreshCache())
    return
  }
  try {
    await registration?.unregister()
    location.reload()
  } catch {
    show('缓存修复暂未完成。', '重试', () => void refreshCache())
  }
}

function showUpdate(worker: ServiceWorker) {
  show('已下载新版。请先完成当前作答，再载入新版。', '载入新版', () => {
    acceptedUpdate = true
    show('正在切换课程缓存…')
    worker.postMessage({ type: 'SKIP_WAITING' })
  })
}

async function checkForUpdate() {
  if (!navigator.onLine) {
    show('当前离线，可继续使用已缓存课程。', '重试', () => void checkForUpdate())
    return
  }
  show('正在检查更新…')
  try {
    if (!registration) return await install()
    await registration.update()
    if (registration.waiting) showUpdate(registration.waiting)
    else if (!registration.installing) await showReady()
    else show('正在下载新版课程…')
  } catch {
    show('更新检查失败。仍可学习已缓存的课程。', '重试', () => void checkForUpdate())
  }
}

async function install() {
  if (!secure) {
    show('局域网地址（http）不能安装离线缓存；联网时可正常使用，离线请用 GitHub Pages 版或离线 HTML。')
    return
  }
  show('正在准备完整离线课程…')
  try {
    const scope = new URL(import.meta.env.BASE_URL, location.href).href
    const workerUrl = new URL('sw.js', scope)
    registration =
      (await navigator.serviceWorker.getRegistration(scope)) ??
      (await navigator.serviceWorker.register(workerUrl, { scope, updateViaCache: 'none' }))
    const watch = (worker: ServiceWorker) => {
      const inspect = () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker)
        if (worker.state === 'activated' && !acceptedUpdate) void showReady()
        if (worker.state === 'redundant' && !registration?.waiting) {
          show(
            registration?.active ? '新版缓存失败。可继续使用已缓存的课程。' : '离线课程尚未缓存完成。',
            '重试',
            () => void checkForUpdate(),
          )
        }
      }
      worker.addEventListener('statechange', inspect)
      inspect()
    }
    registration.addEventListener('updatefound', () => {
      if (registration?.installing) watch(registration.installing)
    })
    if (registration.waiting) showUpdate(registration.waiting)
    else if (registration.installing) watch(registration.installing)
    else if (registration.active) await showReady()
    else show('正在准备完整离线课程…')
  } catch {
    show('离线缓存暂不可用。请重试，或下载离线 HTML。', '重试', () => void checkForUpdate())
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (acceptedUpdate) location.reload()
  })
  void install()
} else if (!secure) {
  show('联网时可正常使用；要离线使用，请用 GitHub Pages 版或下载离线 HTML。')
} else {
  show('当前浏览器无法安装离线缓存。可下载离线 HTML。')
}
