# 文科完整复刻示例：`shangyang`（高中历史 · 商鞅变法）

本目录提供一套基于《拾阶》**v2027.3.0** 工程完整跑通的**文科跨学科复刻参考案例**，核心示范：**历史、政治、地理等文科如何选用贴合本学科的交互方式（时间轴、因果链、制度对比、史料断句提示），绝不强行套用数学坐标系、滑块或数值换数模板**。

---

## 目录文件清单

| 文件 | 用途 |
| :--- | :--- |
| [source-material.md](./source-material.md) | 精炼原始输入资料（中外历史纲要上第 2 课史实、史料题、4 选 1 辨析自测与来源元数据） |
| [lesson-sample.json](./lesson-sample.json) | 与 `source-material.md` 对应的文科结构化数据参考样本 |
| [source-edits.md](./source-edits.md) | 基于 v2027.3.0 工程的完整文科源码修改示例（含如何安全跳过数学模块） |
| [demo-history-shangyang.html](./demo-history-shangyang.html) | **可直接断网双击打开的离线单文件 HTML 成品**（已基于当前新版工程构建并通过 390×844 / 1366×844 浏览器实测） |

---

## 本示例示范了哪些文科复刻关键点？

1. **契合文科特点的专属交互，坚决不套数学模板**：
   - `BasicVisual.tsx` 中用可点击切换的**历史时间轴 + 三线措施因果卡 + 分封制 vs 县制制度对比图**替代数学坐标轴与滑块；
   - `ExamWalkthrough.tsx` 中用「史料原文 → 社会结构译解 → 政治体制作用」三层递进高亮图辅助脱纸精读《史记·商君列传》；
   - `ReadPrompt.tsx` 改为“史料生僻词与历史概念怎么读？”（属籍、世卿世禄制、官僚政治）。
2. **自测题按需配图与防提前泄密（`figures.helper / solution`）**：
   - 题干本身清晰可读，因此不强行堆砌多余的 `stem` 图；
   - `helper` 提供学生按需展开的“史料断句与关键词拆解提示”（拆解“分异”“倍其赋”“县制”含义，绝不提前透露正确选项）；
   - `solution` 仅在首次作答后挂载，展示两项措施汇向“强化基层人口控制与赋税征收”的因果汇合图。
3. **不强造数学换数题（`hasRecall` 安全跳过）**：
   - `src/recallData.ts` 保持留空（`hasRecall('shangyang') === false`），答对 4 选 1 自测后平滑展示反馈与复习提示，零崩溃，不强行编造毫无意义的数字填空题。
4. **移动端全屏阅读与学科进度隔离**：
   - 时间轴、制度对比图、史料拆解图与自测因果图均支持 `<Enlarge>` 页内全屏查看与状态保留；
   - `src/storage.ts` 设置 `scope = { subject: 'history', course: 'shangyang-demo' }`，与数学教材（`math / anhui-2027`）及物理示例（`physics / newton2-demo`）的本地存储、IndexedDB 与 JSON 备份完全隔离。
5. **可选来源标注与助教配置化**：
   - 展示 `source` / `questionSource` / `solutionSource`（`<Citation>`），并在 `src/mascotConfig.ts` 中将助教引导语调整为史料学习风格（`hintLead: '史料线索：'`）。

---

## 快速体验与复刻步骤

1. **先看成品效果**：直接断网双击打开 [demo-history-shangyang.html](./demo-history-shangyang.html)，体验历史四步学习、时间轴与分封/县制切换、全屏查看、4 选 1 史料辨析自测（含辅助图与作答后解析图）及目录底部的本地进度导入导出。
2. **对照复刻到自己的工程**：按 [source-edits.md](./source-edits.md) 修改源码，依次执行：
   ```bash
   node scripts/validate-lessons.mjs
   node scripts/build-offline.mjs --out output/拾阶历史示例.html
   node scripts/smoke-test.mjs output/拾阶历史示例.html --ids shangyang --search 商鞅变法
   ```
3. **文科事实人工/对照核对**：文科跳过 Python + SymPy，重点逐条对照原始资料核对朝代、年份（前 356 年、前 350 年）、专有名词（井田制、军功爵、县制、什伍连坐、官僚政治）及史料出处，严禁编造史实。

## 2027.5 维护与 Pages 预览

在线示例由 Pages 构建复制到 `/ShiJieMath/demos/history-shangyang/`。仓库仍保留本目录的独立 HTML、课程材料和路线 A 改造说明。维护两个独立文件时运行 `node scripts/update-demos.mjs` 和 `node scripts/update-demos.mjs --check`，确认文本中无原始 Unicode 格式控制字符。

历史离线文件扫描为零个格式控制字符。2027.5 只更新其交付版本与 Pages 入口。
