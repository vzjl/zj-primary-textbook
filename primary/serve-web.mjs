// 在电脑上启动「拾阶小学」网页版（../web/），并生成手机扫码页 /phone。
// 用法：node serve-web.mjs      （端口 4173，可用 ZJ_PORT 改；ZJ_LOOPBACK=1 只监听 127.0.0.1）
// 说明：局域网 http://192.168.x.x 不是安全上下文，iPhone 只能在线上用，装不了离线缓存；
//       要离线使用请部署到 HTTPS（GitHub Pages），或直接把 delivery/ 里的单文件 HTML 发给孩子。
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import QRCode from 'qrcode'

const WEB = fileURLToPath(new URL('../web/', import.meta.url))
const port = Number(process.env.ZJ_PORT || 4173)
const loopbackOnly = !!process.env.ZJ_LOOPBACK

const local = loopbackOnly
  ? []
  : Object.values(networkInterfaces())
      .flat()
      .filter((a) => a && a.family === 'IPv4' && !a.internal && /^(192\.168\.|172\.(1[6-9]|2\d|3[01])\.|10\.)/.test(a.address))
      .map((a) => a.address)
const hosts = loopbackOnly ? ['127.0.0.1'] : ['127.0.0.1', ...local]
const urls = hosts.map((ip) => 'http://' + ip + ':' + port + '/')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
}

const phone =
  '<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>拾阶小学 · 手机访问</title><style>body{font:17px/1.8 system-ui;text-align:center;color:#205847;background:#f5f8f3}section{display:inline-block;margin:1em;padding:22px;background:white;border-radius:18px}img{display:block;margin:auto;width:224px}a{color:inherit}</style><h2>拾阶小学 · 手机访问</h2>手机与电脑连入同一局域网，使用浏览器扫码。<br>若使用 Windows 移动热点，请选热点对应的地址。<br>' +
  (
    await Promise.all(
      urls.map(
        async (url) =>
          '<section><img alt="二维码" src="' +
          (await QRCode.toDataURL(url, { width: 336 })) +
          '"><a href="' +
          url +
          '">' +
          url +
          '</a></section>',
      ),
    )
  ).join('') +
  '<p>注意：局域网 http 地址只能联网使用，不能安装离线缓存。<br>要离线用：部署到 GitHub Pages（HTTPS）后用 Safari「添加到主屏幕」，<br>或把 delivery/ 里的离线 HTML 文件发到手机。</p><a href="/">回到学习页</a></html>'

function handler(req, res) {
  const path = decodeURIComponent(req.url.split('?')[0])
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (path === '/phone') {
    res.setHeader('Content-Type', types['.html'])
    res.end(phone)
    return
  }
  const filename = path === '/' ? 'index.html' : path.slice(1)
  if (!/^(index\.html|manifest\.webmanifest|sw\.js|THIRD_PARTY\.txt|icons\/[a-z0-9-]+\.png)$/.test(filename)) {
    res.writeHead(path === '/favicon.ico' ? 204 : 404).end()
    return
  }
  readFile(WEB + filename)
    .then((data) => {
      res.setHeader('Content-Type', types[extname(filename)] || 'application/octet-stream')
      res.end(data)
    })
    .catch(() => res.writeHead(404).end())
}

for (const host of hosts) {
  const s = http.createServer(handler)
  s.on('error', (e) => console.error(host, e.message))
  s.listen(port, host, () => console.log('http://' + host + ':' + port + '/'))
}
