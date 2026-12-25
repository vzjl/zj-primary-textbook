import type { Lesson, Subject } from './types'

/* ---------- 通用 SVG 片段 ---------- */
const GREEN = '#14745b'
const RED = '#b24a3c'
const AMBER = '#a66a12'
const LINE = '#cfdad3'
const SOFT = '#eef6f1'

function Wrap({ caption, children, className = '' }: { caption?: string; children: React.ReactNode; className?: string }) {
  return (
    <figure className={`vis ${className}`}>
      <div className="vis-svg">{children}</div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

function SvgBase({ children, h = 110 }: { children: React.ReactNode; h?: number }) {
  return (
    <svg viewBox={`0 0 360 ${h}`} role="img" aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

/* ---------- 数学图形 ---------- */
function RulerFig() {
  return (
    <Wrap caption="看尺子：1 厘米 = 1 大格，从刻度 1 到 6 是 5 厘米">
      <SvgBase>
        <rect x="16" y="52" width="328" height="40" rx="8" fill="#f5ead3" stroke="#b99b6b" />
        {Array.from({ length: 11 }, (_, i) => {
          const x = 24 + i * 32
          return (
            <g key={i}>
              <line x1={x} y1="52" x2={x} y2={i % 2 === 0 ? 70 : 64} stroke="#7d6847" strokeWidth="1.5" />
              {i % 2 === 0 ? <text x={x} y="86" textAnchor="middle" fontSize="11" fill="#7d6847">{i}</text> : null}
            </g>
          )
        })}
        <rect x="56" y="30" width="160" height="10" rx="5" fill={GREEN} opacity="0.85" />
        <circle cx="56" cy="35" r="4" fill={GREEN} />
        <circle cx="216" cy="35" r="4" fill={GREEN} />
        <path d="M56 24 v22 M216 24 v22" stroke={GREEN} strokeWidth="1.2" />
        <text x="136" y="18" textAnchor="middle" fontSize="13" fill={GREEN} fontWeight="600">5 厘米</text>
      </SvgBase>
    </Wrap>
  )
}

function AngleFig() {
  return (
    <Wrap caption="比一比：锐角比直角小，钝角比直角大">
      <SvgBase h={120}>
        <g>
          <path d="M34 98 H92 L76 55" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" />
          <path d="M60 98 A26 26 0 0 0 56 82" fill="none" stroke={AMBER} strokeWidth="2" />
          <text x="60" y="114" textAnchor="middle" fontSize="12" fill="#39443f">锐角</text>
        </g>
        <g>
          <path d="M146 98 H204 V46" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" />
          <path d="M166 98 V78 H186" fill="none" stroke={AMBER} strokeWidth="2" />
          <text x="175" y="114" textAnchor="middle" fontSize="12" fill="#39443f">直角</text>
        </g>
        <g>
          <path d="M258 98 H316 L238 52" fill="none" stroke={GREEN} strokeWidth="3" strokeLinecap="round" />
          <path d="M284 98 A26 26 0 0 0 258 72" fill="none" stroke={AMBER} strokeWidth="2" />
          <text x="286" y="114" textAnchor="middle" fontSize="12" fill="#39443f">钝角</text>
        </g>
      </SvgBase>
    </Wrap>
  )
}

function ClockFig() {
  const cx = 104
  const cy = 76
  const r = 48
  const hand = (deg: number, len: number) => {
    const a = (deg * Math.PI) / 180
    return { x: cx + Math.sin(a) * len, y: cy - Math.cos(a) * len }
  }
  const hour = hand(255, 26)
  const minute = hand(180, 38)
  return (
    <Wrap caption="时针在 8 和 9 之间，分针指向 6：8 时 30 分，也叫 8 时半">
      <SvgBase h={140}>
        <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={GREEN} strokeWidth="3" />
        {[0, 90, 180, 270].map((a) => {
          const p = hand(a, r - 6)
          return <circle key={a} cx={p.x} cy={p.y} r="3" fill={GREEN} />
        })}
        <text x={cx} y={cy - r + 18} textAnchor="middle" fontSize="13" fill="#39443f">12</text>
        <text x={cx + r - 16} y={cy + 5} textAnchor="middle" fontSize="13" fill="#39443f">3</text>
        <text x={cx} y={cy + r - 8} textAnchor="middle" fontSize="13" fill="#39443f">6</text>
        <text x={cx - r + 16} y={cy + 5} textAnchor="middle" fontSize="13" fill="#39443f">9</text>
        <line x1={cx} y1={cy} x2={hour.x} y2={hour.y} stroke={RED} strokeWidth="5" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={minute.x} y2={minute.y} stroke={GREEN} strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="4" fill="#39443f" />
        <text x="230" y="62" fontSize="14" fill="#39443f">8 时 30 分</text>
        <text x="230" y="86" fontSize="13" fill={AMBER}>也可以说 8 时半</text>
      </SvgBase>
    </Wrap>
  )
}

function ArrayFig() {
  const boxes = [0, 1, 2]
  return (
    <Wrap caption="几个几：每盒 4 个，3 盒就是 3 个 4，3 × 4 = 12">
      <SvgBase h={110}>
        {boxes.map((b) => {
          const x = 22 + b * 108
          return (
            <g key={b}>
              <rect x={x} y="24" width="92" height="58" rx="10" fill={SOFT} stroke={LINE} strokeWidth="1.5" />
              {[0, 1].map((r) =>
                [0, 1].map((c) => (
                  <circle key={`${r}-${c}`} cx={x + 29 + c * 34} cy={26 + 22 + r * 22} r="7" fill={GREEN} opacity="0.85" />
                )),
              )}
              <text x={x + 46} y="100" textAnchor="middle" fontSize="12" fill="#39443f">第 {b + 1} 盒</text>
            </g>
          )
        })}
      </SvgBase>
    </Wrap>
  )
}

function GroupsFig() {
  const groups = [0, 1, 2]
  return (
    <Wrap caption="平均分：12 个圆圈平均分成 3 份，每份 4 个，12 ÷ 3 = 4">
      <SvgBase h={104}>
        {groups.map((g) => {
          const x = 22 + g * 108
          return (
            <g key={g}>
              <rect x={x} y="26" width="92" height="52" rx="10" fill={SOFT} stroke={LINE} strokeWidth="1.5" />
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} cx={x + 20 + i * 17} cy="52" r="6.5" fill={AMBER} opacity="0.85" />
              ))}
              <text x={x + 46} y="96" textAnchor="middle" fontSize="12" fill="#39443f">每份 4 个</text>
            </g>
          )
        })}
      </SvgBase>
    </Wrap>
  )
}

