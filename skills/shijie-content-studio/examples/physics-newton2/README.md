# 理科完整复刻示例：`newton2`（高中物理 · 牛顿第二定律）

本目录提供一套基于《拾阶》**v2027.3.0** 工程完整跑通的**理科跨学科复刻参考案例**，涵盖从原始资料整理、源码接入到离线单文件 HTML 成品的全部环节，可直接对照复刻物理、化学等理科课程。

---

## 目录文件清单

| 文件 | 用途 |
| :--- | :--- |
| [source-material.md](./source-material.md) | 精炼原始输入资料（教材概念、典型例题、4 选 1 自测、5 组换数参数与出处元数据） |
| [lesson-sample.json](./lesson-sample.json) | 与 `source-material.md` 对应的结构化数据参考样本（含来源标注与换数校验项） |
| [source-edits.md](./source-edits.md) | 基于 v2027.3.0 工程的完整源码修改示例（可直接对照路线 A 改造） |
| [demo-physics-newton2.html](./demo-physics-newton2.html) | **可直接断网双击打开的离线单文件 HTML 成品**（已基于当前新版工程构建并通过 390×844 / 1366×844 浏览器实测） |

---

## 本示例示范了哪些 v2027.3 新能力？

1. **自测题独立图形三槽位（`figures.stem / helper / solution`）**：
   - `stem`：使用本地内嵌 `data:image/svg+xml` 展示光滑水平面滑块受力情景图，**不标注加速度方向与答案**（防提前泄密）；
   - `helper`：学生按需点击「展开辅助图」查看可交互概念对照（合外力 vs 加速度、加速度 vs 速度、质量属性），同样不泄密答案；
   - `solution`：仅在学生**首次有效作答后**才挂载，展示四项辨析结论总览图。
2. **换数变式与图形参数联动（`src/recallData.ts` 第 4 项）**：
   - 5 组换数参数 `(F₁, F₂, m, a)` 动态生成题干，并通过元组第 4 项将当轮精确数值直接传入 `figures.helper` 与 `figures.solution`，杜绝“题干换了数、配图还是旧数”。
3. **移动端图形全屏缩放与状态保留（`<Enlarge>`）**：
   - 互动受力滑块实验、原题拆解图与自测图均支持一键「全屏查看 / 退出全屏」（桌面支持 `Esc` 退出，安卓返回键优先收起全屏），退出后滑块数值与答题状态完整保留。
4. **学科本地进度隔离与 JSON 备份（`src/storage.ts` + `<BackupPanel/>`）**：
   - 设置 `scope = { subject: 'physics', course: 'newton2-demo' }`，自动使用独立 `localStorage` 前缀与 IndexedDB 数据库，与数学教材（`math / anhui-2027`）及历史示例（`history / shangyang-demo`）互不干扰，跨学科 JSON 导入会被自动拒绝。
5. **可选来源标注与助教配置化**：
   - 演示 `source` / `questionSource` / `solutionSource` 来源标注（`<Citation>`），以及在 `src/mascotConfig.ts` 集中定制学科助教名称、`hintLead` 与 `stageHints`。

---

## 快速体验与复刻步骤

1. **先看成品效果**：直接用电脑或手机浏览器断网双击打开 [demo-physics-newton2.html](./demo-physics-newton2.html)，体验四步学习、滑块调节与撤力瞬间模拟、自测辅助/解析图、全屏缩放、换数复习与目录底部的「备份与恢复学习进度」。
2. **对照复刻到自己的工程**：按 [source-edits.md](./source-edits.md) 的 8 处最小改动修改源码，依次执行：
   ```bash
   node scripts/validate-lessons.mjs
   node scripts/build-offline.mjs --out output/拾阶物理示例.html
   node scripts/smoke-test.mjs output/拾阶物理示例.html --ids newton2 --search 牛顿第二定律
   ```
3. **数理公式验算**：数理化课程建议用 Python + SymPy（如 `scripts/verify-math.py`）对所有例题与换数变式逐组验算，确保 $F_{\text{合}} = F_1 - F_2$ 与 $a = F_{\text{合}}/m$ 零计算错误。

## 2027.5 维护与 Pages 预览

在线示例由 Pages 构建复制到 `/ShiJieMath/demos/physics-newton2/`。仓库仍保留本目录的独立 HTML、课程材料和路线 A 改造说明。维护两个独立文件时运行 `node scripts/update-demos.mjs` 和 `node scripts/update-demos.mjs --check`，确认文本中无原始 Unicode 格式控制字符。

互动实验的可读源码位于 [newton-lab.mjs](newton-lab.mjs)，包括同量程的力箭头、平衡居中标注以及 SVG 外可换行的公式。KaTeX 使用的无形字符现在以 JavaScript 转义表示，运行时编码与原公式一致。
