# 拾阶跨学科二次开发指南（v2027.5.0 · 零基础 AI 辅助版）

> 本文基于 **拾阶数学（SheJieMath v2027.4.0）** 实际开源源码与完整工程链路编写，面向希望借助 AI（Codex / Antigravity / Claude Code / Gemini / DeepSeek 等）将本项目改造成**物理、化学、历史、政治、地理等任意学科**离线学习软件的创作者。
>
> **核心原则**：先确认前置环境（**Node.js >= 26.13.0**）与本学科特点，先跑通 **1 个最小知识点**（可先直接打开参考成品 [物理《牛顿第二定律》](../examples/physics-newton2/demo-physics-newton2.html) 与 [历史《商鞅变法》](../examples/history-shangyang/demo-history-shangyang.html)），验证无误后再按模块每批 3～5 节扩充，切忌让 AI 一次性重写整套工程。
>
> **提示**：下文第一章总结的 5+1 处历史跨学科坑点修复，以及自测题分层独立图形（含 `figures.onWrong` 错答引导解析图）、移动端全屏缩放、学科作用域进度隔离与 JSON 备份、可选来源标注、助教配置化，**均已直接内置在 v2027.4.0 主仓与 Creator Kit 中**，开箱即用。

---

## 一、先解谜：为什么“改理科基本能跑，改文科却不显示知识点”？

很多开发者在拿 AI 改造拾阶数学时，都会遇到一个奇怪现象：**改物理、化学通常能正常显示，但一改历史、政治、地理，网页要么空白卡在“正在打开离线课程…”，要么首页空空如也、点开直接崩溃。**

经逐行排查源码与真实浏览器实测，根本原因不是 AI 不会写文科内容，而是原项目存在 **8 处隐藏的工程机制与数学专用硬编码**，理科碰巧绕过了其中几处，而文科几乎会**精准踩中全部雷区**：

| 序号 | 现象 | 真正原因（源码位置） | 为什么理科不易炸、文科必炸？ |
| :---: | :--- | :--- | :--- |
| **1** | **打开离线 HTML 永远卡在“正在打开离线课程…”（白屏）** | `offline.mjs` 第 50–51 行：打包时先注入 `<script>`，再用 `.replace('</body>', ...)` 注入开源协议。由于 `Trial.tsx` 内嵌的第三方动态图源码里本身含有 `</body>`，且开源仓不含 `dist/THIRD_PARTY.txt`、回退读取带反引号 `` ` `` 的 `THIRD_PARTY_NOTICES.md`，导致协议被错误插进 JS 字符串内部，触发 `SyntaxError: Unexpected identifier 'https'`！ | 只要从公开仓库拉代码后直接跑 `node offline.mjs --first`（未先跑 `npm run build`），就会直接触发语法崩溃，首页完全不渲染。 |
| **2** | **写了新知识点，但首页目录里一条都看不到** | `src/catalogData.ts`：完整版由 `Catalog.tsx` 按构建模式直接渲染 `Trial.tsx`，课程入口统一登记在 `groups`。目录渲染**严格按 `groups` 白名单数组**显示，只改 `src/foundations.ts` 不把 ID 注册进 `groups`，页面永远不会显示新课。 | 很多 AI 只改了 `content.ts` 或 `foundations.ts`，或者改错了 `Catalog.tsx`。 |
| **3** | **一答对自测题（或隔天再点）整页白屏崩溃** | `src/Foundation.tsx` 第 61、65 行与 `src/Recall.tsx` 第 6 行：学生答对后立刻渲染 `<Recall>`，而 `recall(id, round)` 查 `src/recallData.ts` 时若找不到新 ID 会返回 `undefined`，解构 `const [ask, x, why] = recall(...)` 直接抛出 `TypeError: undefined is not iterable`！ | 理科（物/化）有大量计算题，AI 容易顺手补上数字复习题；文科（史/政/地）没有“换数计算题”，AI 往往直接漏写或清空 `recallData.ts`，一答对立刻炸页。 |
| **4** | **自测选择题崩掉，或第 4 个选项（D 项）消失** | `src/Foundation.tsx` 第 33–35、63 行：选项打乱逻辑硬编码为 `[0, 1, 2]`（**强制恰好 3 个选项**）。如果文科题只写了 2 个选项，索引 `2` 为 `undefined` 会导致 `Text` 崩溃；如果按文科习惯写了 4 个选项（A/B/C/D），第 4 项永远渲染不出来，正确答案在索引 3 时永远选不到！ | 数学原版全套都是 3 选 1；文科高考标配 4 选 1（或纯背诵无选项）。 |
| **5** | **改了分数段数量（如 100 分制改 3 段）直接白屏** | `src/catalogData.ts` 与 `src/Trial.tsx`：`groups`、`paths`、`bands`、`pick` 默认起点数组（`['dataTable','parallel','cosine','area','speed']`）以及助教引导语全写死为 **5 段**；且浏览器 `localStorage` 若残留旧 `trial-stage`，数组越界直接崩溃。 | 数学 150 分制对应 5 段；史政地 100 分制常被改成 3～4 段，删段后没同步改 `pick` 与边界保护就会白屏。 |
| **6** | **文科知识点里突然冒出一张“椭圆焦点离心率”图** | `src/BasicVisual.tsx` 第 527–533 行：所有互动图靠 `if (id === '...')` 匹配，**函数末尾没有 `return null`，而是直接兜底画了一张数学椭圆图**！ | 理科有时还能复用曲线/坐标；文科新增 ID 没配图时，页面上赫然出现“向两侧拉开焦点，调整离心率 e”的数学图，极易被误判为“数据没加载进去”。 |
| **7** | **经济史/政治/地理题里写了美元符号 `$`，整段文字乱码或消失** | `src/ui.tsx` 第 18–20 行：`Text` 组件用 `text.split('$')` 把成对 `$` 之间交给 KaTeX 渲染公式，且没有判空保护。文科材料一旦出现单个 `$`（如 `$500亿`），后半段中文会被当成非法 LaTeX 公式吞掉。 | 理科习惯写 `$F=ma$` 成对公式；文科常在材料里自然出现单个 `$`。 |
| **8** | **把 `research/` 当无用文件夹删掉，或用格式化工具改了 `Catalog.tsx`/`main.tsx`** | `src/Trial.tsx` 第 5–11、16 行直接 `?raw` 导入了 `research/reuse/` 下的开源交互页与许可文件；`offline.mjs` 第 11–38 行依赖精确字符串切片（如 `code.indexOf(' let last=')`）劫持入口。 | 删掉 `research/` 直接编译报错；美化代码空格会导致 `offline.mjs` 替换失效。 |

> **一句话总结**：要让文科知识点 100% 稳定加载，只需先打上本文第四章提供的 **5 处最小解耦补丁**，并保证新课 ID 在 **`foundations/` + `catalogData.ts`（`groups`）** 两处同步登记即可！

---

## 二、从原始资料到最终 APK 的完整开发流程

拾阶数学不是一次生成的，而是按照 **“教研拆解 → 结构化录入 → 单文件编译验收 → 安卓外壳封装”** 的六步流水线做出来的：

```text
[1. 原始教学资料]        教材正文 + 课标范围 + 近 3 年真题与评分细则
        │
        ▼