function AbacusFig() {
  const beads = (x: number, count: number) =>
    Array.from({ length: count }, (_, i) => (
      <ellipse key={i} cx={x} cy={100 - i * 11} rx="11" ry="5.5" fill={GREEN} opacity="0.85" />
    ))
  return (
    <Wrap caption="数位：十位上有 5 颗珠子表示 5 个十，个位上有 7 颗珠子表示 7 个一，合起来是 57">
      <SvgBase h={118}>
        <rect x="44" y="12" width="164" height="10" rx="4" fill="#d8c6a8" />
        <rect x="44" y="110" width="164" height="8" rx="4" fill="#d8c6a8" />
        <line x1="110" y1="20" x2="110" y2="112" stroke="#8a7a62" strokeWidth="3" />
        <line x1="168" y1="20" x2="168" y2="112" stroke="#8a7a62" strokeWidth="3" />
        {beads(110, 5)}
        {beads(168, 7)}
        <text x="110" y="126" textAnchor="middle" fontSize="12" fill="#39443f">十位</text>
        <text x="168" y="126" textAnchor="middle" fontSize="12" fill="#39443f">个位</text>
        <text x="246" y="60" fontSize="14" fill="#39443f">5 个十</text>
        <text x="246" y="82" fontSize="14" fill="#39443f">7 个一</text>
        <text x="246" y="104" fontSize="14" fill={GREEN} fontWeight="600">= 57</text>
      </SvgBase>
    </Wrap>
  )
}

