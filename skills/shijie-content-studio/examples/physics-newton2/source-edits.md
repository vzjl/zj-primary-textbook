# 物理《牛顿第二定律》源码修改示例（基于拾阶 v2027.3.0）

本文件展示如何将 [source-material.md](./source-material.md) 按**路线 A** 接入《拾阶》工程，同时完整示范 **v2027.3.0** 新增的 5 项通用教学能力。可直接打开同目录的 [demo-physics-newton2.html](./demo-physics-newton2.html) 查看实际构建效果。

---

## 1. 学科进度隔离：`src/storage.ts`

只需修改 `scope.subject` 与 `scope.course`，全站 `localStorage` 前缀、IndexedDB 数据库名与 JSON 备份校验都会自动切换到独立空间，与原数学课程（`math / anhui-2027`）完全隔离：

```ts
// src/storage.ts
export const scope = { subject: 'physics', course: 'newton2-demo' }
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

## 2. 自测独立图形与换数联动图：`src/PhysicsFigures.tsx`

对应 `src/Visual.tsx` 的 `QuestionFigures = { stem?: FigureSpec; helper?: FigureSpec; solution?: FigureSpec }`：
- **`stem`**：使用本地内嵌 `data:image/svg+xml`（`kind: 'image'`），仅画滑块受力情景，绝不提前标注答案；
- **`helper`**：使用 React 互动组件（`kind: 'component'`），学生点击「展开辅助图」后再呈现，供切换核对概念关系；
- **`solution`**：仅在学生首次有效提交答案后挂载（由 `QuestionArt` 自动控制 `answered && solution`）；
- **换数联动工厂函数**：接收当轮精确参数 `(F1, F2, m, a)`，供 `recallData.ts` 第 4 项绑定。

```tsx
// src/PhysicsFigures.tsx（核心片段）
import { useState } from 'react'

const stemSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 118">
  <rect width="320" height="118" rx="12" fill="#f4f8fb"/>
  <line x1="24" y1="88" x2="296" y2="88" stroke="#6f8794" stroke-width="2.5"/>
  <rect x="122" y="42" width="76" height="44" rx="8" fill="#dcece6" stroke="#14785f" stroke-width="2"/>
  <text x="160" y="69" text-anchor="middle" font-size="14" font-weight="700" fill="#154d41">滑块 m</text>
  <line x1="198" y1="64" x2="268" y2="64" stroke="#be5618" stroke-width="3"/>
  <polygon points="274,64 262,58 262,70" fill="#be5618"/>
  <text x="236" y="54" text-anchor="middle" font-size="12" font-weight="600" fill="#be5618">外力 F₁</text>
  <line x1="122" y1="64" x2="66" y2="64" stroke="#435db7" stroke-width="3"/>
  <polygon points="60,64 72,58 72,70" fill="#435db7"/>
  <text x="92" y="54" text-anchor="middle" font-size="12" font-weight="600" fill="#435db7">阻力 F₂</text>
  <text x="160" y="25" text-anchor="middle" font-size="12" fill="#2c4b57">光滑水平面：合外力与加速度、速度分别是什么关系？</text>