[2. 教研拆解为单节小课]   把大考点拆成 3～5 分钟学完的“单步小节”，写清四步内容：
                         ① 理解（生活/情境导入） ② 原理（为什么/规律）
                         ③ 真题（分步拆解）      ④ 自测（独立换题检验）
        │
        ▼
[3. 写入源码数据层]       主数据写入 src/foundations.ts（唯一 ID）
                         同步补配：互动图(BasicVisual.tsx)、原题卡(ExamWalkthrough.tsx)、
                         术语解释(ReadPrompt.tsx)、错因追问(QuickDiagnosis.tsx)、复习题(recallData.ts)
        │
        ▼
[4. 挂载目录与检索]       在 src/catalogData.ts 的 groups / paths / aliases / hotKeys 注册该 ID，更新 Trial.tsx 的默认入口
        │
        ▼
[5. 构建单文件离线 HTML]  执行类型检查 (tsc --noEmit) → 打包单文件 (node offline.mjs --first)
                         → 用手机尺寸浏览器断网打开，实测首页、搜索、四步切换、自测、零报错
        │
        ▼
[6. 封装原生 Android APK] 修改 android-app/AndroidManifest.xml（应用名、包名、版本号）与图标
                         → 将离线 HTML 复制为 android-app/assets/index.html
                         → 运行打包脚本（aapt2 → javac → d8 → zipalign → apksigner 签名）
                         → 输出零联网权限、无地址栏、带本地进度存储的独立 APK
```

### 各阶段关键实操要点
1. **资料准备原则（决定最终好不好用）**：
   - **课程标准**定边界，**正式教材**定概念与顺序，**近 3 年本地高考真题**定考法。
   - **严禁把整本教材或整套试卷原样塞给 AI**！每次只喂 **1 个小知识点对应的精简资料（约 500～1500 字）**，让 AI 一次只产 1～3 节小课，质量远高于一次性让它编 50 节。
2. **开发预览 vs 离线成品的差异（重要！）**：
   - `npm run dev` 打开的是早期开发目录 `Catalog.tsx`；
   - 真正给学生用的离线成品，必须通过 **`node offline.mjs --first`** 构建，它才会用 `Trial.tsx` 替换首页并把全部 JS、CSS、字体、助教立绘、动态模型全部内联进一个单独的 `.html` 文件。
3. **Android APK 封装机制（轻量原生 WebView）**：
   - `android-app/` 不依赖 React Native / Flutter / Cordova 等重框架，只用一个原生 `MainActivity.java` 加载内置 `assets/index.html`，**不申请任何联网、定位或存储权限**。
   - 改造为其他学科的 APK 时，只需修改 4 处：
     1. `android-app/AndroidManifest.xml`：改 `package`（例如 `com.shijie.history2027`，不同学科包名必须不同，否则会覆盖手机上已安装的拾阶数学）、`android:label`（桌面应用名）、`versionCode` / `versionName`；
     2. `android-app/src/.../MainActivity.java`：同步修改顶部 `package` 声明与目录路径；
     3. `android-app/res/mipmap-*/ic_launcher.png`：替换各分辨率应用图标；
     4. `android-app/build-apk.ps1`：修改默认 HTML 路径、输出 APK 名，并使用自己本地生成的签名 `.keystore`（**签名密钥切勿上传到公开仓库**）。

---

## 三、源码架构解析：数据结构、加载方式、分类逻辑与渲染机制

### 1. 为什么项目里有 4 套课程数据？（跨学科改造只需用第 1 套！）
拾阶数学经历了多轮迭代，源码里保留了 4 套并存的课程模块，但新学科改造**只需要聚焦最核心、最干净的第 1 套**：

| 层级 | 数据文件 | 渲染组件 | 定位 | 跨学科改造建议 |
| :---: | :--- | :--- | :--- | :--- |
| **① 新基础课（核心主力）** | `src/foundations.ts` | `src/Foundation.tsx` | 统一的四步教学卡片（理解→原理→真题→自测），占成品主体 | **✅ 强烈推荐！所有跨学科新课统一写在这里** |
| **② 旧分阶课** | `src/units.ts` | `src/Focus.tsx` + `Explore.tsx` | 早期滑块/3D 数学互动课 | 理科可参考其 SVG 滑块写法；文科直接跳过 |
| **③ 第三方内嵌模型** | `src/Trial.tsx` (`mods`/`pages`) | `<Live>` iframe | 内嵌 `research/reuse/` 的椭圆/导数/正弦/二面角 HTML | 数学专用；跨学科改造可不挂载 |
| **④ 早期基础课 & 换元专题** | `src/content.ts`、`src/advanced/` | `src/main.tsx`、`Advanced.tsx` | 集合/二次函数/导数旧课与指数换元独立专题 | 数学强绑定（含 MathLive/Compute Engine）；跨学科改造不需使用 |

### 2. 核心知识点数据结构（`src/foundations.ts` 中的 `Lesson`）
每一节小课都是 `foundations` 对象里的一个键值对，键名（如 `shangyang`）就是这节课的**全局唯一 ID**：

```ts
// src/Visual.tsx
export type Source = { title?: string; chapter?: string; page?: string | number; question?: string | number }
export type References = { source?: Source; questionSource?: Source; solutionSource?: Source }
export type FigureSpec =
  | { kind: 'image'; src: string; alt: string }          // 本地内嵌 data:image（含 SVG）
  | { kind: 'component'; render: ComponentType }         // 自定义 React 组件（SVG 或动态互动）
  | { kind: 'model'; id: Model }                         // 本地沙盒 iframe（src/Live.tsx）
  | { kind: 'fraction'; parts: number }                  // 参数化分数条
  | { kind: 'groups'; total: number; group: number; subset: number; label: string; subsetLabel: string }
  | { kind: 'quiz'; id: QuizFigureId; params?: Record<string, number | string> } // 参数化纯矢量自测图