function ObserveFig() {
  return (
    <Wrap caption="从不同位置看同一个物体，看到的形状可能不一样">
      <SvgBase h={104}>
        {[
          { label: '正面', rects: [[36, 42, 30, 30], [66, 42, 30, 30], [66, 72, 30, 18]] },
          { label: '上面', rects: [[150, 42, 34, 26], [184, 42, 34, 26], [184, 68, 34, 22]] },
          { label: '侧面', rects: [[276, 42, 30, 30], [276, 72, 30, 18]] },
        ].map((p) => (
          <g key={p.label}>
            {p.rects.map((r, i) => (
              <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx="4" fill={SOFT} stroke={GREEN} strokeWidth="2" />
            ))}
            <text x={p.rects[0][0] + 28} y="100" textAnchor="middle" fontSize="12" fill="#39443f">{p.label}</text>
          </g>
        ))}
      </SvgBase>
    </Wrap>
  )
}

function CompassFig() {
  return (
    <Wrap caption="方向：上北下南、左西右东">
      <SvgBase h={104}>
        <circle cx="180" cy="52" r="36" fill={SOFT} stroke={LINE} />
        <path d="M180 16 V88 M144 52 H216" stroke={GREEN} strokeWidth="2" />
        <path d="M180 14 l-6 10 h12 z" fill={GREEN} />
        <text x="180" y="12" textAnchor="middle" fontSize="12" fill="#39443f">北</text>
        <text x="180" y="100" textAnchor="middle" fontSize="12" fill="#39443f">南</text>
        <text x="132" y="56" textAnchor="middle" fontSize="12" fill="#39443f">西</text>
        <text x="228" y="56" textAnchor="middle" fontSize="12" fill="#39443f">东</text>
      </SvgBase>
    </Wrap>
  )
}

function SegmentFig() {
  return (
    <Wrap caption="线段：直直的，有两个端点，可以量出长度">
      <SvgBase h={90}>
        <line x1="72" y1="46" x2="288" y2="46" stroke={GREEN} strokeWidth="4" strokeLinecap="round" />
        <circle cx="72" cy="46" r="6" fill="#fff" stroke={GREEN} strokeWidth="3" />
        <circle cx="288" cy="46" r="6" fill="#fff" stroke={GREEN} strokeWidth="3" />
        <text x="72" y="76" textAnchor="middle" fontSize="13" fill="#39443f">A</text>
        <text x="288" y="76" textAnchor="middle" fontSize="13" fill="#39443f">B</text>
        <text x="180" y="32" textAnchor="middle" fontSize="12" fill={AMBER}>端点</text>
      </SvgBase>
    </Wrap>
  )
}

function PatternFig() {
  const nums = ['5', '10', '15', '20', '?']
  return (
    <Wrap caption="找规律：每次多 5，所以问号处填 25">
      <SvgBase h={76}>
        {nums.map((n, i) => (
          <g key={i}>
            <circle cx={48 + i * 66} cy="38" r="24" fill={i === 4 ? '#fff7e8' : SOFT} stroke={i === 4 ? AMBER : LINE} strokeWidth="2" />
            <text x={48 + i * 66} y="44" textAnchor="middle" fontSize="16" fontWeight="600" fill={i === 4 ? AMBER : GREEN}>{n}</text>
            {i < 4 ? <text x={81 + i * 66} y="43" textAnchor="middle" fontSize="13" fill="#8fa196">+5</text> : null}
          </g>
        ))}
      </SvgBase>
    </Wrap>
  )
}

function TapeFig() {
  return (
    <Wrap caption="读题先画图：把“谁有多少”“谁比谁多几”标在图上，再列式">
      <SvgBase h={108}>
        <text x="28" y="36" fontSize="13" fill="#39443f">小明</text>
        <rect x="70" y="22" width="120" height="20" rx="5" fill={SOFT} stroke={GREEN} strokeWidth="2" />
        <text x="130" y="37" textAnchor="middle" fontSize="12" fill={GREEN}>24 张</text>
        <text x="28" y="78" fontSize="13" fill="#39443f">小红</text>
        <rect x="70" y="64" width="120" height="20" rx="5" fill={SOFT} stroke={GREEN} strokeWidth="2" />
        <rect x="190" y="64" width="56" height="20" rx="5" fill="#fff2df" stroke={AMBER} strokeWidth="2" strokeDasharray="4 3" />
        <text x="130" y="79" textAnchor="middle" fontSize="12" fill={GREEN}>24 张</text>
        <text x="218" y="79" textAnchor="middle" fontSize="12" fill={AMBER}>多 8 张</text>
        <text x="270" y="79" fontSize="13" fill={RED}>？</text>
      </SvgBase>
    </Wrap>
  )
}

