---
name: shijie-content-studio
description: >-
  Use this skill when creating or adapting a tiered, offline, mobile-first
  interactive textbook for any stage or subject (middle school / Zhongkao,
  primary school, high school physics/chemistry/history/politics/geography) in
  the style of SheJieMath (拾阶数学), using either the multi-AI cross-subject
  React adaptation workflow or the data-driven JSON course-pack specification.
---

# 拾阶内容工坊（ShiJie Content Studio · v2027.5.0）

将《拾阶数学·2027 新高考全国Ⅰ卷（SheJieMath）》的真实制作方法论、工程规范与跨学科实测经验，沉淀为一套**可直接喂给任意 AI（DeepSeek / GPT / Gemini / Claude / Codex / Antigravity）的开源 Skills 与工作流模板**。

支持两条清晰路线：
- **路线 A｜基于本仓库源码直接做跨学科二次开发（立即可跑，推荐）**：直接复用本仓库 React + TypeScript 单文件工程改造成物理、化学、历史、政治、地理等离线网页与 APK，保留自由定制交互图形与教学形式的全部灵活性，详见 [cross-subject-guide.md](./references/cross-subject-guide.md)。
- **路线 B｜数据（JSON）与界面分离的通用课程包规范（v1.0 草案）**：不写死在前端代码里，按 [course-pack.schema.json](./references/schema/course-pack.schema.json) 产出课程 JSON，供外部或自建通用渲染引擎导入。

---

## 一、工程前置与工具链规范（v2027.4.0 实装）

| 能力 / 命令 | 实际要求与说明 |
| :--- | :--- |
| **Node.js 运行环境** | **Node.js >= 26.13.0**（锁文件中 `@cortex-js/compute-engine` 要求） |
| **Python 3 + SymPy** | 数理化验算与 `npm run bundle` 统一打包需要 Python 3；数学/理科符号验算另需 `sympy`；纯文科制作可跳过 SymPy |
| **环境一键自检** | `node skills/shijie-content-studio/scripts/check-env.mjs`（检测 Node、依赖、Playwright、Python+SymPy、JDK 17+ 与 Android SDK API 34+） |
| **源码静态校验** | `node skills/shijie-content-studio/scripts/validate-lessons.mjs`（检查 `offline.mjs` 替换顺序、目录白名单、2～4 选项与单 `$` 提醒） |
| **公开全量回归** | `npm run test:public`（运行 `npm run build` + `scripts/test-public.mjs`：4 项 Python/SymPy 验算、Skills 校验、4 种离线构建模式、Playwright 与 17 项浏览器脚本，需空闲回环端口 `4173` 与 Edge） |
| **统一发布打包** | `npm run bundle`（执行 `npm run build:pages && node offline.mjs --first && node scripts/run-package.mjs`，按公开白名单生成 4 个发布 ZIP，100% UTF-8 与 POSIX 正斜杠 `/`、零敏感信息审计。Pages 成品位于 `web/`） |
| **可移植 APK 打包** | `android-app/build-apk.ps1` 支持 `-SdkRoot`、项目 `android-sdk/`、`ANDROID_HOME`、`ANDROID_SDK_ROOT`、`LocalAppData` 自动探测（API 34+）；正式签名仅显式使用已有 `-Keystore`、`-KeyAlias` 与 `SHIJIE_KEYSTORE_PASS` 环境变量，不自动换签、不暴露口令；`-CheckBuildOnly` 可只做无签名编译验证 |

---

## 二、v2027.4.0 实装的 5 项通用教学能力（严格以源码为准）

1. **自测题独立图形与 80 分分层配图（`src/Visual.tsx` 的 `QuestionFigures` + `src/QuizFigures.tsx`）**：
   - `figures.stem`：题干后默认展示（适合 80 分以下基础/中档题把抽象题设具象化，严禁提前泄密答案）；
   - `figures.helper`：默认折叠，学生主动点击「展开辅助图 / 收起辅助图」后显示；
   - `figures.onWrong`（`v2027.4.0` 新增）：默认隐藏、保留独立审题空间，**仅当学生选错选项或填错答案后立即弹出错因引导解析图**（适合 80 分及以上较难题，帮助看清关键转折关系后继续重选正解）；
   - `figures.solution`：仅在学生**首次有效作答后**才挂载显示；未配置时**绝不回退**到原理图或真题图。
   - `FigureSpec` 支持本地内嵌图片 `kind: 'image'`（`data:image/png|webp|jpeg|gif|svg+xml`）、React 组件 `kind: 'component'`（`render` 可返回 SVG 或动态互动）、本地沙盒模型 `kind: 'model'`（`src/Live.tsx`：`area` / `angle` / `wave` / `slope` / `ellipse`）、参数化矢量自测图 `kind: 'quiz'`（`src/QuizFigures.tsx`，纯字面量配置，兼容静态解析脚本），以及内置图 `fraction` / `groups`。
   - **主仓 80 分分层示范（`v2027.4.0`）**：`src/foundations.ts` 已精选 **24 节经典基础课**（15 节 80 分以下默认无剧透 `stem` + 9 节 80 分以上点错弹 `onWrong`）、`src/units.ts` 精选 **2 节 80 分以上进阶 Focus 课**（点错弹 `onWrong`），并同步联动 `src/recallData.ts` **120 道换数复习变式题**（共 130 道含图换数变式），所有图形支持 `<Enlarge>` 全屏缩放。
   - **换数变式联动（`src/recallData.ts`）**：旧元组前三项 `[ask, answer, why]` 保持不变，可选**第 4 项**传入 `{ source?, questionSource?, solutionSource?, figures? }`，将当轮参数直接传给当轮图形；未配置时不继承普通自测图。`src/Recall.tsx` 以 `id + round` 隔离每轮输入与解析状态。