</svg>`

export const newtonStemDataUri = 'data:image/svg+xml;utf8,' + encodeURIComponent(stemSvg)

export function NewtonHelperFigure() {
  const [tab, setTab] = useState(0)
  return (
    <div className="tryit">
      <b>自测思路辅助：点选你想核对的物理量关系</b>
      <div className="tools">
        <button type="button" aria-pressed={tab === 0} onClick={() => setTab(0)}>合外力 vs 加速度</button>
        <button type="button" aria-pressed={tab === 1} onClick={() => setTab(1)}>加速度 vs 速度</button>
        <button type="button" aria-pressed={tab === 2} onClick={() => setTab(2)}>质量 m 的属性</button>
      </div>
      {/* 根据 tab 切换提示 SVG，不直接透露正确选项 */}
    </div>
  )
}

export function makeRecallForceHelper(F1: number, F2: number, m: number) {
  return function RecallForceHelperBound() {
    return (
      <svg viewBox="0 0 320 112" className="mini" role="img" aria-label={`质量 ${m} kg，向右 ${F1} N，向左 ${F2} N`}>
        <rect x="6" y="6" width="308" height="100" rx="10" fill="#f7fafc" stroke="#d4e2e8" />
        <text x="160" y="25" textAnchor="middle" fontSize="12" fill="#2c4b57">先求 F合 = {F1} − {F2}，再除以质量 {m} kg（a = ?）</text>
      </svg>
    )
  }
}

export function makeRecallForceSolution(F1: number, F2: number, m: number, a: number) {
  return function RecallForceSolutionBound() {
    const net = F1 - F2
    return (
      <svg viewBox="0 0 320 120" className="mini" role="img" aria-label={`合外力 ${net} N，加速度 ${a} m/s² 解析图`}>
        <rect x="6" y="6" width="308" height="108" rx="10" fill="#f4faf7" stroke="#c3dfd3" />
        <text x="160" y="42" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#14785f">第 1 步：F合 = {F1} − {F2} = {net} N</text>
        <text x="160" y="84" textAnchor="middle" fontSize="13" fontWeight="700" fill="#be5618">第 2 步：a = {net} ÷ {m} = {a} m/s²</text>
      </svg>
    )
  }
}
```

---

## 3. 课程内容、来源标注与自测三槽位配图：`src/foundations.ts`

```ts
// src/foundations.ts 中新增 newton2 条目
newton2: {
  stage: 0,
  name: '牛顿第二定律 · 合外力如何决定加速度',
  aim: '抓住同向性、瞬时性与矢量合成，用 $F_{\\text{合}} = ma$ 稳算加速度。',
  book: '普通高中物理 · 必修第一册 · 第四章第 2 节',
  exam: '力学高频母题 · 受力合成与撤力瞬间突变',
  // 可选来源标注（由 src/Visual.tsx 的 <Citation> 自动渲染）
  source: { title: '普通高中教科书·物理 必修第一册', chapter: '第四章 第 2 节 牛顿第二定律', page: 89 },
  questionSource: { title: '牛顿第二定律概念辨析示例题', chapter: '矢量同向性与瞬时性' },
  solutionSource: { title: '解析要点（合外力、加速度与速度的区分）' },
  // 自测题独立图形（默认不回退到讲解图）
  figures: {
    stem: { kind: 'image', src: newtonStemDataUri, alt: '光滑水平面滑块受力示意图（未标注加速度答案）' },
    helper: { kind: 'component', render: NewtonHelperFigure },
    solution: { kind: 'component', render: NewtonSolutionFigure }
  },
  intro: '推一辆空购物车和推一辆装满水的购物车，用同样大的力，哪辆提速更快？空车质量 $m$ 更小，所以加速度 $a$ 更大。',
  why: '物体往往同时受多个力，真正改变速度的是所有外力的矢量和 $F_{\\text{合}}$。加速度方向永远与 $F_{\\text{合}}$ 一致，力一变加速度立刻变，但速度 $v$ 不会瞬间跳变。',
  rule: '国际单位制下：$F_{\\text{合}} = ma$（$a = \\frac{F_{\\text{合}}}{m}$）。三条铁律：① 同向性；② 瞬时性；③ 质量 $m$ 是固有属性。',
  ask: '光滑水平面上静止放置一质量 $m = 2\\text{ kg}$ 的滑块，受水平向右拉力 $F_1 = 10\\text{ N}$ 与水平向左阻力 $F_2 = 4\\text{ N}$。求滑块加速度；若 2 秒后撤去 $F_1$，撤去瞬间加速度大小是多少？',
  hints: [
    '第一步先求矢量合外力：$F_{\\text{合}} = F_1 - F_2 = 10 - 4 = 6\\text{ N}$。',
    '第二步代入 $a = F_{\\text{合}} / m = 6 / 2 = 3\\text{ m/s}^2$（水平向右）。',
    '第三步抓瞬时性：撤去 $F_1$ 瞬间只剩向左阻力 $F_2 = 4\\text{ N}$，故 $a_2 = 4 / 2 = 2\\text{ m/s}^2$（水平向左）。'
  ],
  result: '加速阶段：$a = 3\\text{ m/s}^2$（水平向右）；撤去 $F_1$ 瞬间：$a_2 = 2\\text{ m/s}^2$（水平向左）。',
  test: '关于牛顿第二定律 $F_{\\text{合}} = ma$，下列说法正确的是？',
  options: [
    '物体所受合外力越大，物体的速度一定越大',
    '物体的合外力突然减小，物体的速度一定立即减小',
    '物体的加速度方向始终与所受合外力的方向相同',
    '由 $m = F_{\\text{合}}/a$ 可知，质量与合外力成正比、与加速度成反比'
  ],
  correct: 2,
  feedback: [
    '合外力大只说明加速度大，刚启动瞬间速度仍可能是 0。',
    '只要合外力仍与速度同向，合外力减小时物体仍在继续加速，只是增速变慢。',
    '完全正确！矢量式 $F_{\\text{合}} = ma$ 中 $m>0$，故加速度方向永远与合外力方向一致。',
    '质量 $m$ 是物体本身的固有属性，$m = F_{\\text{合}}/a$ 只是计算式而不是决定式。'
  ],
  back: '',
  next: ''
}
```

