# 拾阶教材「多 AI 接力」完整实战工作流（v2027.5.0 跨学科实战版）

> 这是《拾阶数学（SheJieMath）》的真实复盘，并结合 **物理《牛顿第二定律》** 与 **历史《商鞅变法》** 两个完整跨学科复刻示例及 v2027.4.0 工程规范更新。
> 核心秘诀不是指望某一个 AI 一句话生成整本教材，而是**让擅长不同环节的 AI 各司其职，且每一轮小步快跑、及时真机验货再迭代**。

---

## 工作流全景图

```text
[阶段 1] 本土资料检索          (DeepSeek 等国内联网搜索强的 AI)
   │  搜集近 6 年目标考区真题卷、课标、教材目录与核心母题（每次只喂 500~1500 字精简切片）
   ▼
[阶段 2] 考点拆解 + 搜轮子     (GPT / 强推理 AI)
   │  ① 按分数/能力阶梯纵向拆小（理科可 5 段，文科可按 100 分制拆 3~5 段）
   │  ② 先搜 GitHub/GitCode 现成 MIT/Apache 2.0 开源交互项目，避免重复造轮子
   ▼
[阶段 3] 小步快跑做交互原型     (Codex / Gemini / Antigravity / Claude 编码 Agent)
   │  路线 A（推荐）：先跑 check-env.mjs（Node >=26.13.0）→ 改 src/storage.ts 的 scope 隔离进度
   │    → 先做 1 节最小样例（按学科选专属交互，严禁给文科硬套数学模板）
   │  路线 B（草案）：按 course-pack.schema.json 编写 1~3 节 pack.json
   ▼
[阶段 4] 融入真题、自测图与质检 (编码 Agent + 自动化脚本 + 学科事实核对)
   │  脱纸可视化真题精讲 + 2~4 选 1 自测 + 按需配 figures.stem/helper/onWrong/solution（分层防泄密）
   │  理科：5 组换数（第 4 项传当轮参数给图）+ Python/SymPy 验算
   │  文科：跳过 SymPy 与强造数字题，重点核对史实/主体与内容-图形一致性
   ▼
[阶段 5] 助教配置与视觉收尾     (图像生成 AI + src/mascotConfig.ts)
   │  内容跑稳后，在 mascotConfig.ts 集中配置 personas/byLesson/byStage/stageHints 与 4 套表情
   ▼
[阶段 6] 离线打包、验收与合规发布 (offline.mjs / npm run bundle / build-apk.ps1)
      单文件离线 HTML + 390×844 & 1366×844 浏览器实测 + POSIX 正斜杠 ZIP 审计 + 可选独立包名 APK
```

---

## 各阶段核心要点与实测避坑指南

### 阶段 1：用擅长国内联网搜索的 AI 搜集“弹药”（DeepSeek 等）

- **做什么**：锁定目标学段与考区（如“2027 新高考全国Ⅰ卷”“全国中考物理”“高中历史纲要上”），整理**近 6 年高频考点、课标边界、教材目录与常见误区**，同时记录可选的出处元数据（书名、章节、页码、题号），便于后续填入 `source` / `questionSource` / `solutionSource`。
- **切忌整本硬喂**：每次只提取 **1 个小知识点对应的 500～1500 字精简资料**（可参考 `examples/physics-newton2/source-material.md` 与 `examples/history-shangyang/source-material.md`）。
- **合规红线**：不把出版社教材原件扫描件或盗版教辅放入公开仓库。

### 阶段 2：用强推理 AI 拆透考点，并先搜现成开源轮子（GPT 等）

1. **按“分数/能力阶梯”纵向拆考点**
   - 理科（数/理/化）：按分数段拆解，搭配「按目标选课」短路线，先拿稳保底分。
   - 文科（史/政/地）：按 100 分制拆 3～5 段，或按能力阶梯拆成 `基础梳理 → 史料/审题拆解 → 核心原理 → 材料大题 → 综合迁移`。
2. **先搜 GitHub / GitCode 开源交互项目，避免重复造轮子**
   - 遇到 3D 立体几何、力学/电路仿真、分子结构、地理气候动画时，先搜 **MIT / Apache 2.0 / BSD** 开源项目；
   - 审清开源协议并确认能断网本地运行（无外部 CDN），复用后在 `THIRD_PARTY_NOTICES.md` 与页面许可区完整保留出处与协议（参考 `gaoshu` 与 `math-viz-demos`）。