export type QuestionFigures = { stem?: FigureSpec; helper?: FigureSpec; onWrong?: FigureSpec; solution?: FigureSpec }

// src/foundations.ts
type Lesson = References & {
  figures?: QuestionFigures // 自测独立图形（stem 题干图 / helper 辅助图 / onWrong 选错引导解析图 / solution 作答后解析图）
  stage: 0 | 1 | 2 | 3 | 4 // 所属学习阶段索引（对应 bands 数组 0~4）
  name: string             // 课程标题（首页卡片与详情页大标题）
  aim: string              // 一句话学习目标（首页副标题与搜索摘要）
  book: string             // 教材出处（如“中外历史纲要上 · 第 2 课”）
  exam: string             // 考情/真题标注（如“2025 某省高考第 17 题”）

  // --- 第 1 步：理解 ---
  intro: string            // 情境导入/通俗讲解（由助教卡片展示）

  // --- 第 2 步：原理 / 底层逻辑 ---
  why: string              // 为什么会这样？因果/机制拆解
  rule: string             // 核心规律/答题模板/易错边界

  // --- 第 3 步：真题 ---
  ask: string              // 精简后的真题设问或材料题干
  hints: string[]          // 逐步提示数组（学生每点一次显示 1 条）
  result: string           // 标准结论与评分要点解析

  // --- 第 4 步：自测 ---
  test: string             // 独立小测题干（建议换一道同类情境题）
  options: string[]        // 选项数组（动态支持 2~4 个选项）
  correct: number          // 正确选项下标（从 0 开始，0=第1项，1=第2项...）
  feedback: string[]       // 与 options 一一对应的逐项解析反馈（长度必须等于 options！）

  // --- 知识导航 ---
  back: string             // 前置知识 ID（无前置填空字符串 ''）
  next: string             // 推荐下一节 ID（无下一节填空字符串 ''）
}
```

此外，v2027.4.0 还将以下 3 项跨学科高频配置独立成了单一配置文件，改学科无需到处翻代码：
- **学科存储隔离与备份（`src/storage.ts` + `src/backup.ts` + `src/BackupPanel.tsx`）**：只需把 `src/storage.ts` 的 `export const scope = { subject: 'math', course: 'anhui-2027' }` 改为你的学科与课程标识（例如 `{ subject: 'physics', course: 'newton2-demo' }`），全站 `localStorage` 前缀（`shijie/<subject>/<course>/`）、IndexedDB 库名以及目录底部「备份与恢复学习进度」JSON（格式 `shijie-progress`、`version: 1`，上限 4 MiB）会自动隔离并拒绝跨学科导入；原版 `math / anhui-2027` 保持 100% 向下兼容。
- **换数复习题第 4 项参数联动（`src/recallData.ts` + `src/Recall.tsx`）**：元组为 `[ask, answer, why, meta?]`，可选第 4 项可传入 `{ source?, questionSource?, solutionSource?, figures? }`，将当轮参数直接传给当轮 `figures`，未配置时不继承普通自测图。`Recall` 以 `id + round` 隔离每轮输入与解析状态。
- **助教角色集中配置（`src/mascotConfig.ts`）**：集中管理 `personas`、`byLesson`、`byStage`、`stageHints` 及 4 套表情（`idle` / `think` / `happy` / `sad`），`byLesson[id]` 优先于 `byStage[stage]`。

### 3. 页面加载与路由机制
1. **单文件打包劫持（`offline.mjs`）**：
   - 运行 `node offline.mjs --first` 时，Vite 插件会把 `src/Catalog.tsx` 的返回体替换成 `<Trial list={list} Mark={Mark}/>`，同时把浏览器路由从 `location.search`（`/?unit=...`）改写为 `location.hash`（`#?unit=...`），确保双击本地 `file://` 打开也能自由跳转。
2. **首页分类与显示逻辑（`src/Trial.tsx`）**：
   - `bands`（定义在 `src/Focus.tsx` 第 83 行）：顶部学习阶段切换按钮的文案（默认 5 个分数段）。
   - `groups[stage]`（`src/Trial.tsx` 第 63–69 行）：二维分组白名单 `[章节分组名, [知识点ID1, 知识点ID2, ...]]`。**只有写进这里的 ID 才会在目录渲染。**
   - `paths[stage]`（`src/Trial.tsx` 第 71–113 行）：可选的“按目标选课”短路线下拉框，每组 2～4 节，可留空数组 `[]`。
   - `aliases` & `hotKeys`（`src/Trial.tsx` 第 23–61 行）：首页搜索框的同义词索引和快捷推荐词芯片。
   - **渲染分发（`src/Trial.tsx` 第 192 行）**：点击某条目 `active` 后，按顺序判断：
     `foundations[active]`（走 `<Foundation>`） → `active === 'normal'` → `units[active]`（走 `<Focus>`） → `mods[active]`（走 `<Live>`）。
