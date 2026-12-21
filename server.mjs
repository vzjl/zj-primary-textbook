import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { extname } from 'node:path'
import QRCode from 'qrcode'
const port = 4173
const local = process.env.SHIJIE_LOOPBACK ? [] : Object.values(networkInterfaces())
  .flat()
  .filter(
    (a) =>
      a.family === 'IPv4' &&
      !a.internal &&
      /^(192\.168\.|172\.(1[6-9]|2\d|3[01])\.|10\.)/.test(a.address),
  )
  .map((a) => a.address)
const urls = (process.env.SHIJIE_LOOPBACK ? ['127.0.0.1'] : local).map((ip) => 'http://' + ip + ':' + port + '/')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
}
const phone =
  '<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>拾阶数学 · 手机访问</title><style>body{font:17px/1.8 system-ui;text-align:center;color:#205847;background:#f5f8f3}section{display:inline-block;margin:1em;padding:22px;background:white;border-radius:18px}img{display:block;margin:auto;width:224px}a{color:inherit}</style><h2>拾阶数学 · 手机访问</h2>手机与电脑连入同一局域网，使用浏览器扫码。<br>若使用 Windows 移动热点，请选热点对应的地址。<br>' +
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
  '<p>如果没有显示地址，连接网络后重启本服务。</p><a href="/">回到学习页</a></html>'
function handler(req, res) {
  const path = req.url.split('?')[0]
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (path === '/phone') {
    res.setHeader('Content-Type', types['.html'])
    res.end(phone)
    return
  }
  const filename = path === '/' ? 'index.html' : path.slice(1)
  if (
    !/^(index\.html|THIRD_PARTY\.txt|(assets|fonts)\/[a-zA-Z0-9_.-]+\.(css|js|woff2?|ttf))$/.test(
      filename,
    )
  ) {
    res.writeHead(path === '/favicon.ico' ? 204 : 404).end()
    return
  }
  readFile(new URL('./dist/' + filename, import.meta.url))
    .then((data) => {
      res.setHeader('Content-Type', types[extname(filename)])
      res.end(filename === 'index.html'
        ? data.toString().replace('</head>', '<meta name="shijie-local-server" content="1"></head>')
        : data)
    })
    .catch(() => res.writeHead(404).end())
}
for (const host of ['127.0.0.1', ...local]) {
  const s = http.createServer(handler)
  s.on('error', (e) => console.error(host, e.message))
  s.listen(port, host, () => console.log('http://' + host + ':' + port + '/'))
}
