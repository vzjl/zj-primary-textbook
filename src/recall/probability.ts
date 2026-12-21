import type {RecallFactory} from './types'

export const probability: Record<string, RecallFactory> = {
 dataTable: ({a}) => [`图书馆有 120 人，借小说的 40 人中有 ${a} 名高三学生。高三学生一共有 30 人。从借小说的人中随机抽一个，是高三学生的概率是多少？`,a/40,`只在借小说的 40 人中抽。高三学生占 ${a}/40。`,{figures:{helper:{kind:'groups',total:120,group:40,subset:a,label:'借小说',subsetLabel:'高三学生'}}}],
 chance: ({n}) => [`每次投篮独立，命中率 1/${n}，投中就停，最多投 3 次。恰好投 3 次的概率是多少？`,((n-1)/n)**2,`前两次都没中即可。每次没中概率为 ${n-1}/${n}，两次相乘。`],
 classicProb: ({m}) => [`标号 1 到 ${m} 的球有放回随机摸 2 次，两次号码相同的概率是多少？`,1/m,`共有 ${m*m} 种等可能结果，同号有 ${m} 种，约分为 1/${m}。`],
 expectVal: ({n}) => [`随机变量 X 取值 0 和 ${2*n}，对应概率均为 1/2，求数学期望 E(X)。`,n,`0×(1/2)＋${2*n}×(1/2)＝${n}。`,{figures:{stem:{kind:'quiz',id:'expectVal',params:{x1:0,x2:2*n,p1:'1/2',p2:'1/2',w1:1,w2:1}}}}],
 chiSquare: ({n}) => [`临界值表 α＝0.001 对应 10.828。若算得 χ²＝${n*10}，是否拒绝无关假设？（是填 1，否填 0）`,1,`${n*10}＞10.828，落入拒绝域，填 1。`],
 normalDist: ({m}) => [`已知 X 服从正态分布 N(${m}, 1)，且 P(X＜${m+1})＝0.84，求 P(X＞${m-1})。`,0.84,`曲线关于均值 ${m} 左右对称，所以与 P(X＜${m+1}) 相等。`,{figures:{stem:{kind:'quiz',id:'normalDist',params:{mode:'sym',mu:m,sigma:1}}}}],
 counting: ({m}) => [`从 ${m} 个不同元素中任选 2 个（不计顺序），即组合数 C(${m}, 2) 等于多少？`,m*(m-1)/2,`公式 m(m−1)÷2＝${m}×${m-1}÷2＝${m*(m-1)/2}。`],
}
