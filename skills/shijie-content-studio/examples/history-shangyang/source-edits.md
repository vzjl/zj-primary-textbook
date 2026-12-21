# 历史《商鞅变法》源码修改示例（基于拾阶 v2027.3.0）

本文件展示如何将 [source-material.md](./source-material.md) 按**路线 A** 改造成一套纯正的文科离线互动课，重点示范：**文科专属交互（时间轴/因果链/制度对比）、防强套数学模板、安全跳过数值复习、独立作用域进度隔离**。可直接打开同目录的 [demo-history-shangyang.html](./demo-history-shangyang.html) 查看实际效果。

---

## 1. 学科进度隔离：`src/storage.ts`

```ts
// src/storage.ts（与 math/anhui-2027、physics/newton2-demo 完全隔离）
export const scope = { subject: 'history', course: 'shangyang-demo' }
const original = scope.subject === 'math' && scope.course === 'anhui-2027'
const prefix = original ? '' : 'shijie/' + encodeURIComponent(scope.subject) + '/' + encodeURIComponent(scope.course) + '/'
export const database = original ? 'shijie-math' : prefix + 'progress'
export const storage = {
  getItem: (key: string) => localStorage.getItem(prefix + key),
  setItem: (key: string, value: string) => localStorage.setItem(prefix + key, value),
  removeItem: (key: string) => localStorage.removeItem(prefix + key)
}
```

---

## 2. 文科专属交互图（绝不套数学坐标/滑块）：`src/BasicVisual.tsx`

历史课的核心认知动作是**定位时空坐标、梳理事物因果、对比制度异同**，因此使用 4 个按钮切换的「时间轴 + 因果卡 + 制度对比 SVG」，由 `Foundation.tsx` 自动用 `<Enlarge>` 包裹支持手机端全屏放大与状态保留：

```tsx
// src/BasicVisual.tsx（核心片段）
export function BasicVisual({ id }: { id: string }) {
  const [tab, setTab] = useState(0)
  if (id !== 'shangyang') return null

  return (
    <div className="tryit">
      <b>点击切换历史时间轴与制度对比（文科专属交互）</b>
      <div className="tools">
        <button type="button" aria-pressed={tab === 0} onClick={() => setTab(0)}>① 变法背景</button>
        <button type="button" aria-pressed={tab === 1} onClick={() => setTab(1)}>② 核心措施</button>
        <button type="button" aria-pressed={tab === 2} onClick={() => setTab(2)}>③ 影响与局限</button>
        <button type="button" aria-pressed={tab === 3} onClick={() => setTab(3)}>④ 分封 vs 县制</button>
      </div>
      <svg viewBox="0 0 320 186" className="mini" role="img" aria-label="商鞅变法时间轴与制度对比图">
        {/* 顶部三节点时间轴（前356前 → 前356/350 → 变法之后）+ 根据 tab 切换对应卡片 */}
      </svg>
    </div>
  )
}
```

---

## 3. 自测题按需配图（仅配 `helper` 与 `solution`，防泄密）：`src/HistoryFigures.tsx`

不是每道文科选择题都必须配 `stem` 图：本题题干本身文字清晰，强加装饰图反而干扰阅读。这里只配置：
- **`helper`（按需展开）**：拆解“分异”“倍其赋”“县制”等古文关键词，帮助审题但不透露答案；
- **`solution`（作答后挂载）**：画出“强制分家 + 普遍推县制 → 强化基层人口控制与赋税征收”的因果汇合图。

```tsx
// src/HistoryFigures.tsx（核心片段）
export function ShangyangHelperFigure() {
  const [part, setPart] = useState(0)
  return (
    <div className="tryit">
      <b>审题辅助：拆开题干里两项措施各自在做什么</b>
      <div className="tools">
        <button type="button" aria-pressed={part === 0} onClick={() => setPart(0)}>① 拆“民有二男以上不分异者，倍其赋”</button>
        <button type="button" aria-pressed={part === 1} onClick={() => setPart(1)}>② 拆“普遍推行县制”</button>
      </div>
      {/* 仅解释古文词义，不提前写出正确选项 */}
    </div>
  )
}

export function ShangyangSolutionFigure() {
  return (
    <svg viewBox="0 0 320 138" className="mini" role="img" aria-label="分异令与县制共同目的因果图">
      {/* 作答后展示两项举措共同汇向：强化国家对基层人口的控制与赋税征收 */}
    </svg>
  )
}
```

---

## 4. 4 选 1 辨析题与来源标注：`src/foundations.ts`

