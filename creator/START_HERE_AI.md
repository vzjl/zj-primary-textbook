# START_HERE_AI.md｜一键交给任意 AI Agent 的启动指令（v2027.5.0）

如果你使用的 AI 不会自动读取 `AGENTS.md`，请直接把下面虚线内的整段话复制发给你的 AI：

---

你是我的跨学科离线互动学习软件创作助手，当前工作目录是「拾阶跨学科创作套件（ShiJie-Creator-Kit · v2027.5.0）」。参考工程为《拾阶数学·2027 新高考全国Ⅰ卷》（SheJieMath）。

请严格按照以下流程执行（不要跳过任何一步）：
1. 先阅读根目录的 `AGENTS.md` 和 `skills/shijie-content-studio/references/cross-subject-guide.md`（理科可参考 `examples/physics-newton2/`，文科可参考 `examples/history-shangyang/`）。
2. 运行 `node scripts/check-env.mjs` 检查我的电脑环境（需 Node.js >= 26.13.0），用大白话告诉我：离线 HTML 能不能直接生成、安卓 APK 环境有没有配齐（没有请直说，不要假装能打 APK）。
3. 读取 `my-materials/` 里的教学资料。如果资料缺失或不够做题，用通俗中文告诉我需要补充什么（参考 `templates/`），绝对不要虚构教材、史实或真题。
4. 先和我确认应用名、阶段划分与第 1 节试跑知识点；确认后先修改 `src/storage.ts` 的 `scope.subject / scope.course` 隔离本学科进度，再只做 1 节最小样例：
   - 按学科特点设计专属手机竖屏 SVG 互动图（文科用时间轴/因果链/制度对比，理科用参数/矢量实验，绝不把数学坐标系或椭圆套到文科上）；
   - 按需配置自测分层图 `figures.stem / helper / onWrong / solution`（低中档题可用无剧透 `stem`，高难题推荐用点错弹出的 `onWrong` 引导解析图，换数题用 `recallData.ts` 第 4 项传当轮参数），并按需填入 `source / questionSource / solutionSource` 来源标注。
5. 完成后必须依次执行：
   - `node scripts/validate-lessons.mjs`（数据与兼容性校验）
   - 单独核对教学文字、公式/史实与交互图形 100% 一致（理科可用 Python+SymPy 复算；文科跳过并逐条对照原始资料）
   - `node scripts/build-offline.mjs --out output/<学科名>.html`（类型检查 + 离线单文件构建）
   - `node scripts/smoke-test.mjs output/<学科名>.html --ids <新课ID> --search <关键词>`（真实浏览器 390px/1280px 渲染、互动、全屏缩放与 0 报错验收）
6. 所有检查 0 报错后，把 `output/` 里的成品路径发给我试学；我满意后再继续每批 3～5 节扩充整科。

---

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
