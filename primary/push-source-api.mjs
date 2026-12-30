// 用 GitHub REST API 同步本地 source 分支的源码树到远程 source 分支（Node fetch，避开 Windows git/curl TLS 问题）。
// 用法：GH_TOKEN=$(gh auth token) node push-source-api.mjs
import fs from 'node:fs'
import path from 'node:path'
import git from 'isomorphic-git'

const REPO = 'vzjl/zj-primary-textbook'
const BRANCH = 'source'
const ROOT = path.resolve(import.meta.dirname, '..')
const token = process.env.GH_TOKEN || process.env.TOKEN
if (!token) throw new Error('请设置 GH_TOKEN 或 TOKEN 环境变量（gh auth token）')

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

// 获取本地 source 分支的完整文件列表（尊重 .gitignore）
const files = await git.listFiles({ fs, dir: ROOT, ref: 'refs/heads/source' })
console.log('源码文件数：', files.length)

// 获取 source 分支当前树（用于 base_tree 保留未变化文件）
let parent = null
try {
  const ref = await api('GET', `/repos/${REPO}/git/ref/heads/${BRANCH}`)
  parent = ref.object.sha
} catch { /* 空分支 */ }
const parentCommit = parent ? await api('GET', `/repos/${REPO}/git/commits/${parent}`) : null

const tree = []
for (const rel of files) {
  const p = path.join(ROOT, rel.replaceAll('/', path.sep))
  if (!fs.existsSync(p)) { console.log('跳过缺失文件', rel); continue }
  const buf = fs.readFileSync(p)
  const blob = await api('POST', `/repos/${REPO}/git/blobs`, {
    content: buf.toString('base64'), encoding: 'base64',
  })
  tree.push({ path: rel, mode: '100644', type: 'blob', sha: blob.sha })
}
console.log('已上传 blob：', tree.length)

const newTree = await api('POST', `/repos/${REPO}/git/trees`, { tree })
const now = new Date().toISOString()
const message = `同步源码：V1.7.3 数学实验室独立检测门槛、试卷分数精度与内容审计断言（${now.slice(0, 16).replace('T', ' ')} UTC）`
const commit = await api('POST', `/repos/${REPO}/git/commits`, {
  message, tree: newTree.sha, parents: parent ? [parent] : [],
})
if (parent) await api('PATCH', `/repos/${REPO}/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: true })
else await api('POST', `/repos/${REPO}/git/refs`, { ref: 'refs/heads/' + BRANCH, sha: commit.sha })
console.log('已同步', REPO, BRANCH, commit.sha, message)
