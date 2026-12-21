// 通过 GitHub API 把 site/ 目录的全部文件提交到 vzjl/zj-primary-textbook（沙箱里 git push schannel 不可用）。
// 用法：node push-site-api.mjs   （需要 gh 已登录）
import fs from 'node:fs'
import path from 'node:path'
import { HERE } from './build-html.mjs'

const ROOT = path.resolve(HERE, '..')
const SITE = path.join(ROOT, 'site')
const REPO = 'vzjl/zj-primary-textbook'
const BRANCH = 'main'

const token = process.env.GH_TOKEN
if (!token) throw new Error('请通过环境变量 GH_TOKEN 传入 gh auth token')
const api = async (method, url, body) => {
  const res = await fetch('https://api.github.com' + url, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'zj-primary-push',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${text.slice(0, 300)}`)
  return data
}

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git') continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, base, out)
    else out.push(path.relative(base, p).replaceAll('\\', '/'))
  }
  return out
}

const files = walk(SITE).sort()
// 当前 main 的最新 commit（空仓库则无）
let parent = null
try {
  const ref = await api('GET', `/repos/${REPO}/git/ref/heads/${BRANCH}`)
  parent = ref.object.sha
} catch { /* 空仓库 */ }
const parentCommit = parent ? await api('GET', `/repos/${REPO}/git/commits/${parent}`) : null

const tree = []
for (const rel of files) {
  const buf = fs.readFileSync(path.join(SITE, rel))
  const isText = /\.(html|md|js|json|webmanifest|txt)$/.test(rel) || rel === '.nojekyll'
  const blob = await api('POST', `/repos/${REPO}/git/blobs`, {
    content: buf.toString('base64'),
    encoding: 'base64',
  })
  tree.push({ path: rel, mode: '100644', type: 'blob', sha: blob.sha })
  console.log('上传 blob', rel, buf.length, isText ? 'text' : 'bin')
}
const newTree = await api('POST', `/repos/${REPO}/git/trees`, { tree, ...(parentCommit ? { base_tree: parentCommit.tree.sha } : {}) })
const now = new Date().toISOString()
const commit = await api('POST', `/repos/${REPO}/git/commits`, {
  message: `发布：拾阶小学·二年级上册（语文+数学）互动教材（${now.slice(0, 16).replace('T', ' ')} UTC）`,
  tree: newTree.sha,
  parents: parent ? [parent] : [],
})
if (parent) await api('PATCH', `/repos/${REPO}/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: true })
else await api('POST', `/repos/${REPO}/git/refs`, { ref: 'refs/heads/' + BRANCH, sha: commit.sha })
console.log('已提交', REPO, BRANCH, commit.sha)