```ts
// src/foundations.ts 中新增 shangyang 条目
shangyang: {
  stage: 0,
  name: '商鞅变法 · 秦国为何能由弱转强',
  aim: '用时间轴与因果链梳理背景、经济/军事/政治举措及官僚政治转型。',
  book: '普通高中历史 · 中外历史纲要（上）· 第 2 课',
  exam: '高频材料母题 · 《史记·商君列传》与社会结构转型',
  source: { title: '普通高中教科书·中外历史纲要（上）', chapter: '第一单元 第 2 课 诸侯纷争与变法运动', page: 11 },
  questionSource: { title: '商鞅变法基层治理综合辨析示例', chapter: '史料实证与历史解释' },
  solutionSource: { title: '解析要点（小农家庭与县制联动逻辑）' },
  figures: {
    helper: { kind: 'component', render: ShangyangHelperFigure },
    solution: { kind: 'component', render: ShangyangSolutionFigure }
  },
  intro: '公元前 356 年，秦国地处西陲、国力落后。秦孝公起用商鞅，通过两次变法（前 356 年、前 350 年），把秦国改造成高效运转的“农战机器”。',
  why: '根本原因是铁犁牛耕推广、井田制瓦解、土地私有制萌芽；直接背景是战国兼并战争加剧，急需富国强兵。',
  rule: '三线记忆法：① 经济富国（废井田开阡陌、重农抑商、统一度量衡）；② 军事强兵（奖励军功、按功授爵）；③ 政治集权（普遍推县制、强制小家庭分异、什伍连坐）。',
  ask: '史料：“宗室非有军功论，不得为属籍……有功者显荣，无功者虽富无所芬华。”（《史记·商君列传》）概括商鞅变法在社会结构上的核心变化，并说明其对秦国政治体制的作用。',
  hints: [
    '先抓关键词：“宗室”指旧贵族，“非有军功论，不得为属籍”说明血缘出身不再自动保特权。',
    '对应社会结构变化：打破世卿世禄制，建立以军功为标准的晋升机制。',
    '上升到政治体制作用：打击旧贵族特权，强化君主集权与军队战斗力，推动贵族政治转向官僚政治。'
  ],
  result: '打破世卿世禄制，确立军功授爵晋升机制；打击旧贵族特权，强化君主集权，推动奴隶主贵族政治向官僚政治转型。',
  test: '商鞅推行“民有二男以上不分异者，倍其赋”与普遍推行县制，这两项措施的共同目的是？',
  options: [
    '扩大工商业规模，促进城市商品经济繁荣',
    '恢复西周分封制，安抚旧贵族阶层利益',
    '强化国家对基层人口的控制与赋税征收',
    '减轻农民赋税徭役负担，缓和社会矛盾'
  ],
  correct: 2,
  feedback: [
    '与史实相反：商鞅推行重农抑商，分异令是为扩大编户小农与税源。',
    '制度方向相反：普遍推县制正是为了取代分封制、削弱旧贵族领地特权。',
    '完全正确！强制分家增加编户小农、推行县制由君主直任官吏，共同强化国家对基层人口与赋税的直接控制。',
    '与“倍其赋”不符：该措施以加倍征税倒逼分家，并非减负。'
  ],
  back: '',
  next: ''
}
```

---

## 5. 不强造数学换数复习题：`src/recallData.ts`

```ts
// src/recallData.ts（文科默认留空，由 Foundation.tsx 中的 hasRecall(id) 安全跳过）
export function hasRecall(_id: string) { return false }
export function recall(_id: string, _round: number) { return undefined }
export function numeric(s: string) { return Number(s) }
```

> **提示**：如历史课程确有关键年份记忆需求（如“商鞅第一次变法始于公元前哪一年？填 356”），也可按需在 `recallData.ts` 填入对应条目；但**绝不要为了填满模板而把文科硬改成计算题**。

---

## 6. 文科助教配置化与轻量化瘦身提示

1. **`src/mascotConfig.ts`**：通过 `byLesson: { shangyang: 'hakimi' }` 与 `hintLead: '史料线索：'` 快速切换文科语境，无需改业务组件。
2. **轻量化瘦身**：文科课程如果不含数学公式，最终独立打包时可移除未使用的 KaTeX 数学字体与 Three.js / JSXGraph 模块，单文件离线 HTML 可压缩至约 **400 KB**（参考同目录 [demo-history-shangyang.html](./demo-history-shangyang.html)）。
3. **单 `$` 保护**：若历史/政治/地理课程保留 `src/ui.tsx` 的 KaTeX 渲染器，主仓已内置 `parts.length % 2 === 0` 保护，出现单个 `$`（如近代经济史中的 `$500亿`）会自动按纯文本显示。