3. **本地进度存储隔离与备份机制（v2027.4.0 统一由 `src/storage.ts` 托管）**：
   - 不必再手动去 5 个文件里查找替换 `localStorage` 与 `openDB` 字符串！只需修改 `src/storage.ts` 第 2 行：
     ```ts
     export const scope = { subject: 'history', course: 'shangyang-demo' }
     ```
   - 原版 `math / anhui-2027` 保留旧 `localStorage` 键名与 `shijie-math` IndexedDB 库；任意其他 `subject / course` 会自动使用 `shijie/<subject>/<course>/` 隔离前缀与独立 IndexedDB 数据库，并由目录底部的 `<BackupPanel/>` 自动提供纯本地 JSON 导出、校验、确认覆盖与跨学科拦截（零联网，Android 走系统文档选择器无新增权限）。

---

## 四、已内置的“5 处最小解耦补丁”与跨学科改皮清单

> **好消息**：以下 5 处补丁已全部合并进 **v2027.4.0 主仓与 Creator Kit**，无需重复手工打补丁（若你基于更早版本二次开发，可照此核对）。

### 补丁 1：修复 `offline.mjs` 的 `</body>` 替换顺序（必改！否则开源版直接白屏）
打开 `offline.mjs` 第 47–51 行，把 `.replace('</body>', ...)` 挪到 `.replace(/<script.*<\/script>/, ...)` **之前**：
```js
const html = fs.readFileSync('index.html', 'utf8')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace('<div id="root"></div>', '<div hidden id="notice" style="padding:10px;background:#fff0c4">当前浏览器只能临时保存进度，关闭文件后将丢失。</div><div id="root">正在打开离线课程… 若一直停在这里，请下载文件并用系统浏览器打开。</div>')
  .replace('</body>', () => '<template>' + (fs.existsSync('dist/THIRD_PARTY.txt') ? fs.readFileSync('dist/THIRD_PARTY.txt', 'utf8') : fs.readFileSync('THIRD_PARTY_NOTICES.md', 'utf8')).replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</template></body>')
  .replace(/<script.*<\/script>/, () => '<script>' + js + '\n//# sourceURL=file:///shijie-offline.js\n</script>')
```

### 补丁 2：加固 `src/ui.tsx` 的 `Text` 组件（防止文科 `$` 符号与空字段崩溃）
将 `src/ui.tsx` 第 18–20 行改为：
```tsx
export function Text({ text }: { text?: string }) {
  const safe = text ?? ''
  const parts = safe.split('$')
  // 出现单个美元符号 $（非成对公式）时按纯文本输出，不强行交给 KaTeX
  if (parts.length % 2 === 0) return <>{safe}</>
  return <>{parts.map((x, i) => (i % 2 ? <Formula key={i} value={x} /> : x))}</>
}
```

### 补丁 3：解除 `src/Foundation.tsx` 的“3 选项死限制”与“强制 Recall 依赖”
1. 第 33–35 行：把 `[0,1,2]` 改为按实际选项长度动态生成：
   ```tsx
   const [order] = useState(() => {
     const a = f.options.map((_, idx) => idx)
     for (let i = a.length - 1; i > 0; i--) {
       const j = Math.floor(Math.random() * (i + 1))
       ;[a[i], a[j]] = [a[j], a[i]]
     }
     return a
   })
   ```
2. 第 61、65 行：仅当 `hasRecall(id)` 为真时才渲染 `<Recall>`，没有数值复习题时自动平滑退回选择题小测，绝不崩溃。
3. 第 71 行：加空值判断 `{f.next && title(f.next) && <button className="jump branch" onClick={() => link(f.next)}>接着学　{title(f.next)} →</button>}`。

### 补丁 4：给 `src/Recall.tsx` 和 `src/recallData.ts` 加上安全兜底
- 在 `src/recallData.ts` 中导出 `export function hasRecall(id: string) { return !!recall(id, 0) }`，并将返回类型标为 `Item | undefined`。
- 在 `src/Recall.tsx` 开头加一行空值保护：
  ```tsx
  const item = recall(id, round)
  if (!item) return <div className="recall"><small>本节暂无填空复习题，请直接回顾上方原理与真题要点。</small></div>
  const [ask, x, why] = item
  ```
- *(进阶可选)*：如果文科想保留隔天复习，可把 `Recall.tsx` 的数字校验 `numeric(value)` 扩展为关键词匹配（如允许标准答案用 `|` 分隔多个关键词），或者在历史中用**关键年份数字**（如商鞅变法 `356`）直接复用现有数字复习框架。

### 补丁 5：清除 `src/BasicVisual.tsx` 的“默认画椭圆”兜底，改为安全返回
在 `src/BasicVisual.tsx` 最底部（第 527 行之前），只有明确属于椭圆相关 ID（`axes`、`focus26`、`point24`、`corner25`）时才渲染椭圆图，其余未定制互动图的 ID 统一 `return null`（或返回一张轻量文字要点卡），这样纯文科新课即使暂时没画 SVG 图，也不会突然跳出数学椭圆。

### 其他需要留意的数学专属文案位置（改皮时一并替换）
- `src/storage.ts`：修改 `scope.subject` 与 `scope.course`（最优先，彻底隔离本地进度与 JSON 备份）；
- `src/mascotConfig.ts`：集中修改 `personas`、`byLesson`、`byStage`、`stageHints`（无需动 `Mascot.tsx` 或业务页面）；
- `index.html`：`<title>` 页面标题；
- `src/catalogData.ts` 管理 `groups` / `paths` / `aliases` / `hotKeys`；`src/Trial.tsx` 管理品牌名、年份地区、搜索占位词和默认起点 `pick`；
- `src/Focus.tsx`：`bands` 阶段标签数组（例如 100 分制或能力阶段）；
- `src/Foundation.tsx`：四步按钮名称 `['理解','原理','真题','自测']`（文科可保持，也可改为 `['情境','逻辑','材料','自测']`）。

---

## 四点五、跨学科创作方法论（6 项核心准则，保留路线 A 自由度）

