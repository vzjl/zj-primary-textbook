// 打包单文件离线 HTML 到 ../delivery/。用法：node offline.mjs [--only math|chinese|all]
import fs from 'node:fs'
import path from 'node:path'
import { HERE, parseOnly, buildHtml } from './build-html.mjs'

const only = parseOnly(process.argv)
const outName =
  only === 'math' ? '拾阶小学·二年级上册数学.html' : only === 'chinese' ? '拾阶小学·二年级上册语文.html' : '拾阶小学·二年级上册（数学+语文）.html'

const html = await buildHtml({ only, pwa: false })
const outDir = path.resolve(HERE, '..', 'delivery')
fs.mkdirSync(outDir, { recursive: true })
const out = path.resolve(outDir, outName)
fs.writeFileSync(out, html)
console.log(out, (fs.statSync(out).size / 1024).toFixed(1) + ' KB')
