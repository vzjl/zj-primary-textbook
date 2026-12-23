# 拾阶小学 · 二年级上册互动教材（语文 + 数学）

**会讲解、能动手、纯离线的浙江小学二年级上册互动教材**，参照 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)（拾阶数学）的互动教材形态制作。

- 在线网页版（iPhone / iPad 添加到主屏幕后离线可用）：<https://vzjl.github.io/zj-primary-textbook/>
- 离线单文件 HTML：见 [`delivery/`](delivery/)，电脑上双击即可打开，无需联网、无需安装。

## 内容

| 学科 | 课时 | 范围 |
|---|---|---|
| 数学（人教版二年级上册） | 26 节 | 分类、表内乘除法（1–6）、方向与位置、长度单位（含身体尺）、表内乘除法（7–9）、复习与关联 |
| 语文（人教版二年级上册） | 35 节 | 识字、课文、语文园地；识字写字、朗读理解、词句运用 |
| 数学闯关测评卷 | 4 套 | 整卷作答、逐题讲解、错题重做 |

每课三步：**讲解**（怎么想、为什么）→ **动手**（亲手操作、观察变化）→ **检测**（选择 + 即时解析）。

### 学习地图与个性化教学

首页「🧭 我的学习地图」提供一套本地运行的个性化学习闭环（全部数据只存本机浏览器）：

- **初诊摸底**：D0 摸底卷（语文 19 题 / 数学 18 题）与 **V1.0 初始诊断测试卷**（语文 31 题 100 分、数学 28 题 100 分），按知识点记录首次答案、独立完成度、提示次数、口头解释与延迟复测。
- **知识点地图**：115 个知识点（语文 52 / 数学 63），标注教材归属、能力等级、前置依赖、承载课时、重难点、常见错误与补救，支持按学科 / 领域 / 教材 / 状态筛选。
- **六周家庭教学执行手册**：W1–W6 每日安排、语文《小雨和小树》与数学「24 颗玻璃珠」六步示范、八类错误归因、1/3/7/14 天间隔复习、每周复测与周报、第二轮进入判据。
- **九步教学**：复习 → 诊断 → 归因 → 讲解 → 示范 → 练习 → 反馈 → 迁移 → 计划，题目与课时、知识点打通。
- **今日任务 / 间隔复习 / 周报**：按每日预算与学科权重生成任务，错题按 8 类错误归因（K/U/S/M/R/E/C/T）并自动安排复习；周报对比变化而非只看分数。
- **错字档案**：记录易错生字，按「会认 / 会写」状态抽测，答对可出档。
- **初诊 vs 复测对比**：按知识点对比前后两次诊断的掌握变化。
- **进度与备份**：学习进度、错题本、诊断数据（含 V1.0 诊断记录与错字档案）可整体导出 / 导入 JSON，重置按「全部 / 当前年级 / 当前科目」分级确认。

### 首页年级选项

年级与学期由 `primary/src/content/grades/index.json` 驱动：目前只登记了「二年级上册」一个已开课年级，**首页自动隐藏年级切换与「未来规划」入口，直接展示该学期内容**；登记第二个已开课年级后，年级切换与未来规划清单会自动出现。学习进度与错题本按年级隔离保存。

## iPhone 使用

1. 用 **Safari** 打开 <https://vzjl.github.io/zj-primary-textbook/>；
2. 点「分享」→「添加到主屏幕」；
3. 从桌面图标打开（第一次保持联网），等页面底部显示「课程已缓存，可断网学习。」；
4. 之后飞行模式也能正常学习。

详细步骤见 [guides/offline-pages.md](guides/offline-pages.md)。

## 工程结构

