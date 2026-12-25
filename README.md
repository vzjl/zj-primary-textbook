# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

浙江小学二年级上册语文、数学的 **会讲解 · 能动手 · 纯离线** 互动教材，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath) 的互动教材形态制作。所有学习数据只保存在本机浏览器，不上传服务器。

- 🌐 **在线网页版（iPhone / iPad 添加到主屏幕后可离线使用）**：<https://vzjl.github.io/zj-primary-textbook/>
- 📦 **离线单文件 HTML**：见 [`delivery/`](delivery/)（数学 / 语文 / 合订三份），电脑双击即可打开，无需联网、无需安装
- 🧭 **个性化学习地图**：D0 摸底卷 + V1.0 初诊 / 复测卷 + 115 点知识地图 + 六周家庭教学执行手册 + 九步教学 + 今日任务 / 间隔复习 / 周报
- 🧪 **V1.1 新增**：数学实验室、语文练习角、错题失败阶段与「连对出本」、错字间隔复习

## 目录

- [功能特性](#功能特性)
- [教材内容](#教材内容)
- [个性化学习系统](#个性化学习系统)
- [iPhone / 离线使用](#iphone--离线使用)
- [本地运行与构建](#本地运行与构建)
- [工程结构](#工程结构)
- [技术栈](#技术栈)
- [数据与隐私](#数据与隐私)
- [校验与测试](#校验与测试)
- [部署](#部署)
- [授权与版权](#授权与版权)
- [第三方组件与致谢](#第三方组件与致谢)
- [更新日志](#更新日志)
- [免责声明](#免责声明)

## 功能特性

- **每课三步**：讲解（怎么想、为什么）→ 动手（亲手操作、观察变化）→ 检测（即时解析与得分）。
- **8 种动手互动**：分类、点阵、分组、连线、排序、选择、测量、计算，全部为原生按钮 / 输入框，适配触屏与键盘。
- **12 套数学闯关测评卷**：覆盖人教版二上第 1–12 周（长度单位、加减法、乘法的初步认识与 2～9 的乘法口诀、角的初步认识、观察物体、解决问题），整卷作答、逐题讲解、错题重做。
- **数学实验室（V1.1）**：8 个单元「动手做 → 算式同步」演示——分类计数、乘法阵列、平均分、方向地图、断尺量、身体尺、7~9 口诀表、选运算；数学科目页和每节数学课讲解页都能进入。
- **语文练习角（V1.6）**：朗读（不强制录音，本机即时回放 + 家长三档评价）、背诵（原文真隐藏，关键词 / 首句提示，对照原文三档评价）、写字（点选常用字，看 / 描 / 写 / 评四步，可打印 A4 田字格练习纸）、扩句（模仿 / 自己扩 / 自己造句，可由孩子口述、家长代录）；练习记录随备份保存。
- **错题本（V1.1）**：按科目汇总错题，可标注错在哪一步（审题 / 列式 / 计算 / 单位 / 检查 / 求助）；重做答对需**连续独立答对 2 次**才出本，答错清零。
- **错字档案（V1.1）**：记录易错生字，按「待复习 → 学习中 → 已掌握」安排下次抽测日期，连对 3 次可出档。
- **进度与备份**：学习进度、错题本、诊断数据、错字档案、练习记录可整体导出 / 导入 JSON；导入前自动保存本机快照；重置按「全部 / 当前年级 / 当前科目」分级确认。
- **离线可用**：单文件 HTML 与 PWA 两种形态，PWA 首次联网缓存后支持飞行模式使用。
- **纯本机数据**：无账号、无埋点、无网络上传。

## 教材内容

| 学科 | 课时 | 范围 |
|---|---|---|
| 数学（人教版二年级上册，2025 新版编排） | 26 节 | 一 分类与整理、二 1～6 的表内乘法、三 1～6 的表内除法、四 厘米和米、综合与实践 身体上的尺子 / 校园小导游、五 7～9 的表内乘、除法、六 复习与关联 |
| 语文（人教版二年级上册） | 35 节 | 识字、课文、语文园地；识字写字、朗读理解、词句运用 |
| 数学闯关测评卷 | 12 套 | 第 1–12 周：长度单位、加法、减法、连加连减与加减混合、解决问题与整理复习、角的初步认识、乘法初步认识与 5 的口诀、2～4 的口诀与乘加乘减、6 的口诀与解决问题、观察物体、7/8 的口诀与解决问题、9 的口诀与解决问题 |

> 课时页脚标注对应教材页码，内容为人教版教材的互动化改编，不含教材原件扫描件。

## 个性化学习系统

首页「🧭 我的学习地图」提供一套本地运行的个性化学习闭环：

- **初诊摸底**：D0 摸底卷（语文 19 题 / 数学 18 题）与 **V1.0 初始诊断测试卷**（语文 31 题 100 分、数学 28 题 100 分），按知识点记录首次答案、独立完成度、提示次数、口头解释、家长观察与延迟复测。
- **知识点地图**：115 个知识点（语文 52 / 数学 63），标注教材归属、能力等级、前置依赖、承载课时、重难点、常见错误与补救，支持按学科 / 领域 / 教材 / 状态筛选，并提供掌握度格。
- **六周家庭教学执行手册**：W1–W6 每日安排、语文《小雨和小树》与数学「24 颗玻璃珠」六步示范、八类错误归因（K/U/S/M/R/E/C/T）、1/3/7/14 天间隔复习、每周复测与周报、第二轮进入判据（70% 同步基础 + 20% 能力提升 + 10% 适度超前）。
- **九步教学**：复习 → 诊断 → 归因 → 讲解 → 示范 → 练习 → 反馈 → 迁移 → 计划，题目与课时、知识点打通。
- **今日任务 / 间隔复习 / 周报**：按每日预算与学科权重生成任务；周报对比变化而非只看分数。
- **初诊 vs 复测对比**：按知识点对比前后两次诊断的掌握变化。
- **年级目录**：由 `primary/src/content/grades/index.json` 驱动；目前只登记「二年级上册」，首页自动隐藏年级切换与「未来规划」入口，登记第二个已开课年级后会自动显示。学习进度与错题本按年级隔离保存。

设计文档与内容源文件见 [`design/`](design/)、[`primary/src/content/grades/`](primary/src/content/grades/)。

## iPhone / 离线使用

### 在线版（推荐，可添加到主屏幕）

1. 用 **Safari** 打开 <https://vzjl.github.io/zj-primary-textbook/>；
2. 点「分享」→「添加到主屏幕」→「添加」；
3. 从桌面图标打开（第一次保持联网），等页面底部显示「课程已缓存，可断网学习。」；
4. 之后飞行模式也能正常学习：讲解、动手互动、检测、学习地图与进度都可用。

### 单文件离线版

下载 [`delivery/`](delivery/) 中的 HTML，在电脑浏览器双击打开即可；iPhone 上「文件」App 直接预览 HTML 不会运行脚本，建议使用在线 PWA 或 Safari 打开。

详细步骤、更新说明、进度备份与常见问题见 [guides/offline-pages.md](guides/offline-pages.md) 与 [docs/faq.md](docs/faq.md)。

## 本地运行与构建

环境：Node.js 20+（开发使用 26.15.1）、npm。依赖已随仓库 `package-lock.json` 锁定。

```bash
# 在仓库根目录安装依赖（primary/ 使用根 node_modules）
npm install

cd primary

# 校验与测试
npm run check                 # 内容 + 诊断 + V1.0 数据校验 + TypeScript 类型检查
npm test                      # 进度 / 诊断 / V1.0 逻辑测试

# 构建
node offline.mjs              # 生成 delivery/ 合订版离线 HTML
node offline.mjs --only math  # 仅数学
node offline.mjs --only chinese
node pwa.mjs                  # 生成 web/ 网页版（PWA）
node prepare-site.mjs         # 整理 site/ 发布目录（GitHub Pages 根）
node serve-web.mjs            # 本地预览 web/（127.0.0.1，可查看 /phone 二维码页）
```

也可单独运行 `node validate-content.mjs`、`node validate-diagnosis.mjs`、`node validate-v1.mjs`、`node test-progress.mjs`、`node test-diagnosis.mjs`、`node test-v1.mjs`、`node test-sw.mjs` 与 `../node_modules/.bin/tsc --noEmit`。

修改 `design/v1-src/` 后运行 `node design/v1-src/build-map.mjs && node design/v1-src/build-docs.mjs` 重新生成 V1.0 数据与文档。开发与数据模型细节见 [docs/architecture.md](docs/architecture.md)。

## 工程结构

```
primary/          教材应用源码（React + TypeScript + Vite）
  src/content/grades/<年级>/  分年级内容：math 数学 26 节、chinese 语文 35 节、papers 测评卷 12 张
  src/content/grades/<年级>/diagnosis/  诊断数据：D0 卷、V1.0 卷、知识点目录、课时—知识点映射、六周手册
  src/content/grades/index.json  年级目录（已开课年级 grades、未来规划 planned）
  src/App.tsx      首页 / 科目页 / 课时页路由与「我的学习地图」入口
  src/Hands.tsx    8 种「动手」互动组件（全为点击 / 输入，无拖拽）
  src/Paper.tsx    互动测评卷（整卷作答、错题重做、逐题讲解）
  src/DiagView.tsx D0 摸底卷与学习地图（地图 / 计划 / 复习 / 周报）
  src/NineStep.tsx 九步教学
  src/V1View.tsx   V1.0 初诊 / 复测卷、知识点地图、六周手册、错字档案
  src/MathLab.tsx  数学实验室（8 单元动手演示与算式同步）
  src/ChinesePractice.tsx  语文练习角（朗读 / 背诵 / 写字 / 扩句）
  src/diagnosis.ts 答题记录、掌握度、归因、复习计划、周报
  src/diagContent.ts / src/v1Content.ts  诊断内容读取
  src/v1Model.ts / src/v1Diag.ts  V1.0 数据模型与判分、错字档案、前后对比、练习记录
  src/progress.ts  学习进度、错题本（失败阶段 / 连对出本）、JSON 导入导出与分级重置
  src/pwaStatus.ts 网页版离线缓存状态条
  offline.mjs      生成单文件离线 HTML → delivery/
  pwa.mjs          生成网页版（PWA）→ web/
  prepare-site.mjs 整理发布目录 → site/
  serve-web.mjs    本地预览 web/（含局域网二维码页）
  validate-content.mjs / validate-diagnosis.mjs / validate-v1.mjs 内容与诊断数据校验
  test-progress.mjs / test-diagnosis.mjs / test-v1.mjs / test-sw.mjs 逻辑测试
delivery/         单文件离线 HTML（语文 / 数学 / 合订，构建产物，不入库）
web/              网页版构建产物（不入库）
site/             GitHub Pages 发布目录（构建产物，不入库）
design/           设计文档与大纲
  v1/             01 初始诊断测试卷、02 知识点地图、03 六周家庭教学执行手册（V1.0）
  v1-src/         上述文档的生成脚本（build-map.mjs / build-docs.mjs）
docs/             架构、常见问题、更新日志
guides/           使用说明、教师笔记与反馈记录
public/           图标、字体等公共资源
```

`creator/`、`curriculum/`、`research/`、`skills/`、`reference/` 等为参考项目（ShiJieMath）遗留资料，不参与本教材运行。

## 技术栈

- **应用**：React 19 + TypeScript + Vite 8，单文件构建（IIFE 单 chunk，CSS / JS 内联）。
- **PWA**：手写 Service Worker（`sw.js` 预缓存 + cache-first 导航回退 + 版本清理），`manifest.webmanifest` + iOS meta，无需额外运行时。
- **内容**：JSON 驱动的课时、试卷与诊断数据，构建前由脚本校验字段与知识点 ID 一致性。
- **测试**：Node 原生测试脚本（逻辑层）+ 类型检查；Service Worker 逻辑独立测试。

## 数据与隐私

- 所有学习记录（进度、错题本、诊断层、错字档案、练习记录）保存在本机 `localStorage`，**不上传、不联网、无账号、无统计埋点**。
- 可随时在首页「进度与备份」导出 JSON 备份或导入恢复；导入前自动把当前本机数据快照存入 `zj-primary-before-import`，重置前有二次确认。
- 语文朗读录音仅在本页面临时生成音频 URL 用于回放，不持久化保存、不上传。
- 清除浏览器 / Safari 网站数据会清空本机进度，换设备前请先导出备份。

## 校验与测试

| 检查 | 命令 | 覆盖 |
|---|---|---|
| 课时 / 试卷内容 | `node validate-content.mjs` | 数学 26 节、语文 35 节、试卷 12 张的字段、互动类型与题量 |
| 诊断内容 | `node validate-diagnosis.mjs` | D0 卷、115 点知识点目录、课时—知识点映射 |
| V1.0 内容 | `node validate-v1.mjs` | 初诊卷 31 + 28 题、100 分模块配分、知识点地图与手册一致性 |
| 类型检查 | `tsc --noEmit` | 严格模式 TypeScript |
| 逻辑测试 | `node test-progress.mjs` / `test-diagnosis.mjs` / `test-v1.mjs` / `test-sw.mjs` | 备份校验、错题出本、掌握度、错字复习、判分与 Service Worker |

> 无头浏览器在部分受限环境中不可用，页面点击流程未纳入自动化测试；改动界面后建议本地打开走一遍。

## 部署

- 仓库 `source` 分支为源码，`main` 分支为 GitHub Pages 发布树（`site/` 内容，Pages 从 `main` 根目录发布）。
- 发布流程：`cd primary && node pwa.mjs && node prepare-site.mjs`，再通过 GitHub API 脚本将 `site/` 提交到 `main`、源码同步到 `source`（脚本见 `primary/push-*.mjs`）。
- 网页版为纯静态站点，无后端依赖，可部署到任何静态托管。

## 授权与版权

- **代码**：以 **MIT License** 发布，见 [`LICENSE`](LICENSE)。原始互动教材框架来自 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)（MIT），本项目在其基础上独立改写并扩展。
- **教材内容**：课时讲解、题目、诊断卷、知识地图与六周手册基于人民教育出版社二年级上册语文 / 数学教材改编，**教材内容版权归人民教育出版社所有**，仅用于非商业的家庭学习与教学研究，不授予任何商业使用许可。详见 [`CONTENT-NOTICE.md`](CONTENT-NOTICE.md)。
- 如权利人认为内容使用不当，请通过 GitHub Issue 联系，我们会及时调整或下架。

## 第三方组件与致谢

- [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)：互动教材形态、页面结构与方法论参考（MIT）。
- 语文练习角与数学实验室的产品思路参考了 `shiyi-learn`、`qi-math-learning` 等开源 / 公开项目，仅参考功能设计，未复制代码、题目或数据。
- 前端依赖：React、React DOM、Vite、TypeScript 等；完整许可与署名见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
- 图标沿用参考项目 `public/icons/` 的图片，如需替换可直接覆盖三张 PNG 后重新构建。

## 更新日志

- 2026-12-24：数学闯关测评卷补齐至 12 套（第 5–12 周：解决问题、角的初步认识、乘法初步认识、2～9 的乘法口诀、观察物体）；图片题改写为等价文字题，个别题按原卷答案页还原。
- V1.1（2026-12）：错题失败阶段与连对出本、错字间隔复习、数学实验室、语文练习角、导入前快照、文档与授权补充。
- V1.0（2026-12）：V1.0 初诊 / 复测卷、115 点知识地图、六周家庭教学执行手册、错字档案、初诊 vs 复测对比。
- 更早：D0 摸底卷、掌握度 / 归因 / 间隔复习 / 九步教学 / 学习地图、数学闯关测评卷、错题本、iPhone PWA 适配、年级目录。

完整记录见 [docs/changelog.md](docs/changelog.md)。

## 免责声明

本项目为个人学习用途的非商业项目，与人民教育出版社无关。教材内容仅作家庭学习与教学研究使用；使用前请以学校实际教材为准。软件按「原样」提供，不附带任何明示或暗示担保。