路线 A 刻意**不把创作者锁死在某几种预设图表或单一模板里**：你可以自由使用本地内嵌图、自定义 SVG、React 动态组件或经协议审核的开源仿真。为了让跨学科作品真正“像一本好教材”而不是生硬套壳，建议严格落实以下 6 条方法论：

### 1. 什么情况下需要给自测题增加图形？（及防泄密、防参数错配）
- **按教学价值决定，不为凑数画图**：当图形能直观呈现情景条件（如物理滑块受力、统计列联表范围、几何空间位置、文科古文断句/主体关系），或能在作答后一图点破错因时，再配置 `figures`；文字本身已经极清晰的概念辨析题不必硬塞多余的 `stem` 装饰图。
- **四槽位严格分权、按难度分层且防提前泄密**（参考主仓 `v2027.4.0` 的 80 分分层示范：精选 24 节基础课 + 2 节进阶课 + 120 道换数联动）：
  - `figures.stem`（题干后默认展示，适合低中档基础题如 80 分以下）：只画**题设情景**，严禁标出待求量或答案结论；
  - `figures.helper`（学生主动点击「展开辅助图」）：只给**审题抓手、范围圈定或概念对照提示**，严禁提前泄密正确选项；
  - `figures.onWrong`（默认隐藏，**仅在学生选错或填错后立即弹出**，适合高难度题如 80 分及以上）：让学生先独立审题，点错后再一图点破关键转折关系，并允许学生看懂后直接重选正确答案；
  - `figures.solution`（仅在学生首次有效作答后才挂载）：放心展示完整解析步骤、数值推演与错因对比。
- **绝不直接复用参数不一致的讲解图**：主仓 `QuestionArt` 默认在未配置 `figures` 时**不会回退**到讲解图或真题图，防止把“讲解用 200 人、自测用 30 人”的错位图误贴给学生。换数复习题若需配图，必须用 `src/recallData.ts` 第 4 项传入**当轮精确参数**（参考 [physics-newton2/source-edits.md](../examples/physics-newton2/source-edits.md)）。

### 2. 如何选择符合学科特点的交互方式？
先问一句：“学生学这一节时，大脑最容易在哪一步转不过弯？”然后把**那一步**做成互动，而不是统一套滑块：
- **数学 / 物理 / 化学（定量与规律类）**：参数滑块 + 矢量/曲线/平衡条实时联动 + 临界状态一键按钮（如物理《牛顿第二定律》的「撤去 F₁ 瞬间」）。
- **历史（时空与演变类）**：可点击时间轴、背景→措施→影响三层因果卡、古今/中外制度对比卡（参考 [history-shangyang/](../examples/history-shangyang/)）。
- **政治（主体与逻辑类）**：行为主体切换卡（党/政府/市场/公民）、原理—方法论对应树、材料关键词与术语连线。
- **地理（过程与空间类）**：季节/地形/洋流状态切换 SVG、区位要素权重对比、剖面或气压带移动示意。
- **语文 / 英语（文本与语境类）**：段落结构高亮、修辞/论证手法拆解、长难句成分标注。

### 3. 如何复用现有开源项目，避免重复造轮子？
- 遇到 3D 立体几何、复杂物理力学/电磁仿真、化学分子模型等高成本可视化时，先去 GitHub / GitCode 检索 **MIT / Apache 2.0 / BSD** 开源项目；
- 复用前检查 3 件事：① 协议允许开源二次分发；② 移除外部 CDN 依赖确保纯离线可跑；③ 在 `THIRD_PARTY_NOTICES.md` 与页面开源许可折叠区保留原项目地址、提交哈希与完整协议文本（参考 `src/Live.tsx` 对 `gaoshu` 与 `math-viz-demos` 的处理）。

### 4. 如何适配移动端竖屏图形？
- **统一响应式尺寸**：SVG 使用 `viewBox="0 0 320 <高度>"`（高度建议 `108～210`），文字字号保持 `10.5～13px` 避免 320px/390px 窄屏重叠或裁切；
- **善用页内全屏 `<Enlarge>`**：`Foundation`、`ExamWalkthrough` 与 `QuestionArt` 已接入 `<Enlarge>`，支持点击「全屏查看 / 退出全屏」（桌面支持 `Esc`，安卓返回键优先收起全屏），且保持原组件挂载不丢失滑块状态与答题进度；
- **触屏防滚动冲突**：页面常规态下，滑块与横向操作遵循 `touch-action: pan-y`（不劫持手指上下滑页）；全屏模式下才开启自由拖动/旋转（`touch-action: none`）；
- **控制行内公式长度**：行内 `$...$` 尽量简短，超长式子拆行或改独立块，并在 320px / 390px / 1366px 三个宽度实测 0 横向溢出。

### 5. 如何校验教学内容与交互图形的一致性？
“代码能编译、页面不报错”远远不够，必须建立**内容—图形—答案三方一致校验**：
- **数理化**：每次改动数字或变式后，核对题干数值、互动图初始/读数、自测 `figures` 标注、换数第 4 项参数与解析结论完全一致，并用 Python + SymPy 自动验算（参考 `scripts/verify-math.py` 与 `npm run test:public`）；
- **史政地**：逐条对照原始教材/考纲/史料核对年代、人物、专有名词、史料原文、时间轴节点文字与选择题 4 项错因反馈，严禁 AI 编造题号或史实；
- **浏览器实测**：用 `smoke-test.mjs` 或 Playwright 逐一点击切换按钮、展开 `helper`、提交答案检查 `solution` 挂载、全屏放大关闭检查状态保留、测试 JSON 导出/清空/恢复。

