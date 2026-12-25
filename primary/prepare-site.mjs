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

浙江小学二年级上册语文、数学的**会讲解、能动手、纯离线**互动教材，基于人教版二年级上册教材改编，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath) 的互动教材形态制作。所有学习数据只保存在本机浏览器，不上传服务器。

- 在线地址：<https://vzjl.github.io/zj-primary-textbook/>
- 源码与文档：<https://github.com/vzjl/zj-primary-textbook>

## iPhone / iPad 使用（推荐）

1. 用 **Safari** 打开：<https://vzjl.github.io/zj-primary-textbook/>
2. 点「分享」→「**添加到主屏幕**」→「添加」。
3. 从桌面点「拾阶小学」图标打开，**第一次保持联网**，等页面底部出现「课程已缓存，可断网学习。」
4. 之后打开飞行模式也能正常学习：讲解、动手互动、检测、进度都可用。

详细步骤、更新说明和「进度与备份」见 [guides/offline-pages.md](guides/offline-pages.md)。
常见问题见 [guides/faq.md](guides/faq.md)。

## 电脑使用

- 直接双击下载的单文件 HTML（[download/](download/) 目录）即可离线使用，无需联网、无需安装。
- 或用 Chrome / Edge 打开上面的在线地址。

## 内容

- **数学**（人教版二年级上册，2025 新版编排）：26 节，覆盖分类与整理、1～6 的表内乘除法、厘米和米、身体上的尺子、校园小导游、7～9 的表内乘除法、复习与关联。
- **语文**（人教版二年级上册）：35 节，覆盖识字、课文、语文园地，含识字写字、朗读理解、词句运用等互动。
- **数学闯关测评卷**：4 套（长度单位、加法、减法、连加连减与加减混合）。

每课三步：**讲解** → **动手** → **检测**。学习进度存在本机浏览器，不上传；可在首页「进度与备份」导出 / 导入 JSON（导入前自动保存本机快照）。

## 主要功能

- **我的学习地图**：D0 摸底卷、V1.0 初诊 / 复测卷（语文 31 题、数学 28 题）、115 点知识点地图、六周家庭教学执行手册、九步教学、今日任务、间隔复习、周报、错题归因、错字档案、初诊 vs 复测对比。
- **数学实验室**：8 个单元「动手做 → 算式同步」演示（分类计数、乘法阵列、平均分、方向地图、断尺量、身体尺、7~9 口诀表、选运算）。
- **语文练习角**：朗读（不强制录音，本机即时回放 + 家长三档评价）、背诵（原文真隐藏，关键词 / 首句提示，对照原文评价）、写字（点选常用字，看 / 描 / 写 / 评，可打印田字格练习纸）、扩句（模仿 / 自己扩 / 自己造句，可由孩子口述、家长代录）。
- **错题本**：标注错在哪一步；重做需连续独立答对 2 次才出本。
- **年级目录**：目前开放二年级上册，其余年级显示为「规划中」。

## 数据与隐私

学习记录、错题本、诊断数据、错字档案、练习记录均保存在本机浏览器的 \`localStorage\`，无账号、无埋点、不上传。清除浏览器数据前请先导出备份。

## 授权与版权

- **代码**：MIT License，见 [LICENSE](LICENSE)。
- **教材内容**：基于人民教育出版社二年级上册教材改编，版权归人民教育出版社所有，仅用于非商业家庭学习与教学研究，见 [CONTENT-NOTICE.md](CONTENT-NOTICE.md)。
- **第三方组件与致谢**：见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 如权利人认为内容使用不当，请通过 GitHub Issue 联系，我们会及时调整或下架。
`
)

fs.copyFileSync(path.join(ROOT, 'guides', 'offline-pages.md'), path.join(SITE, 'guides-offline-pages.md'))
fs.mkdirSync(path.join(SITE, 'guides'), { recursive: true })
fs.renameSync(path.join(SITE, 'guides-offline-pages.md'), path.join(SITE, 'guides', 'offline-pages.md'))
fs.copyFileSync(path.join(ROOT, 'docs', 'faq.md'), path.join(SITE, 'guides', 'faq.md'))
for (const name of ['LICENSE', 'CONTENT-NOTICE.md', 'THIRD_PARTY_NOTICES.md']) {
  fs.copyFileSync(path.join(ROOT, name), path.join(SITE, name))
}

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
