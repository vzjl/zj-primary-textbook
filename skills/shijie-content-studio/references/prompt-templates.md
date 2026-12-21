# 可直接复制的提示词模板（v2027.5.0 · 6 阶段全流程 + 跨学科改造速通）

> 无论你用网页版 DeepSeek / ChatGPT / Gemini / Claude，还是本地 Coding Agent（Antigravity / Claude Code / Codex / Cursor / Orca），替换 `<...>` 即可直接使用。

---

## 一、多 AI 接力 6 阶段提示词（适合从零打造新学段 / 新专题）

### 阶段 1：国内考情与教材资料检索（推荐 DeepSeek 等国内搜索强的 AI）

```text
请帮我整理【<省市/全国> <学段与学科，如：安徽中考物理 / 高中历史>】中【<专题名，如：牛顿第二定律 / 商鞅变法>】的一手教学与考情资料，要求：
1. 结合最新版国家课程标准与现行【<教材版本，如：人教版必修一 / 中外历史纲要上>】目录，列出核心概念、出处信息（教材名/章节/页码）与必会要点。
2. 梳理近 6 年（<起始年份>-<结束年份>）本地真题中该专题的高频考法、常见题号位置与分值占比，以及近 3 年最具代表性的小问拆解（不要给侵权扫描件链接）。
3. 列出基础薄弱学生最容易卡壳的 5 个核心误区。
请控制在精简结构化表格内（每个小知识点约 500~1500 字），方便下一步交给推理模型拆解。
```

---

### 阶段 2：考点梯度拆解 + 搜 GitHub 现成开源轮子（推荐 GPT / 强推理 AI）

```text
我将把上面整理好的考情资料做成一个纯离线、手机竖屏友好的分层互动学习网页（基于开源项目 拾阶数学（SheJieMath）v2027.5 工程）。
请帮我完成两件事，先不要写最终代码：

【任务 A：按分数/能力阶梯纵向拆透考点】
把【<专题名>】拆成 3~5 个清晰阶梯（理科可按分数段，文科可按 100 分制或能力阶梯），给出：
1. 每个阶梯对应的“这一档必会什么、先不要碰什么”；
2. 拆出的微课程清单（每节 3~5 分钟、只解决 1 个清晰动作，标出前置依赖）；
3. 2~4 条「按目标选课」短路线；
4. 明确标注每节课最适合本学科的交互方式（禁止给文科套用数学坐标系或强造数字填空）。

【任务 B：先搜 GitHub / GitCode 现成开源交互轮子，避免重复造轮子】
帮我检索 GitHub / GitCode 上适合【<专题名>】的开源交互可视化项目（优先可离线运行的 HTML/JS/Three.js/SVG，协议为 MIT / Apache 2.0 / BSD），按“项目名 / 仓库地址 / 开源协议 / 可复用模块”列表，并说明哪些自己写轻量 SVG 更顺手，哪些值得直接复用并保留署名。
```

---

### 阶段 3（路线 A · 推荐）：基于当前工程源码小步快跑做 1 节最小样例

```text
请先阅读本项目根目录的 AGENTS.md 以及 skills/shijie-content-studio/SKILL.md、references/cross-subject-guide.md。
我们先只基于下面这份【<学科与知识点>】精简资料做 1 节最小样例跑通，严禁大重构：

要求：
1. 先运行 node scripts/check-env.mjs（确认 Node.js >= 26.13.0）。
2. 修改 src/storage.ts 的 scope = { subject: '<学科英文>', course: '<课程英文>' }，确保本地进度与 JSON 备份与其他学科完全隔离。
3. 在 src/foundations/ 的对应阶段文件新增本节课程：
   - 可选填入 source / questionSource / solutionSource 来源标注；
   - 按需配置自测图 figures（stem / helper / onWrong / solution）：仅在有教学价值时配图，低中档题可用无剧透 stem，高难题推荐用点错弹出 onWrong 引导解析图，solution 仅在作答后挂载；严禁直接借用参数不一致的讲解图。
4. 在 src/BasicVisual.tsx 为本节设计贴合学科特点的手机竖屏 SVG 交互（viewBox 宽度 320，由 Foundation 的 <Enlarge> 自动提供全屏缩放）；文科使用时间轴/因果链/制度对比，严禁套用数学坐标系或椭圆。
5. 若为理科且适合换数巩固，在 src/recallData.ts 写 5 组换数题并通过第 4 项把当轮精确参数传给当轮 figures（并用 Python + SymPy 验算）；若为文科无需数字填空，保持 recallData.ts 留空由 hasRecall 安全跳过。
6. 在 src/catalogData.ts 的 groups / aliases / hotKeys 登记新 ID，按需调整 Trial.tsx 的默认起点，保留底部 <BackupPanel/>。
7. 完成后依次执行 validate-lessons.mjs、tsc --noEmit、build-offline.mjs（或 node offline.mjs --first）与 smoke-test.mjs（390px/1280px 断网实测），并核对教学正文、公式/史实与交互图形 100% 一致后向我汇报。

<<< 在这里粘贴 500~1500 字原始教学资料 >>>
```

