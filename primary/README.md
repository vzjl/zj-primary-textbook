# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

浙江小学二年级上册语文、数学的「会讲解、能动手、纯离线」互动教材，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath) 的形态制作。

## 入口

- **在线 / iPhone（推荐）**：<https://vzjl.github.io/zj-primary-textbook/>，Safari「分享 → 添加到主屏幕」，联网打开一次待出现「课程已缓存，可断网学习。」后即可飞行模式使用。详见 [guides/offline-pages.md](../guides/offline-pages.md)。
- **单文件离线版**：[delivery/](../delivery/) 中的三份 HTML（数学 / 语文 / 合订），双击即可离线打开。
- **电脑开发预览**：见下方「本地构建」。

## 功能

- 26 节数学 + 35 节语文，每课三步：讲解 / 动手 / 检测；4 套数学闯关测评卷、错题本（标注失败阶段，连续独立答对 2 次出本）。
- 首页「🧭 我的学习地图」：D0 摸底卷（语文 19 题、数学 18 题）、V1.0 初诊 / 复测卷（语文 31 题、数学 28 题，满分 100）、九步教学、今日任务、间隔复习、周报、错题归因。
- V1.0 知识点地图（115 点，语文 52 / 数学 63）与六周家庭教学执行手册；错字档案（连对 3 次出档）；初诊 vs 复测知识点对比。
- V1.1 数学实验室（8 单元动手演示与算式同步）、语文练习角（朗读 / 背诵 / 写字 / 扩句）；导入备份前自动保存本机快照。
- 首页年级切换由 `src/content/grades/index.json` 驱动：仅登记一个已开课年级时自动隐藏年级选项与未来规划，直接显示该学期内容；登记多个年级后自动显示。
- 学习进度、错题本、诊断数据（含 V1.0 记录、错字档案、练习记录）整体保存在本机浏览器，可在首页「进度与备份」导出 / 导入 JSON 并分级重置。

## 目录

- `src/`：React + TypeScript 源码（`App.tsx`、`Hands.tsx`、`Paper.tsx`、`DiagView.tsx`、`NineStep.tsx`、`V1View.tsx`、`MathLab.tsx`、`ChinesePractice.tsx`、`diagnosis.ts`、`v1Diag.ts`、`v1Model.ts`、`progress.ts` 等）。
- `src/content/grades/`：按年级 / 学期组织的内容目录（当前 `g2-t1`：数学 26 节、语文 35 节、试卷 4 套、`diagnosis/` 诊断数据）。`index.json` 的 `grades` 是已开课年级，`planned` 是未来规划清单。
- `delivery/`：单文件离线 HTML（构建产物，不入库）。
- `web/`：PWA 构建产物（不入库）。
- `site/`：GitHub Pages 发布树（构建产物，不入库）。
- `guides/`：使用说明与教师笔记。
- `docs/`：架构与开发指南、常见问题、更新日志（见根目录 [docs/architecture.md](../docs/architecture.md)）。
- `materials/`：教材 PDF 与文字提取（不入库）。
- `reference/`：参考项目副本。
- `src/`、`assets.mjs`、`creator/`、`curriculum/`、`offline.mjs`、`index.html` 等：参考项目的其余工具与模板。

## 本地构建

环境：Node.js 26.x（本工作区 `.tools/node-v26.15.1-win-x64`）。在 `primary/` 目录执行：

```bash
export PATH="<仓库>/.tools/node-v26.15.1-win-x64:$PATH"

npm run check                      # 内容校验 + 诊断校验 + V1.0 校验 + 类型检查
npm test                           # 进度 / 诊断 / V1.0 逻辑测试
node offline.mjs                   # 生成 delivery/ 三份单文件 HTML
node pwa.mjs                       # 生成 web/ PWA
node prepare-site.mjs              # 生成 site/ 发布树
node serve-web.mjs                 # 本地预览 web/（含 /phone 二维码页）
```

也可单独运行 `validate-content.mjs`、`validate-diagnosis.mjs`、`validate-v1.mjs`、`test-progress.mjs`、`test-diagnosis.mjs`、`test-v1.mjs`、`test-sw.mjs`。V1.0 文档与数据生成脚本在 `../design/v1-src/`（`build-map.mjs`、`build-docs.mjs`）。

## 同步到 GitHub

Windows 内置 git/curl 的 schannel 凭据在此环境不可用；本工程用 Node.js TLS 栈推送：

```bash
cd primary
GH_TOKEN=$(gh auth token) node push-source-api.mjs   # 通过 REST API 同步当前 source 分支源码
GH_TOKEN=$(gh auth token) node push-site-api.mjs     # 通过 REST API 发布 site/ 到 main（Pages）
```

`push-pages.mjs` 是 isomorphic-git 直推 main 的备用脚本；因本地 main 与远端 main 历史不相关，实际发布使用 `push-site-api.mjs`。

## 版权

非商业学习用途改编；代码以 MIT License 发布（见 [LICENSE](../LICENSE)）；教材内容版权归人民教育出版社所有（见 [CONTENT-NOTICE.md](../CONTENT-NOTICE.md)）；第三方依赖与参考项目许可见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)。
