# 主仓已内置的工程修复与通用教学能力清单（v2027.5.0）

本仓库 `main` 分支已完整内置以下 **跨学科兼容基础（5+1）**、**工程化修复** 与 **5 项通用教学能力**，在 100% 兼容原版高中数学 70 节基础课、27 节进阶课与全部 3D/SVG 互动的同时，支持零补丁直接改造成物理、化学、历史、政治、地理等任意学科。

---

## 一、已合入的跨学科最小解耦兼容（5+1）

1. **`offline.mjs`（修复开源克隆白屏 Bug）**：`.replace('</body>', ...)` 位于注入 `<script>` 之前，避免内嵌第三方模型 HTML 中的 `</body>` 被误替换触发 `SyntaxError`；自动写入 `<meta name="version" content="...">` 。Pages 改由 `npm run build:pages` 在 `web/` 生成。
2. **`src/ui.tsx`（单 `$` 文本容错）**：`Text` 组件具备空值保护；出现奇数个 `$`（如文科材料中的 `$500亿`）时自动按纯文本显示，不强行交给 KaTeX 渲染。
3. **`src/Foundation.tsx`（动态 2～4 选项 + 可选复习）**：选项按 `f.options.length` 动态洗牌；仅在 `hasRecall(id)` 为真时挂载 `<Recall>`；`f.next` 为空时隐藏下一节跳转。
4. **`src/Recall.tsx` & `src/recallData.ts`（文科无数值复习防崩溃）**：导出 `hasRecall(id)`，缺失复习条目时安全返回友好提示；`<Recall>` 以 `id + round` 隔离每轮状态。
5. **`src/BasicVisual.tsx`（清除无关数学椭圆兜底）**：末尾默认椭圆图仅对 `['axes','focus26','point24','corner25']` 生效，其余未定制图形的新增学科 ID 安全返回 `null`。
6. **`src/Trial.tsx`（阶段缓存防越界）**：读取 `trial-stage` 时限制在 `0 .. groups.length - 1` 范围内，防止 3～4 阶段学科因旧缓存越界白屏。

---

## 二、阶段一工程规范修复

- **Node 最低版本统一**：`package.json`、`package-lock.json`、`README.md`、`check-env.mjs` 与中文教程统一明确要求 **Node.js >= 26.13.0**。
- **统一打包与 POSIX ZIP 审计（`scripts/package.py` / `npm run bundle`）**：按公开目录、文件与扩展名允许列表构建 4 个发布 ZIP，强制 UTF-8 文件名、POSIX 正斜杠 `/`、稳定元数据，自动拦截绝对路径、密钥与非公开目录。
- **公开回归套件（`scripts/test-public.mjs` / `npm run test:public`）**：无需任何私有资料表或试卷文件即可在本地运行全套 Python+SymPy 公开验算（`tests/public_scores.py` 等）、Skills 静态校验、4 种离线构建与 Playwright/浏览器回归（HTTP 仅监听回环地址）。
- **可移植安卓打包脚本（`android-app/build-apk.ps1`）**：移除固定盘符与默认口令，自动探测 `-SdkRoot` / `android-sdk/` / `ANDROID_HOME` / `ANDROID_SDK_ROOT` / `LocalAppData`（API 34+）；签名强制使用已有密钥与 `SHIJIE_KEYSTORE_PASS` 环境变量，支持 `-CheckBuildOnly` 无签名编译验证。

---

## 三、阶段二新增 5 项通用教学能力

1. **自测题分层独立图形（`src/Visual.tsx` `QuestionFigures` + `QuestionArt` + `src/QuizFigures.tsx`）**：支持 `figures.stem / helper / onWrong / solution` 四槽位（含 `v2027.4.0` 新增高难题点错弹出 `onWrong` 错因引导解析图与 80 分分层示范：24 节基础课 + 2 节进阶课 + 120 道换数联动）与 `image / component / model / fraction / groups / quiz` 六类规范；默认不回退到讲解图或真题图；`src/recallData.ts` 可选第 4 项支持将当轮参数传给当轮图形。
2. **移动端图形全屏放大与状态保留（`src/Visual.tsx` `<Enlarge>`）**：页内全屏保留原组件实例、状态与滑块进度；非全屏下兼容页面纵滚与滑块横拖，全屏内可自由交互，支持 `Esc` 与 Android 返回键优先收起。
3. **本地进度 JSON 备份与学科隔离（`src/storage.ts` + `src/backup.ts` + `src/BackupPanel.tsx`）**：仅改 `scope.subject` / `scope.course` 即可隔离 `localStorage` 与 IndexedDB（保留 `math / anhui-2027` 向下兼容）；支持 `shijie-progress` v1（≤ 4 MiB）零联网导入导出与严格作用域校验。
4. **可选来源标注（`References` + `<Citation>`）**：支持 `source`、`questionSource`、`solutionSource`（`title / chapter / page / question`）。
5. **助教角色配置化（`src/mascotConfig.ts`）**：集中维护 `personas`、`byLesson`、`byStage`、`stageHints` 及 `idle / think / happy / sad` 四表情映射。

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