### 6. 如何防止 AI 强行套用不适合当前学科的数学模板？
AI 读完数学主仓后，往往会有惯性去画坐标轴、写换数公式或加 3 选 1。开干前在提示词里立好 4 条硬约束即可根治：
1. 明确声明**学科类型**与**禁止图形清单**（如“历史课禁止使用坐标系、函数曲线、椭圆、滑块数值计算”）；
2. 文科选择题明确指定 **4 选 1（A/B/C/D）**，每项写清文科错因（时空错位、偷换主体、以偏概全、因果倒置）；
3. 明确告知 AI：**无合理数值记忆点时，`src/recallData.ts` 保持留空**，由 `hasRecall(id)` 自动跳过，绝不为凑数把文科改成算术填空；
4. 首次只给 AI 喂 **1 节 500～1500 字资料**并要求先对照 `examples/history-shangyang/` 或 `examples/physics-newton2/` 跑通单节验货，确认画风与交互契合学科后再批量扩充。

---

## 五、分学科改造指南（物理 / 化学 / 历史 / 政治 / 地理）

无论改造哪个学科，都建议采用 **“保留现有四步教学骨架 + 只换内容与专属可视化”** 的策略。下表列出 5 个主要学科的资料准备清单与改造重点：

### 1. 理科类（物理、化学）—— 贴合度最高，可直接复用公式与动态图能力

| 学科 | 需要给 AI 准备的资料 | 四步教学设计思路 | 互动图（`BasicVisual.tsx`）建议 | 必改与选改文件 |
| :--- | :--- | :--- | :--- | :--- |
| **物理** | ① 教材对应章节正文与定义公式<br>② 近 3 年本省高考真题原题、受力/过程图描述及评分标准<br>③ 常见易错点（正负方向、临界条件、能量守恒对象） | **理解**：生活现象+定性猜想<br>**原理**：公式推导与适用条件（支持 `$F=ma$` LaTeX）<br>**真题**：过程拆段（初态→过程→末态）<br>**自测**：改角度/质量/初速的 3～4 选 1 + 数值计算复习 | SVG 受力分析矢量箭头、斜面倾角滑块、带电粒子偏转轨迹、闭合电路动态滑动变阻器 | **必改**：`foundations.ts`、`Trial.tsx`、`BasicVisual.tsx`、`ExamWalkthrough.tsx`<br>**建议改**：`recallData.ts`（换数算加速度/功/电压）、`ReadPrompt.tsx`（物理符号表） |
| **化学** | ① 教材原理/元素化合物核心反应方程式<br>② 近 3 年高考工艺流程/实验/反应原理真题与给分点<br>③ 常见陷阱（离子共存、电荷守恒、平衡移动条件） | **理解**：宏观实验现象导入<br>**原理**：微观粒子/平衡移动机制（可用 `$K_{\text{sp}}$`、`$\Delta H$`）<br>**真题**：拆工艺流程图关键一步<br>**自测**：条件改变判方向（3～4 选 1）+ 物质的量/pH 数值复习 | SVG 化学平衡移动条形图、pH 滴定曲线滑块、原电池/电解池电子流向切换、工艺流程高亮卡片 | **必改**：`foundations.ts`、`Trial.tsx`、`BasicVisual.tsx`、`ExamWalkthrough.tsx`<br>**建议改**：`recallData.ts`、`ReadPrompt.tsx`（化学术语与符号） |

### 2. 文科类（历史、政治、地理）—— 先打第四章 5 处补丁，再按以下方案改造

| 学科 | 需要给 AI 准备的资料 | 四步教学设计思路 | 互动图（`BasicVisual.tsx`）建议 | 必改与选改文件 |
| :--- | :--- | :--- | :--- | :--- |
| **历史** | ① 教材《中外历史纲要》/选必对应课核心史实（时间、人物、措施、意义）<br>② 1～2 段高考风格原始史料 + 设问 + 参考答案要点<br>③ 易混概念对比（如分封制 vs 郡县制、贵族政治 vs 官僚政治） | **理解**：历史时空情境导入（先把时间地点说清楚）<br>**原理**：改名为“因果逻辑”——拆解“背景→措施→影响/局限”<br>**真题**：史料关键词提取 + 分步踩点给分解析<br>**自测**：4 选 1 史料辨析选择题（每项写明错因：时空错位/以偏概全/因果倒置） | **强烈推荐用 `pick(...)` 按钮组做可点击 SVG**：① 历史时间轴阶段切换 ② 背景—措施—影响三层因果卡 ③ 中外/古今制度对比表 | **必先打 5 处解耦补丁**<br>**必改**：`foundations.ts`、`Trial.tsx`、`BasicVisual.tsx`、`ExamWalkthrough.tsx`<br>**选改**：`recallData.ts`（可放核心年份数字题，或直接不写由补丁安全跳过）、`ReadPrompt.tsx`（改成“史料生僻词/历史概念怎么读？”） |
| **政治** | ① 教材模块（经济/政治/哲学/文化/逻辑）核心原理原文<br>② 1 段时政背景材料 + 高考主观题设问 + 采分点模板<br>③ 易混主体/概念辨析（如政府 vs 党 vs 人大、主要矛盾 vs 矛盾主要方面） | **理解**：贴近现实的时政/生活案例<br>**原理**：拆出“主体—做法—意义”或“原理—方法论”公式化骨架<br>**真题**：材料句与教材术语一一对应连线<br>**自测**：4 选 1 辨析题（专治偷换主体、绝对化表述） | 可点击切换“不同行为主体视角（党/政府/市场/公民）”的 SVG 结构图，或哲学原理判断决策树 | **必先打 5 处解耦补丁**<br>**必改**：`foundations.ts`、`Trial.tsx`、`BasicVisual.tsx`、`ExamWalkthrough.tsx`<br>**选改**：`QuickDiagnosis.tsx`（改成“先查主体/范围有没有看错”） |
| **地理** | ① 教材自然地理（大气/水/地貌/整体性）或人文地理（区位/产业/城市）核心机理<br>② 高考区域材料/统计表/剖面图文字描述与标准答案<br>③ 常见归因链（如地形→气候→水文→农业） | **理解**：具体地名与自然现象导入<br>**原理**：画清自然要素相互作用链或区位因子权重<br>**真题**：从经纬度/等值线/图表提取隐含条件，分步作答<br>**自测**：4 选 1 情境迁移题（换一个相似区域判断） | 地理非常适合动态 SVG：气压带风带随季节移动滑块、洋流冷暖流切换、地形雨迎风坡/背风坡示意、区位因素雷达/柱状对比 | **必先打 5 处解耦补丁**<br>**必改**：`foundations.ts`、`Trial.tsx`、`BasicVisual.tsx`、`ExamWalkthrough.tsx`<br>**选改**：自然地理涉及经度时差/正午太阳高度时可直接复用 `recallData.ts` 数值复习！ |