```
primary/          教材应用源码（React + TypeScript + Vite）
  src/content/grades/<年级>/  分年级内容：math 数学 26 节、chinese 语文 35 节、papers 测评卷 4 张
  src/content/grades/<年级>/diagnosis/  诊断数据：D0 卷、V1.0 卷、知识点目录、课时—知识点映射、六周手册
  src/content/grades/index.json  年级目录（已开课年级 grades、未来规划 planned）
  src/App.tsx      首页 / 科目页 / 课时页路由与「我的学习地图」入口
  src/Hands.tsx    8 种「动手」互动组件（全为点击 / 输入，无拖拽）
  src/Paper.tsx    互动测评卷（整卷作答、错题重做、逐题讲解）
  src/DiagView.tsx D0 摸底卷与学习地图（地图 / 计划 / 复习 / 周报）
  src/NineStep.tsx 九步教学
  src/V1View.tsx   V1.0 初诊 / 复测卷、知识点地图、六周手册
  src/diagnosis.ts 答题记录、掌握度、归因、复习计划、周报
  src/diagContent.ts / src/v1Content.ts  诊断内容读取
  src/v1Model.ts / src/v1Diag.ts  V1.0 数据模型与判分、错字档案、前后对比
  src/progress.ts  学习进度、错题本、JSON 导入导出与分级重置
  src/pwaStatus.ts 网页版离线缓存状态条
  offline.mjs      生成单文件离线 HTML → delivery/
  pwa.mjs          生成网页版（PWA）→ web/
  prepare-site.mjs 整理发布目录 → site/
  serve-web.mjs    本地预览 web/（含局域网二维码页）
  validate-content.mjs / validate-diagnosis.mjs / validate-v1.mjs 内容与诊断数据校验
  test-progress.mjs / test-diagnosis.mjs / test-v1.mjs 逻辑测试
delivery/         单文件离线 HTML（语文 / 数学 / 合订）
web/              网页版构建产物
site/             GitHub Pages 发布目录
design/           设计文档与大纲
  v1/             01 初始诊断测试卷、02 知识点地图、03 六周家庭教学执行手册（V1.0）
  v1-src/         上述文档的生成脚本（build-map.mjs / build-docs.mjs）
guides/offline-pages.md  iPhone 离线使用说明
```

## 构建与校验

```bash
cd primary
npm run check                 # 内容 + 诊断 + V1.0 数据校验 + 类型检查
npm test                      # 进度 / 诊断 / V1.0 逻辑测试
node offline.mjs              # 重新生成 delivery/ 三个离线 HTML
node pwa.mjs                  # 重新生成 web/ 网页版
node prepare-site.mjs         # 整理 site/ 发布目录
node serve-web.mjs            # 本地预览 web/（默认 127.0.0.1，可查看 /phone 二维码页）
```

也可单独运行 `node validate-content.mjs`、`node validate-diagnosis.mjs`、`node validate-v1.mjs`、`node test-progress.mjs`、`node test-diagnosis.mjs`、`node test-v1.mjs`、`node test-sw.mjs` 与 `../node_modules/.bin/tsc --noEmit`。修改 `design/v1-src/` 后运行 `node design/v1-src/build-map.mjs && node design/v1-src/build-docs.mjs` 重新生成 V1.0 数据与文档。

### 新增年级 / 学期

1. 在 `primary/src/content/grades/index.json` 的 `grades` 登记新年级（如 `g3-t1`），建 `grades/<id>/{math,chinese,papers,diagnosis}/` 目录；同时从 `planned` 规划清单移除该年级；
2. 按 [`CONTENT_SCHEMA.md`](primary/CONTENT_SCHEMA.md)、[`PAPER_SCHEMA.md`](primary/PAPER_SCHEMA.md) 与诊断数据校验脚本编写内容，运行 `npm run check`；
3. 当 `grades` 中只有一个年级时首页隐藏年级切换；出现第二个年级后会自动显示「当前可选」与「未来规划」入口，progress 与错题本按年级隔离存储。
   > 当前离线 HTML 的标题/文件名仍写死「二年级上册」，新增年级时需同步修改 `primary/build-html.mjs` 的 `TITLES`、`primary/offline.mjs` 的文件名和 `primary/pwa.mjs` 的 manifest 文案。

## 说明

- 本教材为学习用途的非商业改编，教材内容版权归人民教育出版社所有；如权利人提出异议将及时下架。
- 互动设计、内容结构与「用 AI 复刻一本新教材」的方法论来自 [ShiJieMath](https://github.com/nanfeng081/ShiJieMath)（MIT License，见 `LICENSE`）。
- 目录中 `reference/`、`creator/`、`curriculum/`、`research/`、`skills/` 等为参考项目留下的原始资料，不参与本教材运行。
