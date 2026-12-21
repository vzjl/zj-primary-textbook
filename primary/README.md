# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

浙江小学二年级上册语文、数学的「会讲解、能动手、纯离线」互动教材，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath) 的形态制作。

## 入口

- **在线 / iPhone（推荐）**：<https://vzjl.github.io/zj-primary-textbook/>，Safari「分享 → 添加到主屏幕」，联网打开一次待出现「课程已缓存，可断网学习。」后即可飞行模式使用。详见 [guides/offline-pages.md](../guides/offline-pages.md)。
- **单文件离线版**：[delivery/](../delivery/) 中的三份 HTML（数学 / 语文 / 合订），双击即可离线打开。
- **电脑开发预览**：见下方「本地构建」。

## 目录

- `primary/`：React + TypeScript 源码、内容 JSON（26 节数学 + 35 节语文 + 4 套试卷）、构建脚本。
- `src/content/grades/`：按年级 / 学期组织的内容目录（当前 `g2-t1`）。`index.json` 的 `grades` 是已开课年级，`planned` 是未来规划清单；首页会同时展示两者（规划项不可点击）。新增年级时只需加入目录、在 `grades` 登记，并用 `offline.mjs` 的 `TITLES` 补标题。
- `delivery/`：单文件离线 HTML（构建产物，不入库）。
- `web/`：PWA 构建产物（不入库）。
- `site/`：GitHub Pages 发布树（构建产物，不入库）。
- `guides/`：使用说明与教师笔记。
- `materials/`：教材 PDF 与文字提取（不入库）。
- `reference/`：参考项目副本。
- `src/`、`assets.mjs`、`creator/`、`curriculum/`、`offline.mjs`、`index.html` 等：参考项目的其余工具与模板。

## 本地构建

环境：Node.js 26.x（本工作区 `.tools/node-v26.15.1-win-x64`）。在 `primary/` 目录执行：

```bash
export PATH="<仓库>/.tools/node-v26.15.1-win-x64:$PATH"

node validate-content.mjs          # 内容校验（含试卷与 schema）
node test-progress.mjs             # 进度读写逻辑
node test-sw.mjs                   # Service Worker 逻辑
../node_modules/.bin/tsc --noEmit  # 类型检查

node offline.mjs                   # 生成 delivery/ 三份单文件 HTML
node pwa.mjs                       # 生成 web/ PWA
node prepare-site.mjs              # 生成 site/ 发布树
```

## 同步到 GitHub

Windows 内置 git/curl 的 schannel 凭据在此环境不可用；本工程用 Node.js TLS 栈推送：

```bash
cd primary
TOKEN=$(gh auth token) node push-source.mjs   # 推送源码分支 source（保留历史）
GH_TOKEN=$(gh auth token) node push-site-api.mjs # 通过 REST API 发布 site/ 到 main（Pages）
```

`push-pages.mjs` 是 isomorphic-git 直推 main 的备用脚本；因本地 main 与远端 main 历史不相关，实际发布使用 `push-site-api.mjs`。

## 版权

非商业学习用途改编；教材内容版权归人民教育出版社所有，如权利人提出异议将及时下架。第三方依赖许可见 [THIRD_PARTY.txt](../THIRD_PARTY.txt)。