> **零基础小窍门**：文科改造**绝对不要把整段教材原文直接复制进 `intro`/`why`/`rule`**！每段控制在 **2～4 句大白话**，手机竖屏一屏就能看完，再把“为什么”拆到可点击的 SVG 卡片里，体验会立刻接近成品。

---

## 六、可直接复制给其他 AI Agent 的跨学科改造提示词

下面提供两套经过验证的提示词。**强烈建议先跑模板 A（用 1 份小资料验证 1 节课）**，浏览器亲眼看到正常显示后，再用模板 B 批量扩展整科！

### 模板 A：单节知识点最小验证提示词（首次上手必用）

```markdown
你正在基于开源项目「拾阶数学·2027 新高考全国Ⅰ卷（SheJieMath）」进行跨学科最小验证，目标是把下面提供的【学科资料】改造成 1 节风格一致、可离线打开的互动小课。

【严格红线】
1. 不要重构整个项目，不要删除 research/ 目录，不要格式化未修改的文件（尤其不要改动 offline.mjs 依赖的 Catalog.tsx / main.tsx 精确字符串）。
2. 本次只走 `src/foundations.ts` + `src/Foundation.tsx` + `src/Trial.tsx` 这条主线，不要去改旧的 `units.ts` 或 `content.ts`。
3. 所有中文文本里如果出现美元符号 $（非数学公式），必须避免单个 $ 破坏 KaTeX 解析。

【第一步：确认环境与学科隔离（v2027.4 已内置 5 处解耦补丁）】
1. 运行 `node scripts/check-env.mjs`，确认 Node.js >= 26.13.0 与依赖就绪。
2. 修改 `src/storage.ts` 中的 `scope = { subject: '<学科英文>', course: '<课程英文>' }`，隔离本地进度与 JSON 备份。

【第二步：依据下方资料生成 1 节新课】
- 目标学科：【填写：如高中历史 / 高中物理 / 高中地理】
- 新课唯一英文 ID：【填写：如 shangyang / newton2】
- 原始教学资料如下：
<<<
【在这里粘贴 500~1500 字的教材要点、1 道典型真题或材料题及参考答案】
>>>

请完成以下修改：
1. 在 `src/foundations/` 对应阶段文件新增该 ID 的完整 `Lesson` 对象（含可选 `source/questionSource/solutionSource` 来源标注；按需配置自测 `figures.stem/helper/onWrong/solution`，低中档题可用无剧透 `stem`，高难题可用点错弹出 `onWrong`，且不复用参数不一致的讲解图；options 与 feedback 长度一致，文科用 4 选项）。
2. 在 `src/catalogData.ts` 的 `groups[0]` 顶部新增分类并注册该 ID，同步加入 `aliases`、`hotKeys`，并调整 `src/Trial.tsx` 的默认 `pick`，保留目录底部 `<BackupPanel/>`。
3. 在 `src/BasicVisual.tsx` 为该 ID 编写贴合学科特点的手机竖屏 SVG 互动图示（文科用时间轴/因果链/对比卡，严禁套用数学坐标系或椭圆；`Foundation` 已自动用 `<Enlarge>` 包裹支持全屏缩放）。
4. 在 `src/ExamWalkthrough.tsx` 为该 ID 补充完整原题卡、关键词标签与分步图解。
5. （可选）理科可在 `src/recallData.ts` 写 5 组换数题并用第 4 项传入当轮 `figures` 与来源（用 SymPy 验算）；文科若无合理数值点则保持留空，由 `hasRecall` 安全跳过。
6. （可选）在 `src/mascotConfig.ts` 调整本学科的助教名称、`hintLead` 与 `stageHints`。

【第三步：构建与验收（必须实际执行）】
1. 运行 `node scripts/validate-lessons.mjs` 与 `npx tsc --noEmit` 确认 0 错误。
2. 逐项核对教学文字、公式/史实与交互图形 100% 一致。
3. 运行 `node scripts/build-offline.mjs`（或 `node offline.mjs --first`）生成离线单文件 HTML，并用 `smoke-test.mjs` / Playwright 在 390×844 与 1366×844 下断网验证：0 报错、0 外网请求、四步/互动图/全屏缩放/自测反馈与 JSON 进度导入导出正常。
完成后向我汇报修改文件清单与验收结果。
```

---

### 模板 B：整科批量改造提示词（跑通 1 节课后再用）

```markdown
我们已验证单节小课可正常运行。现在请基于我分批提供的【学科名称】资料，把该项目改造成独立的【新应用名，如：拾阶历史】离线学习网页。

【改造规范】
1. 品牌与阶段改造：
   - 修改 `index.html` 标题、`src/Trial.tsx` 品牌名/副标题/搜索提示词/阶段引导语。
   - 按本学科特点定义 `src/Focus.tsx` 的 `bands`（如 5 段或 3~4 段），并同步更新 `src/catalogData.ts` 的 `groups`、`paths`、`hotKeys`、`aliases` 与 `src/Trial.tsx` 的默认起点 `pick` 以及阶段数组边界保护（防止 localStorage 残留旧阶段越界）。
   - 修改 `src/storage.ts` 中的 `scope.subject` 与 `scope.course` 为本学科专属标识，自动隔离 `localStorage`、IndexedDB 与 `<BackupPanel/>` JSON 备份，防止与原版拾阶数学及其他学科串档。
   - 按需在 `src/mascotConfig.ts` 集中调整本学科助教角色、引导语与阶段提示。
2. 内容录入规则：
   - 每批只新增我当前提供的 3～5 个知识点到 `src/foundations/`，全部使用唯一英文 ID 并立刻注册到 `src/catalogData.ts` 的 `groups`。
   - 语言面向自学高中生：每段 2～4 句大白话，不照搬大段教材原文；所有历史/政治/地理史料、术语、年份与真题结论严格忠于我提供的资料，禁止虚构真题题号或史实。
   - 每节课配 1 个轻量可交互 SVG 图示（时间轴/因果链/对比表/机理图）与 1 张 `ExamWalkthrough` 真题卡。
   - 文科选择题统一 4 个选项且每项给明确错因反馈；若无合适数值复习题，保持安全跳过不强造数字题。
3. 验收要求：
   - 每录入完一批，必须执行 `tsc --noEmit` + `node offline.mjs --first` + 无头浏览器断网冒烟测试（检查 0 报错、本批所有新 ID 可打开、四步可切、自测不崩），通过后再通知我提供下一批资料。
```

