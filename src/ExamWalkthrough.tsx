import {Enlarge} from './Visual'
import {useState,type ReactNode} from 'react'
import {Text} from './ui'
import {MascotCard} from './Mascot'

const teal='#14785f',orange='#be5618',blue='#3c5db5',muted='#8aa0ab',soft='#e7f4ee'

type ExamMeta={
 full?:string
 tags?:string[]
 diagram?:(step:number)=>ReactNode
}

const examCards:Record<string,ExamMeta>={
 dataTable:{
  full:'（2025 安徽新高考Ⅰ卷 第 15 题第 1 问）从做过超声波检查的人群中随机调查了 1000 人，得到列联表：患病且正常 20 人、患病且不正常 180 人；未患病且正常 780 人、未患病且不正常 20 人。记检查结果不正常者患该疾病的概率为 p，求 p 的估计值。',
  tags:['先圈定“不正常”列','分母为该列合计 200','分子为交叉格 180'],
  diagram:(step)=><svg viewBox="0 0 320 155" className="exam-svg" aria-label="2025第15题列联表图解">
   <rect x="8" y="8" width="304" height="139" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <rect x="172" y="14" width="70" height="126" rx="6" fill={step>=0?'#d5efe4':'none'} stroke={teal} strokeWidth={step>=0?2:0}/>
   {step>=1&&<rect x="176" y="108" width="62" height="28" rx="5" fill="#fde7d8" stroke={orange} strokeWidth="2"/>}
   {step>=2&&<rect x="176" y="46" width="62" height="28" rx="5" fill="#dce6fb" stroke={blue} strokeWidth="2"/>}
   {['组别','正常','不正常','合计'].map((t,i)=><text key={t} x={[54,132,207,274][i]} y="34" textAnchor="middle" fontSize="13" fontWeight="600" fill={i===2?teal:'#24434e'}>{t}</text>)}
   {[['患病','20','180','200'],['未患病','780','20','800'],['合计','800','200','1000']].map((row,r)=><g key={row[0]}>
    <line x1="16" y1={43+r*32} x2="304" y2={43+r*32} stroke="#dce6ec"/>
    {row.map((v,c)=><text key={c} x={[54,132,207,274][c]} y={65+r*32} textAnchor="middle" fontSize="13" fontWeight={c===2?'700':'400'} fill={c===1&&step>=0?'#9db0b8':c===2&&r===0&&step>=2?blue:c===2&&r===2&&step>=1?orange:'#24434e'}>{v}</text>)}
   </g>)}
  </svg>
 },
 power:{
  full:'（2025 安徽新高考Ⅰ卷 第 13 题）若一个等比数列的各项均为正数，且前 4 项的和等于 4，前 8 项的和等于 68，求这个数列的公比。',
  tags:['后 4 项和 = 68 − 4 = 64','每对相差 4 步 → 同乘 q⁴','q⁴ = 16，正项得 q = 2'],
  diagram:(step)=><svg viewBox="0 0 320 148" className="exam-svg" aria-label="2025第13题等比数列配对图解">
   <rect x="8" y="8" width="304" height="132" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <rect x="20" y="24" width="122" height="44" rx="8" fill={soft} stroke={teal} strokeWidth="1.8"/>
   <text x="81" y="43" textAnchor="middle" fontSize="12" fill={teal} fontWeight="600">前 4 项：a₁+a₂+a₃+a₄</text>
   <text x="81" y="61" textAnchor="middle" fontSize="13" fill={teal} fontWeight="700">合计 = 4</text>
   <rect x="178" y="24" width="124" height="44" rx="8" fill={step>=0?'#fdeee3':'#f0f4f7'} stroke={step>=0?orange:muted} strokeWidth="1.8"/>
   <text x="240" y="43" textAnchor="middle" fontSize="12" fill={orange} fontWeight="600">后 4 项：a₅+a₆+a₇+a₈</text>
   <text x="240" y="61" textAnchor="middle" fontSize="13" fill={orange} fontWeight="700">68 − 4 = 64</text>
   <path d="M 144 46 L 173 46" stroke={blue} strokeWidth="2.5" markerEnd="url(#arr)"/>
   <text x="159" y="38" textAnchor="middle" fontSize="12" fill={blue} fontWeight="700">×q⁴</text>
   <text x="160" y="96" textAnchor="middle" fontSize="12" fill="#294853">a₁→a₅、a₂→a₆、a₃→a₇、a₄→a₈ 各跨 4 步</text>
   <text x="160" y="122" textAnchor="middle" fontSize="13" fontWeight="700" fill={step>=1?teal:blue}>{step>=1?'q⁴ = 64 ÷ 4 = 16，各项为正 ⇒ q = 2':'每项都乘 q⁴ ⇒ 后 4 项和 = 前 4 项和 × q⁴'}</text>
   <defs><marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L8 5 L0 9 Z" fill={blue}/></marker></defs>
  </svg>
 },
 ratio:{
  full:'（2025 安徽新高考Ⅰ卷 第 13 题）若一个等比数列的各项均为正数，且前 4 项的和等于 4，前 8 项的和等于 68，求这个数列的公比。',
  tags:['先算后 4 项和 64','整体提公因式 q⁴','注意“各项为正”排除 −2'],
  diagram:(step)=>examCards.power.diagram!(step)
 },
 cancel:{
  full:'（2025 安徽新高考Ⅰ卷 第 16 题第 1 问）已知数列 {aₙ} 中，a₁ = 3，aₙ₊₁/n = aₙ/(n+1) + 1/[n(n+1)]。证明：数列 {naₙ} 是等差数列。',
  tags:['同乘公分母 n(n+1)','整理成 (n+1)aₙ₊₁ − naₙ = 1','把 naₙ 看成整体 bₙ'],
  diagram:(step)=><svg viewBox="0 0 320 156" className="exam-svg" aria-label="2025第16题去分母步骤图">
   <rect x="8" y="8" width="304" height="140" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <rect x="18" y="18" width="284" height="32" rx="7" fill="white" stroke="#cddce4"/>
   <text x="160" y="39" textAnchor="middle" fontSize="13" fill="#23424e">原式：aₙ₊₁ / n = aₙ / (n+1) + 1 / [n(n+1)]</text>
   <rect x="18" y="60" width="284" height="34" rx="7" fill={step>=0?'#e6f4ed':'white'} stroke={step>=0?teal:'#cddce4'} strokeWidth={step>=0?1.8:1}/>
   <text x="160" y="82" textAnchor="middle" fontSize="13" fontWeight="600" fill={teal}>① 两边同乘 n(n+1) ⇒ (n+1)aₙ₊₁ = naₙ + 1</text>
   <rect x="18" y="104" width="284" height="34" rx="7" fill={step>=1?'#fdeee3':'white'} stroke={step>=1?orange:'#cddce4'} strokeWidth={step>=1?1.8:1}/>
   <text x="160" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill={step>=1?orange:'#526b76'}>② 记 bₙ = naₙ ⇒ bₙ₊₁ − bₙ = 1（常差 1）</text>
  </svg>
 },
 rec:{
  full:'（2025 安徽新高考Ⅰ卷 第 16 题第 1 问）已知数列 {aₙ} 中，a₁ = 3，aₙ₊₁/n = aₙ/(n+1) + 1/[n(n+1)]。证明：数列 {naₙ} 是等差数列。',
  tags:['乘 n(n+1) 去分母','移项得相邻差恒为 1','交代首项 b₁ = 1·a₁ = 3'],
  diagram:(step)=>examCards.cancel.diagram!(step)
 },
 sumDiff:{
  full:'（数列核心衔接 · 为 2025/2026 数列大题求和铺路）已知数列 {aₙ} 的前 n 项和为 Sₙ = n² + 2n，求 a₁ 和当 n ≥ 2 时的 aₙ，并检验 n = 1 是否符合同一式子。',
  tags:['Sₙ 是前 n 项总和','n ≥ 2 时 aₙ = Sₙ − Sₙ₋₁','最后务必把 n = 1 代回验证'],
  diagram:(step)=><svg viewBox="0 0 320 154" className="exam-svg" aria-label="前n项和与第n项关系图">
   <rect x="8" y="8" width="304" height="138" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   {[0,1,2,3].map(i=><g key={i}>
    <rect x={24+i*68} y="34" width="58" height="34" rx="6" fill={i<3?soft:'#fde6d6'} stroke={i<3?teal:orange} strokeWidth={i===3&&step>=1?2.2:1.5}/>
    <text x={53+i*68} y="55" textAnchor="middle" fontSize="13" fontWeight="600" fill={i<3?teal:orange}>a{['₁','₂','₃','₄'][i]}</text>
   </g>)}
   <path d="M 24 78 L 24 86 L 218 86 L 218 78" fill="none" stroke={teal} strokeWidth="2"/>
   <text x="121" y="102" textAnchor="middle" fontSize="12" fill={teal} fontWeight="600">S₃（前 3 项总和）</text>
   <path d="M 24 26 L 24 19 L 286 19 L 286 26" fill="none" stroke={blue} strokeWidth="2"/>
   <text x="155" y="16" textAnchor="middle" fontSize="11" fill={blue} fontWeight="600">S₄（前 4 项总和）</text>
   <text x="160" y="130" textAnchor="middle" fontSize="13" fontWeight="700" fill={step>=1?orange:'#284752'}>{step>=1?'拿走前 3 项 S₃，剩下的那一块就是 a₄ = S₄ − S₃':'n = 1 时没有 S₀，必须直接算 a₁ = S₁'}</text>
  </svg>
 },
 midpoint:{
  full:'（2026 安徽新高考Ⅰ卷 第 15 题第 1 问 · 5 分）在直三棱柱 ABC−A₁B₁C₁ 中，D、E 分别是 AB、AC₁ 的中点。证明：DE ∥ 平面 BCC₁B₁。',
  tags:['找共用端点 A → 连 BC₁','中位线得 DE ∥ BC₁','写清线在面内与面外'],
  diagram:(step)=><svg viewBox="0 0 320 156" className="exam-svg" aria-label="2026第15题中位线辅助线图">
   <rect x="8" y="8" width="304" height="140" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <polygon points="182,30 278,30 278,124 182,124" fill="#e6effc" stroke={blue} strokeWidth="1.4"/>
   <text x="248" y="114" textAnchor="middle" fontSize="11" fill={blue}>平面 BCC₁B₁</text>
   <line x1="54" y1="118" x2="182" y2="124" stroke="#45606c" strokeWidth="2"/>
   <line x1="54" y1="118" x2="278" y2="30" stroke="#45606c" strokeWidth="2"/>
   <line x1="182" y1="124" x2="278" y2="30" stroke={step>=0?teal:muted} strokeWidth={step>=0?2.8:1.6} strokeDasharray={step>=0?undefined:'5 4'}/>
   <line x1="118" y1="121" x2="166" y2="74" stroke={orange} strokeWidth="3"/>
   <circle cx="54" cy="118" r="4" fill="#264552"/><text x="42" y="122" fontSize="12" fill="#264552">A</text>
   <circle cx="182" cy="124" r="4" fill="#264552"/><text x="182" y="140" textAnchor="middle" fontSize="12" fill="#264552">B</text>
   <circle cx="278" cy="30" r="4" fill="#264552"/><text x="290" y="34" fontSize="12" fill="#264552">C₁</text>
   <circle cx="118" cy="121" r="4.5" fill={orange}/><text x="118" y="139" textAnchor="middle" fontSize="12" fill={orange} fontWeight="700">D</text>
   <circle cx="166" cy="74" r="4.5" fill={orange}/><text x="155" y="67" textAnchor="middle" fontSize="12" fill={orange} fontWeight="700">E</text>
   <text x="115" y="28" textAnchor="middle" fontSize="12" fill={teal} fontWeight="600">{step>=1?'BC₁ 在蓝面内，DE 不在蓝面内 ⇒ 平行':'连接 BC₁，在 △ABC₁ 中 DE ∥ BC₁'}</text>
  </svg>
 },
 parallel:{
  full:'（2026 安徽新高考Ⅰ卷 第 15 题第 1 问 · 5 分）在直三棱柱 ABC−A₁B₁C₁ 中，D、E 分别是 AB、AC₁ 的中点。证明：DE ∥ 平面 BCC₁B₁。',
  tags:['连 BC₁ 造出 △ABC₁','中位线 DE ∥ BC₁','补齐面内、面外两个条件'],
  diagram:(step)=>examCards.midpoint.diagram!(step)
 },
 hinge:{
  full:'（2026 安徽新高考Ⅰ卷 第 16 题第 1 问 · 6 分）在 △ABC 中，AB = 3，BC = 2√3，cos B = √3/3。求 cos A。',
  tags:['作高 CH → BH = BC·cos B = 2','勾股求 CH² = 8，AC = 3','再对角 A 用余弦定理'],
  diagram:(step)=><svg viewBox="0 0 320 154" className="exam-svg" aria-label="2026第16题作高求边图">
   <rect x="8" y="8" width="304" height="138" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <polygon points="62,120 246,120 184,34" fill="#eef6f3" stroke={teal} strokeWidth="2"/>
   <line x1="184" y1="34" x2="184" y2="120" stroke={blue} strokeWidth="2" strokeDasharray="5 4"/>
   <polyline points="184,110 194,110 194,120" fill="none" stroke={blue} strokeWidth="1.5"/>
   {step>=1&&<line x1="62" y1="120" x2="184" y2="34" stroke={orange} strokeWidth="3"/>}
   <text x="50" y="126" fontSize="12" fontWeight="600" fill="#23424e">B</text>
   <text x="255" y="126" fontSize="12" fontWeight="600" fill="#23424e">A</text>
   <text x="184" y="25" textAnchor="middle" fontSize="12" fontWeight="600" fill="#23424e">C</text>
   <text x="184" y="136" textAnchor="middle" fontSize="12" fontWeight="600" fill={blue}>H</text>
   <text x="122" y="136" textAnchor="middle" fontSize="11" fill={teal}>BH=2</text>
   <text x="216" y="136" textAnchor="middle" fontSize="11" fill={orange}>AH=1</text>
   <text x="108" y="72" textAnchor="middle" fontSize="11" fill={teal}>BC=2√3</text>
   <text x="234" y="72" textAnchor="middle" fontSize="11" fill={orange}>{step>=1?'AC=3':'AC=?'}</text>
   <text x="166" y="82" textAnchor="end" fontSize="11" fill={blue}>CH=2√2</text>
  </svg>
 },
 twice:{
  full:'（2026 安徽新高考Ⅰ卷 第 16 题第 1 问 · 6 分）在 △ABC 中，AB = 3，BC = 2√3，cos B = √3/3。求 cos A。',
  tags:['先对角 B 用余弦定理求 AC = 3','三边齐备：3, 3, 2√3','再对角 A 得 cos A = 1/3'],
  diagram:(step)=>examCards.hinge.diagram!(step)
 },
 focus26:{
  full:'（2026 安徽新高考Ⅰ卷 第 18 题第 1 问 · 3 分）已知椭圆中心为原点，长轴在 x 轴上，左焦点为 (−1, 0)，离心率为 1/2。求椭圆的标准方程。',
  tags:['左焦点 (−1,0) ⇒ c = 1','e = c/a = 1/2 ⇒ a = 2','b² = a² − c² = 3'],
  diagram:(step)=><svg viewBox="0 0 320 150" className="exam-svg" aria-label="2026第18题椭圆半轴焦距图">
   <rect x="8" y="8" width="304" height="134" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <line x1="30" y1="82" x2="290" y2="82" stroke="#b6c6ce"/>
   <line x1="160" y1="20" x2="160" y2="136" stroke="#b6c6ce"/>
   <ellipse cx="160" cy="82" rx="100" ry="52" fill="none" stroke={teal} strokeWidth="2.2"/>
   <polygon points="160,82 110,82 160,30" fill="#eaf3fc" stroke={blue} strokeWidth="1.8"/>
   <circle cx="110" cy="82" r="4.5" fill={orange}/>
   <text x="104" y="100" textAnchor="middle" fontSize="11" fill={orange} fontWeight="700">F₁(−1,0)</text>
   <text x="135" y="76" textAnchor="middle" fontSize="11" fill={blue} fontWeight="600">c=1</text>
   <text x="174" y="60" fontSize="11" fill={teal} fontWeight="600">b=√3</text>
   <text x="124" y="50" textAnchor="middle" fontSize="11" fill={orange} fontWeight="700">a=2</text>
   <text x="260" y="99" textAnchor="middle" fontSize="11" fill={teal}>(2,0)</text>
   <text x="234" y="34" textAnchor="middle" fontSize="12" fontWeight="700" fill={step>=1?teal:blue}>{step>=1?'x²/4 + y²/3 = 1':'b² = a² − c²'}</text>
  </svg>
 },
 chance:{
  full:'（2026 安徽新高考Ⅰ卷 第 17 题第 1 问 · 6 分）每次投篮相互独立，命中概率为 1/3。投中即停止，最多投 4 次。记实际投篮次数为 X，求 X 的分布列。',
  tags:['第 1 次中：1/3','第 2 次中：未中×中 = 2/9','第 4 次：前 3 次全未中即停'],
  diagram:(step)=><svg viewBox="0 0 320 152" className="exam-svg" aria-label="2026第17题投篮路径图">
   <rect x="8" y="8" width="304" height="136" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   {[['X=1','中','1/3',teal],['X=2','失→中','2/9',blue],['X=3','失→失→中','4/27',blue],['X=4','前3全失即停','8/27',orange]].map(([k,p,v,c],idx)=><g key={k}>
    <rect x="20" y={18+idx*30} width="280" height="24" rx="6" fill={idx===step?'#e5f3ec':'white'} stroke={idx===step?teal:'#d8e4ea'} strokeWidth={idx===step?1.8:1}/>
    <text x="44" y={34+idx*30} textAnchor="middle" fontSize="12" fontWeight="700" fill={c}>{k}</text>
    <text x="155" y={34+idx*30} textAnchor="middle" fontSize="12" fill="#2c4a56">{p}</text>
    <text x="268" y={34+idx*30} textAnchor="middle" fontSize="12" fontWeight="700" fill={c}>{v}</text>
   </g>)}
  </svg>
 },
 stop:{
  full:'（2026 安徽新高考Ⅰ卷 第 17 题第 1 问 · 6 分）每次投篮相互独立，命中概率为 1/3。投中即停止，最多投 4 次。记实际投篮次数为 X，求 X 的分布列。',
  tags:['前 3 种依次乘 2/3 再乘 1/3','X=4 不要求第 4 球投中','检验总和 9+6+4+8 = 27/27'],
  diagram:(step)=>examCards.chance.diagram!(step)
 },
 expMono:{
  full:'（2024 安徽新高考Ⅰ卷 第 6 题 · 右段分析）已知分段函数在 x ≥ 0 时为 f(x) = eˣ + ln(x + 1)，判断该段在 [0, +∞) 上的单调性，并说明 e > 1 的作用。',
  tags:['底数 e ≈ 2.718 > 1','eˣ 与 ln(x+1) 均严格递增','两增函数相加仍严格递增'],
  diagram:(step)=><svg viewBox="0 0 320 146" className="exam-svg" aria-label="指对单调性对照图">
   <rect x="8" y="8" width="304" height="130" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <rect x="20" y="22" width="132" height="102" rx="8" fill={soft} stroke={teal} strokeWidth={step>=0?2:1}/>
   <text x="86" y="44" textAnchor="middle" fontSize="13" fontWeight="700" fill={teal}>底数 a ＞ 1（如 e, 2）</text>
   <path d="M 38 102 Q 86 92 132 58" fill="none" stroke={teal} strokeWidth="2.5"/>
   <text x="86" y="116" textAnchor="middle" fontSize="12" fill={teal}>严格递增 · 保序</text>
   <rect x="168" y="22" width="132" height="102" rx="8" fill="#fdeee3" stroke={orange} strokeWidth={step>=1?2:1}/>
   <text x="234" y="44" textAnchor="middle" fontSize="13" fontWeight="700" fill={orange}>0 ＜ a ＜ 1（如 1/2）</text>
   <path d="M 186 58 Q 234 92 282 102" fill="none" stroke={orange} strokeWidth="2.5"/>
   <text x="234" y="116" textAnchor="middle" fontSize="12" fill={orange}>严格递减 · 反序</text>
  </svg>
 },
 logOps:{
  full:'（2025 安徽新高考Ⅰ卷 第 8 题关键变形）已知 2 + log₂x = 3 + log₃y = 5 + log₅z = t，先得 x = 2^(t−2)，y = 3^(t−3)，z = 5^(t−5)。对三式同取自然对数 ln，将指数式化为关于 t 的一次式。',
  tags:['同取 ln 不改大小顺序','次方提到对数前面','ln 3 − ln 2 = ln(3/2)'],
  diagram:(step)=><svg viewBox="0 0 320 148" className="exam-svg" aria-label="对数提次方化直线图">
   <rect x="8" y="8" width="304" height="132" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <rect x="20" y="20" width="280" height="32" rx="7" fill="white" stroke="#cddce4"/>
   <text x="160" y="41" textAnchor="middle" fontSize="13" fill="#23424e">x = 2^(t−2) ， y = 3^(t−3) ， z = 5^(t−5)</text>
   <rect x="20" y="62" width="280" height="32" rx="7" fill={step>=0?soft:'white'} stroke={step>=0?teal:'#cddce4'} strokeWidth={step>=0?1.8:1}/>
   <text x="160" y="83" textAnchor="middle" fontSize="13" fontWeight="600" fill={teal}>① 同取 ln 提次方 ⇒ ln x = (t−2) ln 2</text>
   <rect x="20" y="102" width="280" height="30" rx="7" fill={step>=1?'#fdeee3':'white'} stroke={step>=1?orange:'#cddce4'} strokeWidth={step>=1?1.8:1}/>
   <text x="160" y="122" textAnchor="middle" fontSize="12" fontWeight="700" fill={step>=1?orange:'#526b76'}>② 合并系数：ln 3 − ln 2 = ln(3/2) ＞ 0</text>
  </svg>
 },
 expBridge:{
  full:'（2025 安徽新高考Ⅰ卷 第 8 题 · 80～100 特值排除）已知 2 + log₂x = 3 + log₃y = 5 + log₅z，判断 x>y>z、x>z>y、y>x>z、y>z>x 中哪一个不可能。先用 t = 2、5、8 与分界线 1 快速筛出三种可能。',
  tags:['t=2 ⇒ x=1 > y=1/3 > z','t=5 ⇒ y=9 > x=8 > z=1','t=8 ⇒ y=243 > z=125 > x=64'],
  diagram:(step)=><svg viewBox="0 0 320 148" className="exam-svg" aria-label="2025第8题特值分组图">
   <rect x="8" y="8" width="304" height="132" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   {[['t = 2','x=1，y=1/3，z=1/125','x ＞ y ＞ z',teal],['t = 5','y=9，x=8，z=1','y ＞ x ＞ z',blue],['t = 8','y=243，z=125，x=64','y ＞ z ＞ x',orange]].map(([t,v,o,c],idx)=><g key={t}>
    <rect x="20" y={18+idx*39} width="280" height="31" rx="7" fill={idx===step?soft:'white'} stroke={idx===step?teal:'#d8e4ea'} strokeWidth={idx===step?1.8:1}/>
    <text x="46" y={38+idx*39} textAnchor="middle" fontSize="12" fontWeight="700" fill={c}>{t}</text>
    <text x="148" y={38+idx*39} textAnchor="middle" fontSize="12" fill="#2c4a56">{v}</text>
    <text x="260" y={38+idx*39} textAnchor="middle" fontSize="12" fontWeight="700" fill={c}>{o}</text>
   </g>)}
  </svg>
 },
 expCross:{
  full:'（2025 安徽新高考Ⅰ卷 第 8 题 · 100～120 严格证明）已知 2 + log₂x = 3 + log₃y = 5 + log₅z，严格证明 x > z > y 不可能成立。',
  tags:['x > y ⇔ t < 4.71','z > y ⇔ t > 9.30','两段区间无交集 ⇒ 不可能'],
  diagram:(step)=><svg viewBox="0 0 320 144" className="exam-svg" aria-label="2025第8题临界区间无交集图">
   <rect x="8" y="8" width="304" height="128" rx="10" fill="#f7fafc" stroke="#d4e2e8"/>
   <line x1="24" y1="76" x2="296" y2="76" stroke="#8aa0ab" strokeWidth="2"/>
   <rect x="24" y="42" width="106" height="24" rx="5" fill={soft} stroke={teal} strokeWidth={step>=0?2:1}/>
   <text x="77" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill={teal}>x ＞ y（t ＜ 4.71）</text>
   <rect x="210" y="42" width="86" height="24" rx="5" fill="#fdeee3" stroke={orange} strokeWidth={step>=1?2:1}/>
   <text x="253" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill={orange}>z ＞ y（t ＞ 9.30）</text>
   <circle cx="130" cy="76" r="4.5" fill="white" stroke={teal} strokeWidth="2"/>
   <circle cx="210" cy="76" r="4.5" fill="white" stroke={orange} strokeWidth="2"/>
   <text x="130" y="96" textAnchor="middle" fontSize="12" fill={teal} fontWeight="600">4.71</text>
   <text x="210" y="96" textAnchor="middle" fontSize="12" fill={orange} fontWeight="600">9.30</text>
   <text x="160" y="122" textAnchor="middle" fontSize="12" fontWeight="700" fill="#9c3a1a">中间存在空白区，两条件无法同时成立 ⇒ x ＞ z ＞ y 不可能</text>
  </svg>
 }
}

