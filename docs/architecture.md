# 架构与开发指南

本文面向继续维护或扩展本教材的开发者，说明运行方式、目录职责、数据模型与扩展流程。用户使用说明见根目录 [README.md](../README.md) 与 [guides/offline-pages.md](../guides/offline-pages.md)。

## 1. 应用形态

同一套 React 源码通过 `primary/build-html.mjs` 构建成三种产物：

| 形态 | 命令 | 产物 | 说明 |
|---|---|---|---|
| 单文件离线 HTML | `node offline.mjs [--only math\|chinese\|all]` | `delivery/拾阶小学·二年级上册*.html` | JS / CSS 全部内联为单个 IIFE chunk，`publicDir:false`，无外部请求 |
| PWA 网页版 | `node pwa.mjs` | `web/` | 单文件 `index.html` + `manifest.webmanifest` + `sw.js` + `icons/` |
| GitHub Pages 发布树 | `node prepare-site.mjs` | `site/` | 复制 `web/`、三份离线 HTML 与使用说明 |

`pwa.mjs` 会按 `index.html` 内容哈希生成 Service Worker 版本号；`sw.js` 预缓存 `index.html`、manifest、图标等，导航请求优先命中缓存，断网时回退到已缓存的 `index.html`。PWA 相关逻辑在 `src/pwaStatus.ts`，缓存清理在 `public/cache-cleanup.js`。

## 2. 目录与模块

```
primary/src/
  main.tsx            入口
  App.tsx             路由（首页 / 科目 / 课时 / 试卷 / 错题本 / 学习地图 / V1 等）与备份面板
  content.ts          读取年级内容 JSON，导出 subjects / lessons / unitsOf / findLesson
  types.ts            Lesson / Hands / Quiz 等类型
  Hands.tsx           8 种动手互动组件
  Paper.tsx           互动测评卷
  DiagView.tsx        D0 摸底卷与学习地图（地图 / 计划 / 复习 / 周报）
  NineStep.tsx        九步教学
  V1View.tsx          V1.0 初诊 / 复测卷、知识点地图、六周手册、错字档案
  MathLab.tsx         V1.1 数学实验室（8 单元）
  ChinesePractice.tsx V1.1 语文练习角（朗读 / 背诵 / 写字 / 扩句）
  diagnosis.ts        D0 / 诊断层：答题记录、掌握度、归因、间隔复习、周报
  diagContent.ts      D0 卷与知识点目录读取
  v1Content.ts        V1.0 卷 / 地图 / 手册读取
  v1Model.ts          V1.0 类型与数据清洗（V1Layer）
  v1Diag.ts           V1.0 判分、记录、知识点进度、错字档案、练习记录、前后对比
  progress.ts         学习进度、错题本、备份导入导出与分级重置
  pwaStatus.ts        离线缓存状态条
  styles.css          全站样式（含 iOS 触控与安全区适配）
```

### 内容目录

`primary/src/content/grades/index.json` 登记已开课年级（`grades`）与规划清单（`planned`）。当前只有 `g2-t1`：

```
g2-t1/
  math/m01.json … m26.json        数学 26 节
  chinese/c01.json … c35.json     语文 35 节
  papers/p-math-w01.json … w12    数学闯关卷（第 1–12 周）
  diagnosis/
    d0-chinese.json / d0-math.json    D0 摸底卷
    kp-catalog.json                   115 点知识点目录
    lessons-kp.json                   课时—知识点映射
    v1-chinese.json / v1-math.json    V1.0 诊断卷
    v1-map.json                       知识点地图（115 点）
    v1-manual.md                      六周家庭教学执行手册
```

课时 JSON 字段：`id, subject, order, unitNo, unit, no, title, page, intro, story, explain[], hands, quiz[], tip`。字段与互动约束见 [`primary/CONTENT_SCHEMA.md`](../primary/CONTENT_SCHEMA.md)、[`primary/PAPER_SCHEMA.md`](../primary/PAPER_SCHEMA.md)、[`primary/CONTENT_SPEC_AGENT.md`](../primary/CONTENT_SPEC_AGENT.md)。

## 3. 本地数据模型

所有数据存于 `localStorage`，键如下：

| 键 | 内容 | 模块 |
|---|---|---|
| `zj-primary-v1` | 课时进度 `{ [lessonId]: { hands?, done?, score?, paperScore?, paperTotal? } }` | `progress.ts` |
| `zj-primary-wrong` | 错题本（含 `failStage`、`rightStreak`、`times` 等） | `progress.ts` |
| `zj-primary-diag-v1` | 诊断层 `DiagnosisLayer`：`answers`、`mastery`、`reviewPlan`、`profile`、`v1`（V1.0 记录、错字档案、练习记录） | `diagnosis.ts` |
| `zj-primary-grade` | 当前选中年级 | `App.tsx` |
| `zj-primary-before-import` | 导入备份前的本机快照 | `progress.ts` |
| `zj-primary-mathlab-v1` | 数学实验室通关状态 | `MathLab.tsx` |