/* ---------- 语文图形 ---------- */
function BookFig() {
  return (
    <Wrap caption="读一读、想一想：这段话讲了谁？发生了什么？">
      <SvgBase h={104}>
        <path d="M180 26 C150 14 110 14 82 22 V82 C112 74 150 74 180 86 Z" fill={SOFT} stroke={GREEN} strokeWidth="2" />
        <path d="M180 26 C210 14 250 14 278 22 V82 C248 74 210 74 180 86 Z" fill="#fff" stroke={GREEN} strokeWidth="2" />
        <line x1="180" y1="26" x2="180" y2="86" stroke={GREEN} strokeWidth="2" />
        {[38, 50, 62].map((y) => (
          <g key={y}>
            <line x1="100" y1={y} x2="160" y2={y + 4} stroke="#b9c8bf" strokeWidth="3" strokeLinecap="round" />
            <line x1="200" y1={y + 4} x2="260" y2={y} stroke="#b9c8bf" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </SvgBase>
    </Wrap>
  )
}

function PinyinFig() {
  const cards = ['bā', 'bá', 'bǎ', 'bà']
  return (
    <Wrap caption="拼一拼、读一读：声调不同，意思就不同">
      <SvgBase h={84}>
        {cards.map((c, i) => (
          <g key={c}>
            <rect x={40 + i * 74} y="16" width="58" height="42" rx="10" fill={i === 2 ? '#fff7e8' : SOFT} stroke={i === 2 ? AMBER : LINE} strokeWidth="2" />
            <text x={69 + i * 74} y="45" textAnchor="middle" fontSize="20" fill={GREEN} fontWeight="600">{c}</text>
          </g>
        ))}
        <text x="180" y="76" textAnchor="middle" fontSize="12" fill="#647a72">一声平平，二声上扬，三声拐弯，四声下降</text>
      </SvgBase>
    </Wrap>
  )
}

function GridFig() {
  return (
    <Wrap caption="田字格：先看结构，再写笔画，横平竖直">
      <SvgBase h={104}>
        <rect x="52" y="12" width="80" height="80" rx="6" fill="#fff" stroke={RED} strokeWidth="2" />
        <line x1="92" y1="12" x2="92" y2="92" stroke={RED} strokeWidth="1" strokeDasharray="4 4" />
        <line x1="52" y1="52" x2="132" y2="52" stroke={RED} strokeWidth="1" strokeDasharray="4 4" />
        <text x="92" y="65" textAnchor="middle" fontSize="42" fill="#39443f">字</text>
        <text x="176" y="40" fontSize="13" fill="#39443f">姿势：头正、身直、臂开、足安</text>
        <text x="176" y="66" fontSize="13" fill="#39443f">先观察：字是什么结构？</text>
        <text x="176" y="92" fontSize="13" fill={AMBER}>关键笔画写到位</text>
      </SvgBase>
    </Wrap>
  )
}

function WordsFig() {
  return (
    <Wrap caption="词语搭配：近义词意思相近，反义词意思相反">
      <SvgBase h={96}>
        <rect x="24" y="22" width="140" height="42" rx="10" fill={SOFT} stroke={LINE} />
        <text x="94" y="49" textAnchor="middle" fontSize="14" fill={GREEN}>高兴 ≈ 快乐</text>
        <rect x="196" y="22" width="140" height="42" rx="10" fill="#fff7e8" stroke="#ead9b8" />
        <text x="266" y="49" textAnchor="middle" fontSize="14" fill={AMBER}>认真 ↔ 马虎</text>
        <text x="180" y="86" textAnchor="middle" fontSize="12" fill="#647a72">放进句子里读一读，哪个词更合适？</text>
      </SvgBase>
    </Wrap>
  )
}

function SentenceFig() {
  return (
    <Wrap caption="排词成句：先说“谁”，再说“在哪里”“怎样”“做什么”">
      <SvgBase h={86}>
        {['小明', '在书桌前', '认真地', '写作业'].map((w, i) => {
          const x = [18, 92, 190, 260][i]
          return (
            <g key={w}>
              <rect x={x} y="26" width={i === 1 ? 88 : 62} height="34" rx="9" fill={SOFT} stroke={LINE} strokeWidth="1.5" />
              <text x={x + (i === 1 ? 44 : 31)} y="48" textAnchor="middle" fontSize="13" fill={GREEN}>{w}</text>
            </g>
          )
        })}
        <path d="M340 43 h-0" stroke={GREEN} />
        <text x="180" y="78" textAnchor="middle" fontSize="12" fill="#647a72">谁的 + 在哪里 + 怎样地 + 做什么</text>
      </SvgBase>
    </Wrap>
  )
}

const CN_FIGURES: { re: RegExp; el: () => React.ReactElement }[] = [
  { re: /拼音|读音|读一读|声调/, el: PinyinFig },
  { re: /田字格|写一写|生字|笔画|偏旁|书写/, el: GridFig },
  { re: /近义|反义|词语|量词|选词|搭配|组词/, el: WordsFig },
  { re: /排成|排序|完整|仿写|句子|标点/, el: SentenceFig },
  { re: /短文|课文|故事|阅读|朗读|背诵|自然段/, el: BookFig },
]

const MA_FIGURES: { re: RegExp; el: () => React.ReactElement }[] = [
  { re: /钟面|时针|分针|几时|时半|时.*分/, el: ClockFig },
  { re: /直角|锐角|钝角|角/, el: AngleFig },
  { re: /尺|厘米|长度|身高|量一量|高约|多粗/, el: RulerFig },
  { re: /观察|正面|侧面|上面|后面/, el: ObserveFig },
  { re: /方向|东|南|西|北|地图/, el: CompassFig },
  { re: /线段|端点/, el: SegmentFig },
  { re: /数位|十位|个位|计数器|几个十|组成/, el: AbacusFig },
  { re: /规律/, el: PatternFig },
  { re: /平均分|每.*(个|人|组|袋|盘)|分给|分成.*组|÷/, el: GroupsFig },
  { re: /乘法|口诀|几个几|乘加|乘减|×|每.*(盒|支|只|排|行|袋|盘|串|朵|枝|张|块|本)/, el: ArrayFig },
  { re: /一共|还剩|借走|还回|比.*多|比.*少|多.*张|少.*元/, el: TapeFig },
]

/**
 * 根据题目文字自动配一张示意图；没有合适图形时不显示，避免干扰。
 */
export function Figure({ text, subject }: { text: string; subject?: Subject }) {
  const t = text || ''
  if (!t.trim()) return null
  if (subject === 'chinese') {
    const hit = CN_FIGURES.find((f) => f.re.test(t))
    return hit ? hit.el() : null
  }
  if (subject === 'math') {
    const hit = MA_FIGURES.find((f) => f.re.test(t))
    return hit ? hit.el() : null
  }
  const cn = CN_FIGURES.find((f) => f.re.test(t))
  if (cn) return cn.el()
  const ma = MA_FIGURES.find((f) => f.re.test(t))
  return ma ? ma.el() : null
}

/* ---------- 课时讲解页的图形演示 ---------- */
function ChineseScene({ lesson }: { lesson: Lesson }) {
  const t = `${lesson.title} ${lesson.unit} ${lesson.story.join(' ')}`
  const theme = /诗|词|咏|登|望|夜宿|敕勒|梅花|小儿垂钓|江雪|夜宿山寺/.test(t)
    ? { icon: '🖋', title: '古诗诵读', line: '读准字音 → 读出节奏 → 想象画面', color: AMBER }
    : /小蝌蚪|我是什么|植物妈妈|树之歌|拍手歌|田家四季|黄山奇石|日月潭|葡萄沟|葫芦|大禹治水|雾在哪里|雪孩子|风娃娃/.test(t)
      ? { icon: '🌱', title: '自然观察', line: '读一读：它是什么样子的？发生了什么变化？', color: GREEN }
      : /曹冲|玲玲|一封信|坐井观天|寒号鸟|八角楼|朱德|泼水节|刘胡兰|狐假虎威|狐狸|纸船|小马过河|快乐是什么/.test(t)
        ? { icon: '📖', title: '故事阅读', line: '谁 + 做了什么 + 结果怎样？先找人物，再找事情', color: '#3a6ea5' }
        : { icon: '✏️', title: '识字与表达', line: '认一认 → 读一读 → 说一说 → 写一写', color: GREEN }
  return (
    <div className="lesson-scene cn-scene">
      <div className="scene-head">
        <span className="scene-icon">{theme.icon}</span>
        <div>
          <strong>{theme.title}</strong>
          <span>{theme.line}</span>
        </div>
      </div>
      <div className="scene-cards">
        <div className="scene-card"><b>读</b><span>把课文读正确、读通顺</span></div>
        <div className="scene-card"><b>找</b><span>找关键词句和人物动作</span></div>
        <div className="scene-card"><b>说</b><span>用自己的话讲一讲</span></div>
      </div>
      <div className="scene-title" style={{ color: theme.color }}>《{lesson.title}》</div>
    </div>
  )
}

function mathKind(lesson: Lesson): string {
  const t = `${lesson.title} ${lesson.unit}`
  const u = lesson.unitNo
  if (/分类|整理/.test(t) || u === 1) return 'sort'
  if (/除法|平均分|分/.test(t) || u === 3) return 'groups'
  if (/厘米|米|长度|身体/.test(t) || u === 4 || u === 5) return 'ruler'
  if (/乘|口诀/.test(t) || u === 2 || u === 6) return 'array'
  if (/方向|导游/.test(t)) return 'compass'
  return 'array'
}

function SortFig() {
  return (
    <Wrap caption="分类与整理：先看不同在哪里，再按一个标准分一分，最后数一数">
      <SvgBase h={104}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 34 + (i % 3) * 34
          const y = 22 + Math.floor(i / 3) * 34
          return i % 2 === 0
            ? <circle key={i} cx={x} cy={y} r="12" fill={GREEN} opacity="0.8" />
            : <rect key={i} x={x - 11} y={y - 11} width="22" height="22" rx="4" fill={AMBER} opacity="0.8" />
        })}
        <rect x="190" y="14" width="72" height="72" rx="10" fill={SOFT} stroke={LINE} />
        <rect x="268" y="14" width="72" height="72" rx="10" fill="#fff7e8" stroke="#ead9b8" />
        <text x="226" y="56" textAnchor="middle" fontSize="13" fill={GREEN}>按形状分</text>
        <text x="304" y="56" textAnchor="middle" fontSize="13" fill={AMBER}>按颜色分</text>
      </SvgBase>
    </Wrap>
  )
}

function CompassScene() {
  return (
    <Wrap caption="方向与位置：先找“谁在谁的哪一面”，再画方向标">
      <SvgBase h={104}>
        <rect x="60" y="24" width="240" height="60" rx="12" fill={SOFT} stroke={LINE} />
        <text x="180" y="58" textAnchor="middle" fontSize="14" fill={GREEN}>上北 · 下南 · 左西 · 右东</text>
        <path d="M180 12 l-6 10 h12 z" fill={GREEN} />
        <text x="180" y="98" textAnchor="middle" fontSize="12" fill="#647a72">先确定一个方向，再推出其它方向</text>
      </SvgBase>
    </Wrap>
  )
}

export function LessonScene({ lesson }: { lesson: Lesson }) {
  if (lesson.subject === 'chinese') return <ChineseScene lesson={lesson} />
  const kind = mathKind(lesson)
  const fig = kind === 'sort' ? SortFig : kind === 'compass' ? CompassScene : kind === 'groups' ? GroupsFig : kind === 'ruler' ? RulerFig : ArrayFig
  return (
    <div className="lesson-scene math-scene">
      <div className="scene-head"><span className="scene-icon">🧮</span><strong>本课图形演示</strong></div>
      {fig()}
    </div>
  )
}
