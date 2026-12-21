// 准备发布目录 ../site/（即 GitHub Pages 仓库根目录）：复制 web/ 构建产物、离线 HTML、使用说明。
// 用法：node prepare-site.mjs
import fs from 'node:fs'
import path from 'node:path'
import { HERE } from './build-html.mjs'

const ROOT = path.resolve(HERE, '..')
const WEB = path.join(ROOT, 'web')
const SITE = path.join(ROOT, 'site')
const DELIVERY = path.join(ROOT, 'delivery')

if (!fs.existsSync(path.join(WEB, 'index.html'))) throw new Error('请先运行 node pwa.mjs 生成 ../web/')

fs.rmSync(SITE, { recursive: true, force: true })
fs.mkdirSync(SITE, { recursive: true })

// 网页版（PWA）根目录
for (const name of ['index.html', 'manifest.webmanifest', 'sw.js', 'THIRD_PARTY.txt']) {
  fs.copyFileSync(path.join(WEB, name), path.join(SITE, name))
}
fs.cpSync(path.join(WEB, 'icons'), path.join(SITE, 'icons'), { recursive: true })
fs.writeFileSync(path.join(SITE, '.nojekyll'), '')

// 单文件离线版下载
const dl = path.join(SITE, 'download')
fs.mkdirSync(dl, { recursive: true })
for (const name of [
  '拾阶小学·二年级上册（数学+语文）.html',
  '拾阶小学·二年级上册数学.html',
  '拾阶小学·二年级上册语文.html',
]) {
  fs.copyFileSync(path.join(DELIVERY, name), path.join(dl, name))
}

// 说明文档
fs.writeFileSync(
  path.join(SITE, 'README.md'),
  `# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

浙江小学二年级上册语文、数学的**会讲解、能动手、纯离线**互动教材，改编自人教版二年级上册课本，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath) 的互动教材形态制作。

## iPhone / iPad 使用（推荐）

1. 用 **Safari** 打开：<https://vzjl.github.io/zj-primary-textbook/>
2. 点「分享」→「**添加到主屏幕**」→「添加」。
3. 从桌面点「拾阶小学」图标打开，**第一次保持联网**，等页面底部出现「课程已缓存，可断网学习。」
4. 之后打开飞行模式也能正常学习：讲解、动手互动、检测、进度都可用。

详细步骤、更新说明和「进度与备份」见 [guides/offline-pages.md](guides/offline-pages.md)。

## 电脑使用

- 直接双击下载的单文件 HTML（[download/](download/) 目录）即可离线使用，无需联网、无需安装。
- 或用 Chrome / Edge 打开上面的在线地址。

## 内容

- **数学**（人教版二年级上册）：26 节，覆盖长度单位、100 以内的加法和减法、角的初步认识、表内乘法、观察物体、认识时间、数学广角——搭配等单元。
- **语文**（人教版二年级上册）：35 节，覆盖识字、课文、语文园地等，含识字写字、朗读理解、词句运用等互动。

每课三步：**讲解** → **动手** → **检测**。学习进度存在本机浏览器，不上传；可在首页「进度与备份」导出 / 导入 JSON。

首页还提供：按年级切换课程、数学互动测评卷（整卷作答 / 错题重做）、错题本、按「全部 / 当前年级 / 当前科目」分级重置进度；备份 JSON 同时包含学习进度与错题本。

## 说明

本项目为学习用途的非商业改编；教材内容版权归人民教育出版社所有，如权利人提出异议将及时下架。
`
)

fs.copyFileSync(path.join(ROOT, 'guides', 'offline-pages.md'), path.join(SITE, 'guides-offline-pages.md'))
fs.mkdirSync(path.join(SITE, 'guides'), { recursive: true })
fs.renameSync(path.join(SITE, 'guides-offline-pages.md'), path.join(SITE, 'guides', 'offline-pages.md'))

const total = (dir) => {
  let n = 0
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    n += e.isDirectory() ? total(p) : fs.statSync(p).size
  }
  return n
}
console.log(`site/ 已生成：${(total(SITE) / 1024 / 1024).toFixed(2)} MB`)
for (const e of fs.readdirSync(SITE)) console.log('  ' + e)