2. **移动端图形全屏放大与状态保留（`src/Visual.tsx` 的 `<Enlarge>`）**：
   - 页内全屏保持原组件实例不卸载，放大/退出后滑块数值、视角与学生作答状态完整保留；
   - 非全屏时保留页面纵滚、滑块横拖（`touch-action: pan-y`）与立体图横转，全屏内可自由旋转（`touch-action: none`）；桌面支持 `Esc` 退出，Android 返回键优先收起全屏。
3. **本地学习进度 JSON 导入导出与学科隔离（`src/storage.ts` + `src/backup.ts` + `src/BackupPanel.tsx`）**：
   - 跨学科改造只需修改 `src/storage.ts` 中的 **`scope.subject`** 与 **`scope.course`**；原版 `math / anhui-2027` 保留旧 `localStorage` 键名与 `shijie-math` 库完全向下兼容，其他课程自动使用 `shijie/<subject>/<course>/` 隔离前缀及独立 IndexedDB 数据库；
   - 目录底部「备份与恢复学习进度」支持纯本地 JSON（格式 `shijie-progress`、`version: 1`，上限 4 MiB）导出、结构与作用域校验、确认替换与错误反馈；自动拒绝跨学科/损坏/含危险字段备份，零联网，Android 走系统文档选择器无新增权限。
4. **可选知识来源标注（`References` + `<Citation>`）**：
   - 课程与换数项均支持可选 `source`（知识点来源）、`questionSource`（题目来源）、`solutionSource`（解析来源），字段均为 `{ title?, chapter?, page?, question? }`，缺省不渲染。
5. **助教角色配置化（`src/mascotConfig.ts`）**：
   - 集中维护 `personas`、`byLesson`、`byStage`、`stageHints` 及 4 套表情（`idle` / `think` / `happy` / `sad`）；具体课时分配 `byLesson[id]` 优先于阶段默认 `byStage[stage]`，跨学科换角色或引导语无需改业务组件。

---

## 三、跨学科创作方法论（6 项核心准则，保留路线 A 自由度）

路线 A **不强行限定固定图形类型或单一教学形式**；无论采用静态内嵌图、自定义 SVG、交互组件还是开源仿真，均应守住以下 6 条创作底线：

1. **何时给自测题配图（及防泄密与防参数错配）**：
   - 仅当图形能显著降低读题门槛（如受力图、几何条件、表格人群范围、史料关键词拆解）或帮助作答后理解错因时才配图，不为凑数堆砌装饰图；
   - `stem` 与 `helper` **绝不可泄露答案或挂载带答案结论的组件**；高难度题推荐用 `onWrong` 在学生点错后弹出引导解析图助其自行重选正解，完整答案图一律放进 `solution`；
   - **绝不直接复用参数不一致的讲解图或真题图**给自测/换数题——换数题若需配图，必须通过 `recallData.ts` 第 4 项传入当轮精确参数。
2. **如何选择符合学科特点的交互方式**：
   - 先问“这门课最难卡壳的认知动作是什么”，再定交互：数理化侧重变量联动（滑块、矢量箭头、平衡/曲线变化），史政地侧重时空脉络、因果链、多主体视角或制度/区域对比，语文/英语侧重文本结构与语境辨析。
3. **先搜开源轮子，不重复造轮子**：
   - 遇到 3D 几何、物理仿真、化学分子、地理地图等复杂可视化，优先检索 GitHub / GitCode 上 MIT / Apache 2.0 / BSD 开源项目，审清协议后本地内联复用，并在 `THIRD_PARTY_NOTICES.md` 与页面许可区保留完整署名（参考 `gaoshu`、`math-viz-demos`）。
4. **移动端竖屏图形适配**：
   - SVG 统一用 `viewBox="0 0 320 <高度>"` 响应式缩放，文字字号在 390px/320px 下清晰不重叠；
   - 互动图接入 `<Enlarge>`，滑块保留 `touch-action: pan-y` 避免劫持页面上下滑动；行内公式尽量简短，杜绝 320px/390px 横向溢出。
5. **内容与交互图形的一致性校验**：
   - 每次修改题干、数值、选项或史实后，必须逐项核对交互图读数、自测 `figures` 标注、换数第 4 项参数与解析结论完全一致；数理化跑 Python + SymPy 验算，文科逐条核对原始教材/史料，严禁“文字改了、图没改”或“AI 编造史实/题号”。