---

## 七、完整跨学科复刻示例（物理 + 历史，含离线 HTML 成品）

在 v2027.4.0 中，我们已在 `examples/` 目录内提供**两套完整跑通的理科与文科复刻参考案例**（均基于新版工程实际构建并通过 390×844 与 1366×844 断网实测）：

1. **理科标杆：[物理 · 牛顿第二定律](../examples/physics-newton2/)**
   - 包含精炼输入资料 `source-material.md`、结构化样本 `lesson-sample.json`、完整源码修改示范 `source-edits.md` 与可直接断网双击打开的 [demo-physics-newton2.html](../examples/physics-newton2/demo-physics-newton2.html)；
   - 完整示范：滑块受力与撤力瞬间互动实验、自测 `figures.stem / helper / solution` 防泄密三槽位、`recallData.ts` 第 4 项 5 轮参数联动图、`<Enlarge>` 全屏缩放、`<Citation>` 来源标注、`mascotConfig.ts` 助教配置与 `physics / newton2-demo` 作用域进度隔离。
2. **文科标杆：[历史 · 商鞅变法](../examples/history-shangyang/)**
   - 包含精炼输入资料 `source-material.md`、结构化样本 `lesson-sample.json`、完整文科源码修改示范 `source-edits.md` 与可直接断网双击打开的 [demo-history-shangyang.html](../examples/history-shangyang/demo-history-shangyang.html)；
   - 完整示范：时间轴/因果链/分封与县制对比交互（不套任何数学坐标/滑块）、4 选 1 辨析与 `figures.helper / solution`、安全跳过数学换数复习（`hasRecall === false`）、`<Enlarge>` 全屏阅读、`<Citation>` 来源标注与 `history / shangyang-demo` 作用域进度隔离。

> 历史早期首轮摸底实测（含首次抓到开源克隆 `offline.mjs` `</body>` 替换顺序白屏缺陷并完成 5 处解耦验证）已全部沉淀并合入当前主仓，详见 [compatibility-patches.md](./compatibility-patches.md)。

---

## 八、零基础用户高频 FAQ

1. **Q：我不会写代码，怎么把这些文件交给 AI 改？**
   - 把下载解压后的源码文件夹用支持读写本地文件的 AI 工具（如 Antigravity / Claude Code / Codex / Cursor / Orca）打开，先把你整理好的 1 节资料粘贴进上面的 **模板 A 提示词**，发给 AI 即可。
2. **Q：我只是想先做一个学科的网页给同学用，一定要打包成 APK 吗？**
   - 不一定。运行 `node offline.mjs --first` 生成的单个 `.html` 文件本身就能直接离线用，也可以直接传到 GitHub Pages 生成在线链接。等全部知识点都验收稳定后，再按 `android-app/APK更新与打包说明.md` 一步封成 APK 最省事。
3. **Q：为什么我改完新课重新打开 HTML，页面还是停留在以前那个数学页面或报错？**
   - 请确认是否已修改 `src/storage.ts` 中的 `scope.subject` 与 `scope.course`。改用新学科独立作用域后，`localStorage` 与 IndexedDB 会自动完全隔离，不再读取旧数学缓存。
4. **Q：我能顺手把不用的数学文件全删掉减小文件体积吗？**
   - **新手前期千万别急着大删！** 像 `research/reuse/` 被 `Trial.tsx` 静态导入，乱删会直接编译失败。等你的新学科全部知识点跑稳后，再专门让 AI 做一次“移除未引用数学模块 + 清理 `Trial.tsx` 静态导入”的瘦身步骤，把单文件体积压到 1～2 MB 以内。
5. **Q：除了直接改当前 React 源码，有没有更适合零基础用户批量做新学科的路线？**
   - 如果未来希望完全不碰前端 TypeScript 代码，可采用**“数据（JSON 课程包）与渲染器分离”**的模板工坊路线（例如配合配套的 `shijie-content-studio` Skill 工作流，只需按 Schema 编写 `pack.json` 并一键编译离线 HTML）。需注意：将此类 JSON 工坊用于历史、政治等文科时，记得扩展文科专属交互组件（如时间轴 `timeline`、因果/主体切换卡片 `stageCards`），并跳过数理专用的 SymPy 验算步骤。

## 2027.5 工程入口

路线 A 的内容配置由 `src/catalogData.ts` 登记课程、阶段、推荐组与搜索词，`src/foundations/` 按五个难度存放基础课，`src/recall/` 按学科模块存放换数工厂。保留其入口 `src/foundations.ts` 和 `src/recallData.ts`。题图按集合与代数、函数、几何、概率模块放在 `src/quizFigures/`，由 `src/QuizFigures.tsx` 分发。变更题库或目录后运行 `npm run curriculum`，复核 `curriculum/` 中的课程清单，另执行 `node skills/shijie-content-studio/scripts/validate-lessons.mjs`。换用另一学科时需同步调整数学专用的课程清单与独立验算规则。

`node offline.mjs --first` 生成独立 HTML，`npm run build:pages` 生成 `web/` 下 Pages 与 PWA。跨学科示例继续保留单文件，并复制到 `web/demos/<示例名>/index.html`。