---

## 4. 换数复习第 4 项传当轮参数：`src/recallData.ts`

```ts
// src/recallData.ts 中新增 newton2
const m = [2, 3, 4, 5, 2][t]
const F2 = [4, 3, 8, 5, 6][t]
const a = [3, 4, 3, 2, 5][t]
const F1 = F2 + m * a

newton2: [
  `光滑水平面上质量 m = ${m} kg 的滑块，受水平向右拉力 F₁ = ${F1} N 与水平向左阻力 F₂ = ${F2} N。求加速度大小（单位 m/s²，只填数字）。`,
  a,
  `先求合外力 F合 = ${F1} − ${F2} = ${F1 - F2} N，再代入 a = F合 / m = ${F1 - F2} ÷ ${m} = ${a} m/s²。`,
  {
    questionSource: { title: '牛顿第二定律换数复习题', chapter: `第 ${t + 1} 组参数` },
    solutionSource: { title: '矢量合成与 F合 = ma 算式复核' },
    figures: {
      helper: { kind: 'component', render: makeRecallForceHelper(F1, F2, m) },
      solution: { kind: 'component', render: makeRecallForceSolution(F1, F2, m, a) }
    }
  }
]
```

---

## 5. 互动受力滑块实验与移动端全屏：`src/BasicVisual.tsx`

`Foundation.tsx` 已自动用 `<Enlarge><BasicVisual id={id}/></Enlarge>` 包裹互动图，因此在 `BasicVisual.tsx` 中只需专注编写响应式 SVG（`viewBox="0 0 320 184"`）与 `<input type="range">` 滑块（`visual.css` 已对 `input[type=range]` 设置 `touch-action: pan-y` 防竖滑冲突）；全屏放大与退出时 React 保持同一组件实例挂载，滑块数值与「撤去 F₁ 瞬间」状态不会丢失。

---

## 6. 可选助教角色配置化：`src/mascotConfig.ts`

无需改任何业务组件，只需修改 `src/mascotConfig.ts` 中的 `personas`、`byLesson`、`byStage` 与 `stageHints`：

```ts
// src/mascotConfig.ts（节选）
export const byLesson: Record<string, PersonaId> = {
  newton2: 'claude'
}
export const stageHints = [
  '先画清滑块受到的每一个力，找准合外力方向，再代入 F合 = ma。',
  '把多力合成与运动学过程拆成前后两段，抓紧瞬时突变点。',
  '综合受力与临界状态分析，先列方程再判断方向。'
]
```

---

## 7. 目录挂载与本地进度备份：`src/Trial.tsx`

1. 在 `groups[0]` 登记 `'newton2'`，并补充 `aliases.newton2`、`hotKeys` 与默认 `pick`；
2. 保留目录底部的 `<BackupPanel/>`，学生即可离线导出/恢复本物理课程的 JSON 进度（自动写入 `subject: "physics", course: "newton2-demo"`）。