### 备份格式

`progress.ts` 的 `exportRecs()` 输出 JSON：

```json
{
  "format": "zj-primary-progress",
  "version": 3,
  "exportedAt": "ISO 时间",
  "records": { "...": {} },
  "wrong": [],
  "diagnosis": {}
}
```

`previewRecs()` / `importRecs()` 严格校验格式、版本、大小（512 KB 上限）、记录条数与字段白名单，拒绝 `__proto__ / constructor / prototype` 等键；未知字段会被清洗。V2 旧备份可导入且不清空现有诊断层；仅含 V1 初诊数据的备份也可正常往返。新增字段时必须同步更新 `cleanLayer` / `cleanWrong` 等清洗函数与 `test-progress.mjs` / `test-v1.mjs`。

### 关键业务规则

- **掌握度**：答对加分（难度、独立、首次、延迟、迁移系数），答错扣分；`<40` 未掌握、`<70` 学习中、`<90` 基本掌握、`≥90` 且迁移题独立答对才「已掌握」。
- **错题出本（V1.1）**：重做答对一次 `rightStreak+1`，连续 2 次独立答对才移出错题本；答错清零；可标注失败阶段（`answer / order / calculation / unit / reading / help`）。
- **错字档案（V1.1）**：`status` 为 `review → learning → mastered`；答对连对 +1，`learning` 下次 1 天后复习，连对 3 次转 `mastered`（7 天后复查，可出档）；答错回到 `review` 并清零。
- **V1.0 诊断卷**：按知识点记录首答、独立完成方式（`hints` 0–3）、补充说明（解释 / 提示后表现 / 依据）、家长观察；交卷后同步写入诊断层掌握度、错题归因与间隔复习队列。
- **错题归因**：8 类标签 K/U/S/M/R/E/C/T 与对应动作定义在 `diagnosis.ts`，周报按变化而非分数呈现。

## 4. 校验与测试

```bash
cd primary
npm run check   # validate-content / validate-diagnosis / validate-v1 / tsc --noEmit
npm test        # test-progress / test-diagnosis / test-v1
node test-sw.mjs
```

- 校验脚本读取 `src/content/grades/g2-t1/` 与 `design/` 大纲中的知识点 ID 表，确保课时、题目、诊断卷引用的 `kpId` 均合法。
- 逻辑测试在 Node 下直接执行 `.ts` 源码（Node 原生类型剥离），通过 mock `localStorage` 验证判分、掌握度、错题、错字、备份往返。
- 修改 `design/v1-src/` 中的生成脚本后，运行 `node design/v1-src/build-map.mjs && node design/v1-src/build-docs.mjs` 重新生成 `design/v1/` 与 `primary/src/content/grades/g2-t1/diagnosis/` 下的数据文件。

## 5. 扩展指南

### 新增课时

在对应 `src/content/grades/<grade>/<subject>/` 下新增 JSON，字段遵循 `CONTENT_SCHEMA.md`，运行 `npm run check`。`content.ts` 通过 `import.meta.glob` 自动收集，无需改路由。

### 新增年级

1. 在 `grades/index.json` 的 `grades` 登记年级，从 `planned` 移除，并创建 `grades/<id>/{math,chinese,papers,diagnosis}/`；
2. 内容与诊断数据通过校验后，首页会自动出现年级切换与未来规划入口；
3. 当前单文件 HTML 的标题与文件名写死「二年级上册」，需同步修改 `primary/build-html.mjs` 的 `TITLES`、`primary/offline.mjs` 输出名与 `primary/pwa.mjs` manifest 文案。

### 修改 PWA / 部署

- `node pwa.mjs` 重新生成 `web/`（含新版本号）；
- `node prepare-site.mjs` 刷新 `site/` 与 `site/README.md`；
- 通过 `primary/push-source-api.mjs`（源码 → `source` 分支）与 `primary/push-site-api.mjs`（`site/` → `main` 分支）经 GitHub REST API 发布，避开 Windows 下 git / curl 的 TLS 问题。使用前设置 `GH_TOKEN` 环境变量（`gh auth token`）。

## 6. 已知限制

- 页面交互未纳入自动化浏览器测试（受限环境无头浏览器不可用），界面改动后建议本地手动走查。
- 数学实验室的算式同步为演示型联动，不替代纸笔练习；语文朗读不提供自动语音评测，由家长听评。
- 语文朗读录音仅本页面临时回放，不持久化。
- 当前只支持二年级上册；其余年级在「未来规划」中占位。