---

### 阶段 3（路线 B · JSON 草案）：小步快跑生成 `pack.json`

```text
请遵循 skills/shijie-content-studio/SKILL.md 与 course-pack.schema.json，先为【<专题名>】创建前 <1~3> 节的 pack.json：
1. 在 meta.subjectType 标明 "stem"（理科）或 "humanities"（文科）。
2. 每节课包含助教导语、底层逻辑、契合学科的声明式交互（理科 functionPlot/numberLine/ratioBar；文科 timeline/stageCards）、脱纸真题精讲与 2~4 选 1 自测题。
3. 理科配 3~5 组换数变式与 mathCheck.checks；文科跳过 SymPy，并容忍单 "$"（如 $500亿）纯文本显示。
4. 完成后运行：
   - node skills/shijie-content-studio/scripts/validate-pack.mjs <pack.json>
   - python skills/shijie-content-studio/scripts/verify-math.py <pack.json>（文科自动跳过）
```

---

### 阶段 4：融入近 3 年真题小问并分批扩充

```text
上一批效果我已验收，体感调整如下：<写出你的反馈，如“第 2 节坡度略陡，加一个过渡步骤”> 。

接下来请把近 3 年本地真题中对应的【<第几问/材料母题>】融入对应阶梯：
1. 适配“宿舍晚上看手机、手边无纸质试卷”的场景：写清完整题干、可选来源标注（questionSource/solutionSource）、配图与 2~5 步渐进拆解，禁止只写“自行翻看原卷”。
2. 补齐本批 <3~5> 节课程（严禁虚构真题题号或史实），检查每道自测题图形不泄密、不与讲解图参数错配。
3. 重新跑静态校验、学科事实/SymPy 核对与 390×844 / 1366×844 断网实测，给我一份修改对照表。
```

---

### 阶段 5：收尾配置伴学助教（`src/mascotConfig.ts`）

```text
现在课程内容与真题已经基本定型，请在 src/mascotConfig.ts 统一配置本学科的伴学助教：
1. 按难度性格分工配置 byStage 与具体课时的 byLesson（byLesson 优先于 byStage）。
2. 调整 personas 名称、hintLead 与 stageHints，贴合当前学科语境，去掉中二后缀。
3. 保留每位助教的 4 张正面表情（idle / think / happy / sad），确保手机端清晰且不遮挡题干。
```

---

### 阶段 6：离线打包、独立 APK 与合规审计

```text
请做发布前最终检查：
1. 确认 src/storage.ts 的 scope.subject 与 scope.course 为本学科专属标识，实测目录底部 JSON 进度导出、清空、导入恢复正常，且拒绝其他学科的备份文件。
2. 确认 THIRD_PARTY_NOTICES.md 已完整署名所有复用的第三方开源模型，不含扫描件、隐私数据、本机绝对路径或 .keystore 私钥。
3. 运行离线构建与浏览器冒烟验收（390×844 与 1366×844 均 0 报错、0 外网请求、0 横向溢出）。
4. 如需封装安卓 APK，按 android-app/APK更新与打包说明.md 更换新学科独立包名与桌面图标；先用 build-apk.ps1 -CheckBuildOnly 验证编译，正式签名时通过 SHIJIE_KEYSTORE_PASS 环境变量使用我自己的本地 keystore。
```

---

## 二、快速照抄参考案例

- 理科（物理 · 牛顿第二定律）：见 [`examples/physics-newton2/`](../examples/physics-newton2/)（含原始资料、源码修改示例、换数参数联动图与可直接打开的离线 HTML 成品）。
- 文科（历史 · 商鞅变法）：见 [`examples/history-shangyang/`](../examples/history-shangyang/)（含原始资料、文科时间轴/制度对比源码示例与可直接打开的离线 HTML 成品）。
- 更多零基础速通提示词（模板 A / 模板 B）详见 [cross-subject-guide.md](./cross-subject-guide.md)。
