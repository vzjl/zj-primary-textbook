# CLAUDE.md｜拾阶跨学科创作套件（v2027.5.0）· Claude Code 入口指令

请严格遵循本目录根目录的 [AGENTS.md](./AGENTS.md) 全部规范与 7 步执行流水线。

核心速记：
1. 先运行 `node scripts/check-env.mjs`（确认 **Node.js >= 26.13.0**），如实告知用户 HTML 与 Android APK 打包环境状态（绝不假装电脑具备 Android SDK）。
2. 检查 `my-materials/` 里的教学资料，缺失时用通俗中文请用户补充，绝不虚构教材、史料或真题。
3. 先改 `src/storage.ts` 的 `scope.subject` / `scope.course` 隔离新学科本地进度与 JSON 备份；先只改造 **1 个最小知识点** 走通路线 A（`src/foundations.ts` + `src/Trial.tsx` + `src/BasicVisual.tsx` + `src/ExamWalkthrough.tsx`，可选 `src/recallData.ts` 与 `src/mascotConfig.ts`），可参照 `examples/physics-newton2/` 与 `examples/history-shangyang/`。
4. 按学科设计专属互动图（文科用时间轴/因果链/对比卡，绝不把数学坐标系或椭圆套到文科上）；自测 `figures.stem / helper` 绝不泄密答案，高难题推荐用 `figures.onWrong`（点错弹出引导解析图），完整解析图放 `figures.solution`，换数题通过 `recallData.ts` 第 4 项传当轮参数。
5. 完成后必须执行 `node scripts/validate-lessons.mjs` + 内容与图形一致性核对 + `node scripts/build-offline.mjs --out output/<名称>.html` + `node scripts/smoke-test.mjs`。

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