6. **防止 AI 强行套用不适合当前学科的数学模板**：
   - 动手前明确告知 AI 学科类型与禁止项：文科禁止套用坐标轴、函数图像、数学椭圆或硬造数字填空；若无合理数值记忆点，保持 `recallData.ts` 留空由 `hasRecall(id)` 安全跳过；单个 `$`（如 `$500亿`）由 `src/ui.tsx` 自动按纯文本保护。

---

## 四、参考手册与完整示例导航

| 文档 / 脚本 / 示例 | 用途 | 适用阶段 |
| :--- | :--- | :--- |
| [references/multi-ai-workflow.md](./references/multi-ai-workflow.md) | 完整 6 阶段多 AI 接力实战路线（含 v2027.4 工具链、80 分分层配图与创作方法论） | 立项与全流程规划 |
| [references/prompt-templates.md](./references/prompt-templates.md) | 可直接复制给各 AI 的 6 阶段与路线 A 速通提示词模板 | 实际动手产出 |
| [references/cross-subject-guide.md](./references/cross-subject-guide.md) | **跨学科二次开发指南（架构解析、内置兼容性、6 大创作方法论、物化史政地 5 科方案与模板 A/B）** | 改造成物理/化学/历史/政治/地理 |
| [references/compatibility-patches.md](./references/compatibility-patches.md) | 主仓已内置的工程修复与 5 项通用教学能力清单 | 核对工程能力边界 |
| [references/schema/course-pack.schema.json](./references/schema/course-pack.schema.json) | 路线 B 课程包 JSON Schema（v1.0 草案） | 数据与界面分离参考 |
| [references/visual-widgets.md](./references/visual-widgets.md) | 路线 B 声明式交互组件配置手册（文理 6 类参考） | 编写 `pack.json` 交互图 |
| [scripts/check-env.mjs](./scripts/check-env.mjs) | 一键环境自检（Node >=26.13.0 / 依赖 / Playwright / Python+SymPy / Android SDK） | 动手前核验 |
| [scripts/validate-lessons.mjs](./scripts/validate-lessons.mjs) | 路线 A 源码静态结构与兼容性校验 | 质检源码工程 |
| [scripts/smoke-test.mjs](./scripts/smoke-test.mjs) | 离线 HTML 浏览器冒烟验收（390px/1280px、0 报错、0 外网请求） | 构建后验货 |
| [scripts/validate-pack.mjs](./scripts/validate-pack.mjs) · [scripts/verify-math.py](./scripts/verify-math.py) | 路线 B JSON 校验器与 Python SymPy 符号验算器 | 质检 `pack.json` / 理科算式 |
| [examples/physics-newton2/](./examples/physics-newton2/) | **物理《牛顿第二定律》完整复刻示例**（原始资料 + 源码修改示例 + 可直接打开的离线 HTML 成品） | 理科复刻标杆 |
| [examples/history-shangyang/](./examples/history-shangyang/) | **历史《商鞅变法》完整复刻示例**（原始资料 + 源码修改示例 + 可直接打开的离线 HTML 成品） | 文科复刻标杆 |

---

## 五、标准执行清单

### 路线 A：基于本仓库 React 源码改造跨学科（推荐）

1. 运行 `node skills/shijie-content-studio/scripts/check-env.mjs`，确认 Node.js >= 26.13.0 与依赖就绪（仓库已内置全部兼容性修复与 5 项通用教学能力）。
2. 修改 `src/storage.ts` 的 `scope.subject` / `scope.course` 隔离新学科进度；按需在 `src/mascotConfig.ts` 定制助教。
3. 参照 [examples/physics-newton2/](./examples/physics-newton2/) 或 [examples/history-shangyang/](./examples/history-shangyang/)，先只喂入 **1 个小知识点（500～1500 字）**，跑通 `foundations.ts`（含可选 `source` 与 `figures`）+ `Trial.tsx` + `BasicVisual.tsx` + `ExamWalkthrough.tsx`（理科再配 `recallData.ts`）。
4. 运行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`、`npx tsc --noEmit`、`node offline.mjs --first`（或套件内 `node scripts/build-offline.mjs`）及 `smoke-test.mjs`，在 390×844 与 1366×844 断网验收 0 报错后，再每批 3～5 节扩充整科。

### 路线 B：产出数据驱动的 `pack.json` 课程包（草案）

1. 按 [course-pack.schema.json](./references/schema/course-pack.schema.json) 与 [visual-widgets.md](./references/visual-widgets.md) 每次编写 2～4 节课程。
2. 运行 `node skills/shijie-content-studio/scripts/validate-pack.mjs <pack.json>` 与（理科）`python skills/shijie-content-studio/scripts/verify-math.py <pack.json>`。

---

## 六、合规与开源底线

- 严禁将商业教材扫描件、盗版教辅 PDF、个人学生隐私、本机绝对路径、`.local/` 或 `.keystore` 签名私钥放入公开仓库或发布 ZIP。
- 复用第三方开源项目时，必须在 `THIRD_PARTY_NOTICES.md` 与页面开源许可区完整保留仓库地址与原始协议。

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