export function ExamWalkthrough({
 id,
 exam,
 ask,
 steps,
 result,
 visual,
 summaryText='展开可视化原题讲解与解析'
}:{
 id:string
 exam:string
 ask:string
 steps:string[]
 result:string
 visual?:ReactNode
 summaryText?:string
}){
 const meta=examCards[id]
 const [cur,setCur]=useState(0)
 const [showAll,setAll]=useState(false)
 const [showFig,setFig]=useState(false)
 const total=steps.length
 return <details className="walkthrough">
  <summary>{summaryText}</summary>
  <div className="wt-body">
   <MascotCard id={id} size="large" mood="think" richText={meta?.tags?.[Math.min(cur,(meta.tags.length||1)-1)]?`这一步重点看：${meta.tags[Math.min(cur,meta.tags.length-1)]}`:steps[cur]||ask}/>
   <div className="wt-card">
    <div className="wt-head"><span className="wt-badge">原题直看 · 不用翻试卷</span><small>{exam}</small></div>
    <p className="wt-stem"><Text text={meta?.full||ask}/></p>
    {meta?.tags&&<div className="wt-tags">{meta.tags.map((t,i)=><span key={i} className={i<=cur||showAll?'wt-tag on':'wt-tag'}>{t}</span>)}</div>}
   </div>
   {meta?.diagram&&<div className="wt-diagram">{meta.diagram(showAll?Math.max(0,total-1):cur)}</div>}
   {visual&&<div className="wt-figwrap">
    <button type="button" className="wt-figbtn" aria-pressed={showFig} onClick={()=>setFig(v=>!v)}>
     {showFig?'收起互动图示':'结合互动图示看原题'}
    </button>
    {showFig&&<div className="wt-figbox"><Enlarge>{visual}</Enlarge></div>}
   </div>}
   {total>0&&<div className="wt-steps">
    <div className="wt-bar">
     <span>{showAll?`全部 ${total} 步解析`:`第 ${cur+1} / ${total} 步`}</span>
     <div className="wt-nav">
      {!showAll&&<button type="button" disabled={cur===0} onClick={()=>setCur(c=>Math.max(0,c-1))}>上一步</button>}
      {!showAll&&<button type="button" disabled={cur>=total-1} onClick={()=>setCur(c=>Math.min(total-1,c+1))}>下一步</button>}
      <button type="button" onClick={()=>setAll(v=>!v)}>{showAll?'逐条看':'展开全部'}</button>
     </div>
    </div>
    {(showAll?steps:steps.slice(0,cur+1)).map((s,idx)=><div key={idx} className={!showAll&&idx===cur?'wt-step active':'wt-step'}>
     <b>第 {idx+1} 步</b><p><Text text={s}/></p>
    </div>)}
   </div>}
   <div className="explain wt-ans"><b>最终结论与核对：</b><Text text={result}/></div>
  </div>
 </details>
}
