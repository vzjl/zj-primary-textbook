#!/usr/bin/env node
/**
 * 拾阶创作套件 · 一键离线单文件构建脚本（tsc 类型检查 + 单文件离线打包 + 输出到 output/）
 * 用法：node scripts/build-offline.mjs [--out output/自定义名称.html]
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)
const outIdx = args.indexOf('--out')
const customOut = outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : ''
const root = process.cwd()

function runStep(label, cmd, cmdArgs) {
  console.log(`\n▶ ${label}...`)
  const r = spawnSync(cmd, cmdArgs, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
  if (r.error) throw r.error
  if (r.status !== 0) process.exit(r.status || 1)
}

const tscBin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc')
if (!fs.existsSync(tscBin)) {
  console.error('❌ 未找到 TypeScript 编译器，请先在项目根目录运行 `npm install`。')
  process.exit(1)
}

runStep('准备本地字体与许可', 'node', ['assets.mjs'])
runStep('1/2 TypeScript 静态类型检查', tscBin, ['--noEmit'])
runStep('2/2 构建离线单文件 HTML', 'node', ['offline.mjs', '--first'])

const built = path.join(root, 'delivery', '拾阶数学·2027新高考全国Ⅰ卷完整版.html')
if (!fs.existsSync(built)) {
  console.error('❌ 未找到构建产物：', built)
  process.exit(1)
}

const outPath = customOut
  ? path.resolve(root, customOut)
  : path.join(root, 'output', '拾阶离线学习版.html')
fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.copyFileSync(built, outPath)
const mb = (fs.statSync(outPath).size / 1024 / 1024).toFixed(2)
console.log(`\n✅ 离线单文件 HTML 已就绪：${outPath} (${mb} MB)`)
