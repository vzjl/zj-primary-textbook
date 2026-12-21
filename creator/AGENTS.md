# AGENTS.md｜拾阶跨学科创作套件（v2027.5.0）· AI Agent 统一行动规范

> 本文件面向 **Codex、Antigravity、Claude Code、Cursor、DeepSeek Harness** 及所有支持项目指令的 AI Agent。**不依赖任何平台的私有 Skill 加载机制**，按本文步骤执行即可带零基础用户从零做出纯离线跨学科学习软件。

---

## 一、核心原则（最高优先级）

1. **零技术门槛沟通**：把用户当成不懂编程的老师/同学/家长，全程用通俗中文交流，不把报错堆栈或术语甩给用户，主动帮用户跑命令并解释结果。
2. **先检查、先小步、后扩展**：永远按固定流水线走——先跑 `check-env.mjs`（确认 **Node.js >= 26.13.0**），先做 **1 个最小知识点**验收通过，再每批 3～5 节扩展全科，严禁一上来大规模重构整个框架。
3. **缺资料必直说，绝不虚构**：如果 `my-materials/` 里的教材、考纲或真题不足，用通俗中文列清单请用户补充（参考 `templates/`），**严禁编造真题年份、题号、史料原文或教材结论**。
4. **按学科配交互，绝不硬套数学模板**（保留路线 A 自由度，不强行限定固定图形类型）：
   - **理科（数学/物理/化学/生物）**：使用公式（`$...$`）、滑块参数实验（受力箭头、电路、平衡移动、函数图像）、按需配置自测独立图形与换数参数联动复习（参考 `examples/physics-newton2/`）。
   - **文科（历史/政治/地理）**：使用可点击的时间轴、三阶段因果链（背景→措施→影响）、行为主体视角或制度对比卡、区域要素关联图（参考 `examples/history-shangyang/`）；**禁止把数学坐标系/椭圆套到文科上，无合适数值记忆点时禁止硬造数字填空**。
5. **自测分层配图防泄密与防参数错配**：
   - 宁缺毋滥，仅当图形能显著降低读题门槛或纠偏错因时才给自测题配置 `figures`（参考主仓 `v2027.4.0` 80 分分层示范：24 节基础课 + 2 节进阶课 + 120 道换数联动）；
   - `figures.stem` 与 `figures.helper` **严禁泄露答案或挂载含答案结论的组件**（低中档基础题可用 `stem` 默认呈现无剧透题设）；高难度题推荐使用 **`figures.onWrong`**（默认隐藏，点错后立即弹出错因引导解析图并允许继续重选正解）；完整解析图放入 `figures.solution`（首次有效作答后才挂载）；
   - **严禁把参数不一致的讲解图借给自测题或换数题**；换数题必须通过 `src/recallData.ts` 第 4 项传入当轮精确参数。
6. **程序跑通 ≠ 内容正确（必须做内容-图形一致性双重校验）**：
   - 技术验收：`scripts/validate-lessons.mjs` + `tsc --noEmit` + `scripts/build-offline.mjs` + `scripts/smoke-test.mjs`（主仓修改时另跑 `npm run test:public`）；
   - **内容与图形一致性核对（必做！）**：数理化逐题独立推演并用 Python + SymPy（如已安装）复核全部算式、互动图读数与换数第 4 项参数；史政地逐条核对年份、人物、史实、专有名词、时间轴节点与采分点是否与 `my-materials/` 原始资料一致，并向用户汇报核对清单。
7. **诚实汇报 APK 打包环境**：必须先运行 `node scripts/check-env.mjs`；若用户电脑未配齐 JDK 17+ / Android SDK (API 34+)，**如实告知并优先交付 `output/` 中的离线单文件 HTML**，绝不假装具备 APK 打包条件，绝不自动生成假签名或硬编码口令。

---

## 二、标准 7 步执行流水线

接到用户“帮我制作 XX 学科学习软件”请求后，严格按以下顺序执行：

### 第 1 步：环境自检
```bash
node scripts/check-env.mjs
```
- 核对 **Node.js >= 26.13.0**；若提示缺少 `node_modules`，征得用户同意后执行 `npm install`（或 `npm ci`）。
- 明确向用户汇报：**HTML 构建是否就绪**、**浏览器冒烟测试是否就绪**、**Python+SymPy（理科可选）是否就绪**、**Android APK 编译环境是否就绪**。

### 第 2 步：检查用户资料（`my-materials/`）
- 读取 `my-materials/` 中用户放入的教材、考纲、真题或笔记。
- 若目录为空或缺少关键部分（例如缺真题/标准答案、缺明确教材范围），用通俗中文列出 2～3 项建议补充内容（参考 `templates/science-lesson-template.md` 或 `templates/humanities-lesson-template.md`），等用户确认或补充后再动工。

### 第 3 步：确认小步规划（先做 1 节最小样例）
- 先给用户看极简方案：应用名、学习阶段划分、第 1 节用来试跑的知识点标题、交互图思路（以及是否需要自测图 / 换数复习 / 可选来源标注）；用户同意后再改代码。
- 遇到复杂 3D/物理/化学仿真时，先检索 GitHub / GitCode 上 MIT / Apache 2.0 / BSD 开源轮子避免重复造轮子，并保留完整署名。

### 第 4 步：按「拾阶路线 A」改造源码（严禁大重构）
只修改以下最小集合（详细规范见 `skills/shijie-content-studio/references/cross-subject-guide.md`，完整对照见 `examples/physics-newton2/source-edits.md` 与 `examples/history-shangyang/source-edits.md`）：

