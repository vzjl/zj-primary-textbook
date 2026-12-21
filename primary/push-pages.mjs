// 用 isomorphic-git + Node.js TLS 栈把本地 main 分支（Pages 发布树）推送到 GitHub。
// 用法：TOKEN=$(gh auth token) node push-pages.mjs
import fs from 'node:fs'
import path from 'node:path'
import git from 'isomorphic-git'
import http from 'isomorphic-git/http/node'

const dir = path.resolve(import.meta.dirname, '..')
const token = process.env.TOKEN
if (!token) throw new Error('请设置 TOKEN 环境变量（gh auth token）')

const oid = await git.resolveRef({ fs, dir, ref: 'refs/heads/main' })
console.log('main commit:', oid.slice(0, 7))

const result = await git.push({
  fs,
  http,
  dir,
  url: 'https://github.com/vzjl/zj-primary-textbook.git',
  ref: 'refs/heads/main',
  remoteRef: 'refs/heads/main',
  force: false,
  onAuth: () => ({ username: 'x-access-token', password: token }),
  onProgress: (p) => console.log('push:', p.phase || '', p.loaded || ''),
})
console.log('push result:', JSON.stringify(result))