### 阶段 3：小步快跑做交互原型（路线 A 保留最大自由度）

- **开工前先自检**：运行 `node skills/shijie-content-studio/scripts/check-env.mjs`（确认 **Node.js >= 26.13.0** 与 `node_modules` 就绪）。
- **第一步先设作用域隔离**：修改 `src/storage.ts` 中的 `scope = { subject: '<学科>', course: '<课程>' }`，全站 `localStorage` 前缀、IndexedDB 数据库名与 `<BackupPanel/>` JSON 备份自动与数学及其他学科隔离。
- **按学科选交互，严防 AI 硬套数学模板**：
  - 路线 A **不限定固定图形库或固定模板**——你可以用内嵌静态图、手写响应式 SVG、React 动态组件或本地开源模型；
  - 理科可做滑块参数联动（如物理 `examples/physics-newton2/` 的受力矢量与撤力瞬间模拟）；
  - 文科应选用时间轴、因果链、制度对比、主体视角切换（如历史 `examples/history-shangyang/` 的四栏切换图），**明确禁止 AI 给文科塞坐标系、数学椭圆或强造数值填空**。
- **移动端竖屏从第一天就对齐**：SVG 用 `viewBox="0 0 320 <h>"`，接入 `<Enlarge>` 实现页内全屏放大与状态保留；滑块遵循 `touch-action: pan-y` 避免与页面纵滚打架。

### 阶段 4：融合真题、按需加自测图与双重质检

- **脱纸精讲（宿舍手机友好）**：完整呈现原题/史料、采分点标签与分步图解，不要求学生翻纸质试卷。
- **自测题图形（`figures.stem / helper / onWrong / solution`）的分层使用原则**：
  - 宁缺毋滥，不是每道题都必须配图；只有当图能显著降低读题门槛或纠偏关键误区时才配置（参考主仓 `v2027.4.0` 80 分分层示范：24 节基础课 + 2 节进阶课 + 120 道换数联动）；
  - 低中档基础题可用 `stem` 默认呈现无剧透题设情景；`stem` 与 `helper` 严禁泄密答案；高难度题推荐使用 `onWrong`（默认隐藏、点错后立即弹出错因引导解析图并允许重选正解）；完整解析图放 `solution`（首次有效作答后才挂载）；
  - **绝不直接把参数不一致的讲解图借给自测题或换数题**；换数题通过 `src/recallData.ts` 第 4 项将当轮精确数值传给当轮 `figures`！
- **双重校验（程序 + 内容与图形一致性）**：
  - 静态与公开回归：`validate-lessons.mjs`、`tsc --noEmit`、`smoke-test.mjs`（主仓修改后另跑 `npm run test:public`）；
  - 内容与图形一致性：逐项核对题干数据、互动图读数、选项反馈、换数答案与 `figures` 是否完全一致；理科用 Python + SymPy 复算，文科逐条对照原始资料核对史实与专有名词。

### 阶段 5：内容稳定后，通过 `src/mascotConfig.ts` 配置助教

- 不在前期沉迷画立绘；内容跑稳后，在 `src/mascotConfig.ts` 集中修改 `personas`、`byLesson`、`byStage`、`stageHints` 与 4 套正面表情（`idle` / `think` / `happy` / `sad`），具体课时分配 `byLesson[id]` 自动优先于 `byStage[stage]`。

### 阶段 6：离线打包、统一审计与可选 APK 封装

- **离线单文件 HTML**：运行 `node offline.mjs --first`（或 Creator Kit 内的 `node scripts/build-offline.mjs --out output/<名称>.html`），在 390×844 与 1366×844 下断网实测 0 报错、0 外网请求、进度导入导出恢复成功。
- **主仓统一发布包**：运行 `npm run bundle`（需 Python 3），通过 `scripts/package.py` 生成 4 个 100% POSIX 正斜杠 `/`、零敏感信息泄露的发布 ZIP。Pages 成品位于 `web/`。
- **可选独立安卓 APK**：跨学科务必更换 `AndroidManifest.xml` 与 `MainActivity.java` 的独立包名；使用可移植脚本 `android-app/build-apk.ps1`（支持 `-SdkRoot` 自动探测、`-CheckBuildOnly` 无签名验编译，正式签名显式提供 `-Keystore` 与 `SHIJIE_KEYSTORE_PASS` 环境变量），绝不将 `.keystore` 上传公开仓库。

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