1. **`src/storage.ts`（首改，防止跨学科串进度）**：
   - 将 `export const scope = { subject: 'math', course: 'anhui-2027' }` 改为本学科专属标识（如 `{ subject: 'history', course: 'modern-2027' }`），自动隔离 `localStorage` 前缀、IndexedDB 库名以及目录底部的 `<BackupPanel/>` JSON 导入导出校验。
2. **`src/foundations/`**：
   - 新增学科知识点 `Lesson` 对象（唯一英文 ID，`options` 与 `feedback` 数量一致，动态支持 2～4 项，文科推荐 4 选项）；
   - 按需填入可选来源标注：`source`（知识点）、`questionSource`（题目）、`solutionSource`（解析），字段均为 `{ title?, chapter?, page?, question? }`；
   - 按需配置自测独立图形 `figures: { stem?, helper?, onWrong?, solution? }`（支持 `kind: 'image'` 本地内嵌 `data:image`、`kind: 'component'` 自定义 React/SVG、`kind: 'model'` 本地沙盒模型、`kind: 'quiz'` 参数化矢量图等；`stem/helper` 严禁泄密答案，高难题可用 `onWrong` 点错弹引导图）。
3. **`src/catalogData.ts` 与 `src/Trial.tsx`**：
   - 将新课 ID 注册进 `groups` 白名单（**不注册首页绝对不显示！**）；
   - 更新 `aliases`、`hotKeys`、`pick` 默认起点、品牌名、副标题与搜索占位词；保留目录底部的 `<BackupPanel/>`；
   - 如需改阶段标签，同步更新 `src/Focus.tsx` 中的 `bands`。
4. **`src/BasicVisual.tsx`**：
   - 为新课 ID 编写贴合学科特点的手机竖屏 SVG 交互组件（统一使用 `viewBox="0 0 320 <高度>"`，`Foundation.tsx` 已自动用 `<Enlarge>` 包裹支持全屏放大与状态保留，滑块默认防竖滑冲突）。
5. **`src/ExamWalkthrough.tsx`**：
   - 为新课 ID 添加完整原题卡、关键采分点标签与分步可视化图解（支持 `<Enlarge>` 全屏查看）。
6. **`src/recall/`**（可选）：
   - 理科添加 3～5 组换数复习题，如需配图必须通过元组**第 4 项**传入当轮精确参数的 `figures`（以及可选 `questionSource` / `solutionSource`）；
   - 文科无合理数值点时**保持留空**，由 `hasRecall(id)` 安全跳过。
7. **`src/mascotConfig.ts`**（可选）：
   - 集中调整 `personas`、`byLesson`、`byStage`、`stageHints` 及 4 套表情（`idle` / `think` / `happy` / `sad`）。
8. **`index.html`**：更新网页 `<title>`。
- **严禁删除 `research/reuse/`**（除非同步清理 `Live.tsx` / `Trial.tsx` 对它的静态导入）；单文件通过 portable 模式编译同一个 React 入口，保留 `src/navigation.ts` 的 hash 路由。

### 第 5 步：静态校验 + 内容与图形一致性核对
```bash
node scripts/validate-lessons.mjs
```
- 确认 `0 错误`。
- **单独做学科内容与图形一致性核对**：
  - 数理化：逐题手算/脚本验算（有 Python+SymPy 时运行 `scripts/verify-math.py`），核对互动图与换数第 4 项参数和答案 100% 一致；
  - 史政地：对照 `my-materials/` 逐项核对年份、史实、概念定义、时间轴/对比图文字与 4 项错因反馈，确认无编造、无强套数学模板。

### 第 6 步：构建离线 HTML + 浏览器真机级冒烟验收
```bash
node scripts/build-offline.mjs --out output/我的学习软件.html
node scripts/smoke-test.mjs output/我的学习软件.html --ids <新课ID> --search <关键词>
```
- 验收必须全部通过：`tsc --noEmit` 0 错误、HTML 构建成功、390×844 手机竖屏 & 1280/1366 桌面无横向溢出、控制台 0 报错、0 外网请求、四步导航/互动图/全屏缩放收起保留状态/原题展开/自测辅助与解析图/本地进度导出导入全部正常。

### 第 7 步：交付成品（及可选 APK 封装）
- 将 `output/` 中的离线单文件 HTML 交付给用户试学。
- 若第 1 步环境自检显示 Android APK 环境已就绪且用户需要 APK：按 `android-app/APK更新与打包说明.md` 修改新包名、应用名、图标后，先跑 `build-apk.ps1 -CheckBuildOnly` 验证编译，再由用户显式提供本地 keystore 与 `SHIJIE_KEYSTORE_PASS` 环境变量签名生成 APK 到 `output/`。
- 若未就绪：直接告知用户可用浏览器离线打开 HTML 或上传 GitHub Pages，绝不报错敷衍。

---

## 三、目录速查
- `skills/shijie-content-studio/`：完整多 AI 接力手册、跨学科指南、6 大创作方法论、提示词模板、JSON Schema 与校验脚本
- `examples/physics-newton2/`：物理《牛顿第二定律》完整复刻示例（含原始资料、源码示范与可直接打开的 `demo-physics-newton2.html`）
- `examples/history-shangyang/`：历史《商鞅变法》完整复刻示例（含原始资料、源码示范与可直接打开的 `demo-history-shangyang.html`）
- `templates/`：理科与文科资料收集模板
- `scripts/`：环境自检、数据校验、离线构建、浏览器冒烟测试脚本
- `my-materials/`：用户原始教学资料输入目录
- `output/`：最终离线 HTML / APK 输出目录

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
