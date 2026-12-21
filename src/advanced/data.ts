import type { Quiz } from '../course'
export const units = [
  ['诊断', '课前诊断', '找出值得先练的地方'],
  ['L0', '前置补给', '四项基础，按需选学'],
  ['L1', '发现换元', '预测与双图实验'],
  ['L2', '分步训练', '例题与同类变式'],
  ['L3', '独立测试', '纸笔作答与迁移'],
  ['复习', '延迟复习', '隔天再试一次'],
] as const
export type Skill = {
  id: string
  title: string
  question: string
  options: string[]
  answer: number
  reason: string
  lesson: string
  example: string
  quiz: Quiz
}
export const skills: Skill[] = [
  {
    id: 'EXP.01',
    title: '指数运算',
    question: '对任意实数 $u$，$9^u$ 与哪一个式子始终相等？',
    options: ['$2·3^u$', '$(3^u)^2$', '$3^{u+2}$'],
    answer: 1,
    reason: '9 是 3 的平方。幂再乘方时，两个指数相乘。',
    lesson:
      '底数是重复相乘的数。比如 3 的二次方就是 3 乘 3。把一个幂再乘方，底数不变，两个指数相乘。正底数时，这也适用于实数指数。',
    example: '(3^2)^u=3^{2u}=(3^u)^2',
    quiz: {
      kind: 'number',
      prompt: '$16^x=(2^x)^n$ 对任意实数 x 成立。正整数 n 是几？',
      answer: 4,
      hints: ['先把 16 写成 2 的幂。', '2 连乘几次是 16？'],
      why: '$16^x=(2^4)^x=2^{4x}$。',
      check: {
        prompt: '$2^3$ 表示哪种计算？',
        options: ['2 × 3', '2 × 2 × 2'],
        right: 1,
        explain: '右上角的 3 说明有三个 2 相乘。',
        review: 'EXP.01',
      },
    },
  },
  {
    id: 'QUAD.01',
    title: '二次函数',
    question: '函数 $y=(u-3)^2+2$ 在实数范围内的最小值是多少？',
    options: ['$3$', '$-3$', '$2$'],
    answer: 2,
    reason: '平方至少是 0，u 等于 3 时取到最小值 2。',
    lesson:
      '任何实数的平方都不会是负数。观察开口向上的抛物线，最低点就是顶点。让括号里的数变成 0，就能找到下面这个函数的最低点。',
    example: '(u-3)^2+2\\ge 2',
    quiz: {
      kind: 'number',
      prompt: '$y=(u-4)^2+1$ 取最小值时，u 是多少？',
      answer: 4,
      hints: ['这次求的是输入，不是最低的高度。', '让 u 减去 4 等于 0。'],
      why: '输入 4 时，平方项为 0，输出为 1。',
      check: {
        prompt: '一个实数平方后的最小值是多少？',
        options: ['0', '1'],
        right: 0,
        explain: '0 的平方就是 0。',
        review: 'QUAD.01',
      },
    },
  },
  {
    id: 'EXP.02',
    title: '函数单调性',
    question: '已知 $(1/2)^u>(1/2)^3$，那么 u 满足什么条件？',
    options: ['$u<3$', '$u>3$', '$u=3$'],
    answer: 0,
    reason: '底数在 0 和 1 之间。指数越大，幂越小。',
    lesson:
      '输入变大，输出一直变大，叫递增。输出一直变小，叫递减。指数函数的输出恒为正。底数大于 1 时递增，底数在 0 和 1 之间时递减。',
    example: '2^0<2^1<2^2,\\quad (\\tfrac12)^0>(\\tfrac12)^1',
    quiz: {
      kind: 'single',
      prompt: '如果 $2^x\\le 4$，x 的范围是什么？',
      options: ['$x\\le 2$', '$x\\ge 2$', '$0<x\\le 2$'],
      answer: [0],
      hints: ['4 可以写成 2 的平方。', '负指数也能算，例如 2 的负一次方是二分之一。'],
      why: '底数 2 大于 1，比较指数时方向不变。',
      check: {
        prompt: '当 x 从 1 变到 2，$2^x$ 怎样变化？',
        options: ['从 2 变到 4', '从 2 变到 1'],
        right: 0,
        explain: '指数每加 1，就再乘以 2。',
        review: 'EXP.02',
      },
    },
  },
  {
    id: 'INEQ.01',
    title: '二次不等式',
    question: '哪些实数满足 $(u-1)(u-4)\\ge 0$？',
    options: ['$[1,4]$', '$(-\\infty,1)\\cup(4,+\\infty)$', '$(-\\infty,1]\\cup[4,+\\infty)$'],
    answer: 2,
    reason: '两个因式同号时乘积为正。等号允许取两个零点。',
    lesson:
      '使函数值为 0 的输入叫零点。下面乘积的两个零点是 1、4。中间取 2，两因式一正一负。左边取 0，两个都负。右边取 5，两个都正。方括号表示包含端点，圆括号表示不含，∪ 表示两段都收下。',
    example: '(u-1)(u-4)\\le0\\iff 1\\le u\\le4',
    quiz: {
      kind: 'single',
      prompt: '$(u-2)(u-5)<0$ 的解集是哪一段？',
      options: ['$[2,5]$', '$(2,5)$', '$(5,+\\infty)$'],
      answer: [1],
      hints: ['在哪里两个因式异号？', '小于 0 不包括等于 0。'],
      why: '只保留两个零点之间，两个端点都不取。',
      check: {
        prompt: '负数乘正数的结果是什么？',
        options: ['负数', '正数'],
        right: 0,
        explain: '一正一负相乘得到负数。',
        review: 'INEQ.01',
      },
    },
  },
]
export const knowledge = [
  ...skills.map((s, i) => ({
    id: s.id,
    name: s.title,
    requires: [[], [], ['EXP.01'], ['QUAD.01']][i],
    sources: [
      ['T1:114', 'S1:28'],
      ['T1:57-58', 'T1:82-83'],
      ['T1:123', 'G1:92', 'S1:28'],
      ['T1:57-58', 'S1:25'],
    ][i],
    types: ['诊断', '补练'],
  })),
  {
    id: 'SET.01',
    name: '区间的交与并',
    requires: [],
    sources: ['T1:16-17', 'S1:25'],
    types: ['区间运算'],
  },
  {
    id: 'FN.01',
    name: '定义域、值域与原像',
    requires: ['SET.01'],
    sources: ['T1:68'],
    types: ['目标范围'],
  },
  {
    id: 'SUB.01',
    name: '识别重复底数与整体代换',
    requires: ['EXP.01', 'QUAD.01', 'FN.01'],
    sources: ['T1:114', 'G1:92', 'P02:4'],
    types: ['幂的改写', '换元动机'],
  },
  {
    id: 'SUB.02',
    name: '限制新变量并取交集',
    requires: ['SUB.01', 'EXP.02', 'INEQ.01', 'SET.01'],
    sources: ['T1:58', 'T1:123', 'P02:4'],
    types: ['双边不等式'],
  },
  {
    id: 'SUB.03',
    name: '用单调性回代、迁移',
    requires: ['SUB.02'],
    sources: ['T1:123', 'E24:6', 'P04:例3'],
    types: ['递增回代', '递减迁移', '延迟提取'],
  },
]
export const original = '4^x-3\\cdot 2^x+3'
export type Model = {
  id: string
  name: string
  formula: string
  base: number
  a: number
  b: number
  c: number
  low: number
  high: number
  roots: number[]
  bound: number[]
  answer: string
  proof: string[]
}
export const models: Model[] = [
  {
    id: 'main',
    name: '练习册例题',
    formula: original,
    base: 2,
    a: 1,
    b: -3,
    c: 3,
    low: 1,
    high: 7,
    roots: [1, 2],
    bound: [-1, 4],
    answer: '(-∞,0]∪[1,2]',
    proof: [
      '下界给出 $(t-1)(t-2)\\ge0$。',
      '上界给出 $(t+1)(t-4)\\le0$。',
      '结合 $t>0$ 得 $(0,1]\\cup[2,4]$。',
    ],
  },
  {
    id: 'practice',
    name: '同类变式',
    formula: '4^x-6\\cdot 2^x+9',
    base: 2,
    a: 1,
    b: -6,
    c: 9,
    low: 1,
    high: 25,
    roots: [2, 4],
    bound: [-2, 8],
    answer: '(-∞,1]∪[2,3]',
    proof: [
      '换元后得到 $(t-3)^2$。',
      '两条边界分别给出 2、4 和 −2、8。',
      '取交集后得到 $(0,2]\\cup[4,8]$。',
    ],
  },
  {
    id: 'paper',
    name: '独立填空',
    formula: '4^x-5\\cdot 2^x+4',
    base: 2,
    a: 1,
    b: -5,
    c: 4,
    low: 0,
    high: 28,
    roots: [1, 4],
    bound: [-3, 8],
    answer: '(-∞,0]∪[2,3]',
    proof: [
      '$t=2^x>0$，原式变成 $t^2-5t+4$。',
      '下界要求 $(t-1)(t-4)\\ge0$。',
      '上界要求 $(t+3)(t-8)\\le0$。',
      '交集是 $(0,1]\\cup[4,8]$。底数大于 1，回代方向不变。',
    ],
  },
  {
    id: 'transfer',
    name: '迁移解答',
    formula: '(\\tfrac19)^x-4(\\tfrac13)^x+4',
    base: 1 / 3,
    a: 1,
    b: -4,
    c: 4,
    low: 1,
    high: 49,
    roots: [1, 3],
    bound: [-5, 9],
    answer: '[-2,-1]∪[0,+∞)',
    proof: [
      '令 $t=(1/3)^x>0$，原式是 $(t-2)^2$。',
      '由 $(t-1)(t-3)\\ge0$ 和 $(t+5)(t-9)\\le0$，得 $(0,1]\\cup[3,9]$。',
      '底数小于 1，回代时大小关系反向。3 和 9 对应 −1 和 −2。',
    ],
  },
  {
    id: 'recall',
    name: '隔日复习',
    formula: '2\\cdot4^x-5\\cdot2^x+2',
    base: 2,
    a: 2,
    b: -5,
    c: 2,
    low: 0,
    high: 14,
    roots: [0.5, 2],
    bound: [-1.5, 4],
    answer: '(-∞,-1]∪[1,2]',
    proof: [
      '$t=2^x>0$，得到 $2t^2-5t+2$。',
      '下界是 $(2t-1)(t-2)\\ge0$，上界是 $(2t+3)(t-4)\\le0$。',
      '交集是 $(0,1/2]\\cup[2,4]$。注意二分之一对应负指数 −1。',
    ],
  },
]
export const problem = (m: Model) => m.low + '\\le ' + m.formula + '\\le ' + m.high
export type Challenge = {
  id: string
  title: string
  prompt: string
  options?: string[]
  answer: string
  kind: 'pair' | 'set' | 'single' | 'number'
  hints: string[]
  why: string
  skill: number
  errors?: Record<string, string>
}
export function sequence(m: Model): Challenge[] {
  const main = m.id === 'main'
  const [p, q] = m.roots,
    [u, v] = m.bound
  const expression = main ? 't^2-3t+3' : 't^2-6t+9'
  const interval = '(0,' + p + ']∪[' + q + ',' + v + ']'
  return [
    {
      id: 'rewrite',
      title: '把指数式写成二次式',
      kind: 'number',
      prompt: '取 $t=2^x$，原式可写成 $t^2+bt+' + m.c + '$。填写带正负号的 b。',
      answer: String(m.b),
      hints: ['把每一个 2 的 x 次方换成 t。', '看原式第二项前的符号。'],
      why: '$4^x=t^2$，所以得到 $' + expression + '$，其中 $t>0$。',
      skill: 0,
      errors: { [String(-m.b)]: '第二项前面是减号，系数要带符号。' },
    },
    {
      id: 'lower',
      title: '找到下边界',
      kind: 'pair',
      prompt: '令 $' + expression + '=' + m.low + '$。从小到大写出两个根。',
      answer: p + ',' + q,
      hints: ['把等号右边移到左边。', '找两个数，和为 ' + -m.b + '，乘积为 ' + (m.c - m.low) + '。'],
      why: '下界移到左边，等号改回大于等于，左边可分解为 $(t-' + p + ')(t-' + q + ')$。',
      skill: 1,
    },
    {
      id: 'sign',
      title: '选出下界允许的区域',
      kind: 'single',
      prompt: '$(t-' + p + ')(t-' + q + ')\\ge0$，先在全体实数中求解。',
      options: ['两根之间，含两端', '两根外侧，含两端', '两根外侧，不含两端'],
      answer: '1',
      errors: {
        0: '在两根之间取一个数，两个因式分别是什么符号？',
        2: '条件里有等号。等于零时也满足要求。',
      },
      hints: ['同号相乘非负。', '开口向上的曲线，在哪些位置不低于横轴？'],
      why: '两因式同号或有一个为零，所以 $t\\le ' + p + '$ 或 $t\\ge ' + q + '$。',
      skill: 3,
    },
    {
      id: 'upper',
      title: '别忘了上边界',
      kind: 'pair',
      prompt: '先不筛选正负。令 $' + expression + '=' + m.high + '$，从小到大写出两个根。',
      answer: u + ',' + v,
      hints: [
        '减去上界，常数项变成 ' + (m.c - m.high) + '。',
        '找和为 ' + -m.b + '、积为 ' + (m.c - m.high) + ' 的两个数。它们一正一负。',
      ],
      why: '$(t+' + -u + ')(t-' + v + ')\\le0$，所以 $' + u + '\\le t\\le ' + v + '$。',
      skill: 3,
      errors: { ['0,' + v]: '这里要的是方程的两个根，下一步再限制正数。' },
    },
    {
      id: 'merge',
      title: '三个条件取交集',
      kind: 'set',
      prompt: '下界、上界和 $t>0$ 必须同时成立。写出 t 的完整区间。',
      answer: interval,
      hints: ['先用 t > 0 和上界夹住可用的区间。', '中间两根之间不满足下界，留下左右两段。'],
      why: 't 恒正，所以 0 必须排除。其余三个有限端点都能取到。',
      skill: 3,
      errors: {
        [interval.replace('(0', '[0')]: '任何有限实数 x 都不能让 2 的 x 次方等于 0。',
        [interval.replace('(0', '[' + u)]: '二次式允许的负数，不能由指数式取到。',
      },
    },
    {
      id: 'return',
      title: '把区间换回 x',
      kind: 'set',
      prompt: '已知 $t=2^x$，且 t 属于 ' + interval + '。写出 x 的完整取值范围。',
      answer: m.answer,
      hints: [
        '把三个正端点分别写成 2 的幂。',
        main ? '1、2、4 分别是 2 的 0、1、2 次方。' : '2、4、8 分别是 2 的 1、2、3 次方。',
      ],
      why: '底数 2 大于 1，顺序不变。把有限端点代回原式，分别得到下界、下界、上界。',
      skill: 2,
      errors: { [interval]: '这是 t 的区间。题目最后问的是 x。' },
    },
  ]
}
