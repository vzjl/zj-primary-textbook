// 用 Node.js TLS 栈推送源码分支到 GitHub（Windows schannel 凭据不可用时）。
// 用法：TOKEN=$(gh auth token) node push-source.mjs
// 只推送 source 分支；不会改动 Pages 的 main 分支。
import fs from 'node:fs'
import path from 'node:path'
import git from 'isomorphic-git'
import http from 'isomorphic-git/http/node'

const dir = path.resolve(import.meta.dirname, '..')
const token = process.env.TOKEN
if (!token) throw new Error('请设置 TOKEN 环境变量（gh auth token）')

const author = { name: 'vzjl', email: 'vzjl@users.noreply.github.com' }
const remote = 'https://github.com/vzjl/zj-primary-textbook.git'

const oid = await git.resolveRef({ fs, dir, ref: 'refs/heads/main' })
console.log('source commit (from local main):', oid.slice(0, 7))

const result = await git.push({
  fs,
  http,
  dir,
  url: remote,
  ref: 'refs/heads/source',
  remoteRef: 'refs/heads/source',
  force: false,
  onAuth: () => ({ username: 'x-access-token', password: token }),
  onProgress: (p) => console.log('push:', p.phase || '', p.loaded || ''),
  onError: (e) => console.error('push error event:', e),
})
console.log('push result:', JSON.stringify(result))
