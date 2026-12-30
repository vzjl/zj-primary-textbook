// 生成 V1.0 知识点地图数据：读取 kp-catalog 与教学大纲表格，补充 V1 六域、能力层级、重难点、常见错误与补救建议。
// 运行：node design/v1-src/build-map.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const PRIMARY = path.join(ROOT, 'primary')
const OUT = path.join(PRIMARY, 'src/content/grades/g2-t1/diagnosis/v1-map.json')
const GRADE_DIR = path.join(PRIMARY, 'src/content/grades/g2-t1')

const catalog = JSON.parse(fs.readFileSync(path.join(GRADE_DIR, 'diagnosis/kp-catalog.json'), 'utf8')).points
const lessonsKp = JSON.parse(fs.readFileSync(path.join(GRADE_DIR, 'diagnosis/lessons-kp.json'), 'utf8'))

const lessonTitle = new Map()
for (const subj of ['chinese', 'math']) {
  for (const f of fs.readdirSync(path.join(GRADE_DIR, subj))) {
    if (!f.endsWith('.json')) continue
    const l = JSON.parse(fs.readFileSync(path.join(GRADE_DIR, subj, f), 'utf8'))
    lessonTitle.set(l.id, l.title)
  }
}
const chaptersOf = new Map()
for (const [subj, map] of Object.entries({ chinese: lessonsKp.chinese, math: lessonsKp.math })) {
  void subj
  for (const [lid, kps] of Object.entries(map)) {
    for (const kp of kps) {
      if (!chaptersOf.has(kp)) chaptersOf.set(kp, [])
      const arr = chaptersOf.get(kp)
      if (!arr.some((x) => x.id === lid)) arr.push({ id: lid, title: lessonTitle.get(lid) || lid })
    }
  }
}

// ---- 数学大纲 §7.1：试卷 → 知识点映射（补充章节索引） ----
const mathMdEarly = fs.readFileSync(path.join(ROOT, 'design/数学二年级教学大纲.md'), 'utf8')
for (const line of mathMdEarly.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(p-math-w0\d)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|/)
  if (!m) continue
  const [, pid, ptitle, kplist] = m
  for (const raw of kplist.split(/[,，]/)) {
    const mm = raw.trim().match(/^(MA-[A-Z]{3})-(\d{3}(?:\/\d{3})*)$/)
    if (!mm) continue
    for (const num of mm[2].split('/')) {
      const kpId = `${mm[1]}-${num}`
      if (!chaptersOf.has(kpId)) chaptersOf.set(kpId, [])
      const arr = chaptersOf.get(kpId)
      if (!arr.some((x) => x.id === pid)) arr.push({ id: pid, title: ptitle.trim() })
      lessonTitle.set(pid, ptitle.trim())
    }
  }
}

// ---- 数学大纲表格（ID / 名称 / 前置 / 状态 / 来源） ----
const mathMd = fs.readFileSync(path.join(ROOT, 'design/数学二年级教学大纲.md'), 'utf8')
const mathRows = new Map()
for (const line of mathMd.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(MA-[A-Z]{3}-\d{3})\s*\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|/)
  if (!m) continue
  const [, id, name, pre, status, src] = m
  mathRows.set(id, { id, name: name.trim(), pre: pre.trim(), status: status.trim(), src: src.trim() })
}

function expandMathPre(id, pre) {
  if (!pre || pre === '—' || pre === '-') return []
  const out = []
  const prefix = id.slice(0, 6) // MA-NUM
  let lastPrefix = ''
  for (const part of pre.split(/[，,、/或]/)) {
    const p = part.trim()
    if (!p) continue
    let m
    if ((m = p.match(/MA-[A-Z]{3}-\d{3}/))) { out.push(m[0]); lastPrefix = m[0].slice(0, 6) }
    else if ((m = p.match(/^([A-Z]{3})-(\d{3})/))) { out.push(`MA-${m[1]}-${m[2]}`); lastPrefix = `MA-${m[1]}` }
    else if ((m = p.match(/^(\d{3})/))) out.push(`${lastPrefix || prefix}-${m[1]}`)
  }
  return [...new Set(out)].filter((x) => x !== id)
}

// ---- 语文大纲能力等级表（ID / 名称 / 二上等级 / 承载） ----
const cnMd = fs.readFileSync(path.join(ROOT, 'design/语文二年级教学大纲.md'), 'utf8')
const cnLevel = new Map()
for (const line of cnMd.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(CN-[A-Z]{3}-\d{3})\s*\|([^|]*)\|\s*(\d)\s*\|([^|]*)\|/)
  if (m) cnLevel.set(m[1], Number(m[3]))
}

const CN_PREREQ = {
  'CN-FOU-001': [], 'CN-FOU-002': ['CN-FOU-001'], 'CN-FOU-003': ['CN-FOU-001', 'CN-FOU-002'], 'CN-FOU-004': ['CN-FOU-003'],
  'CN-FOU-005': ['CN-FOU-001', 'CN-FOU-002'], 'CN-FOU-006': ['CN-FOU-005'], 'CN-FOU-007': ['CN-FOU-005', 'CN-FOU-006'], 'CN-FOU-008': ['CN-FOU-005'],
  'CN-WRD-001': ['CN-FOU-001'], 'CN-WRD-002': ['CN-FOU-002', 'CN-FOU-003', 'CN-WRD-001'], 'CN-WRD-003': ['CN-WRD-001'],
  'CN-WRD-004': ['CN-WRD-003'], 'CN-WRD-005': ['CN-WRD-004'], 'CN-WRD-006': ['CN-WRD-001', 'CN-WRD-003'],
  'CN-WRD-007': ['CN-WRD-001', 'CN-WRD-003'], 'CN-WRD-008': ['CN-WRD-001', 'CN-WRD-003'], 'CN-WRD-009': ['CN-WRD-003', 'CN-WRD-004'],
  'CN-WRD-010': ['CN-WRD-009'], 'CN-WRD-011': ['CN-WRD-004'], 'CN-WRD-012': ['CN-WRD-004', 'CN-WRD-005'],
  'CN-SEN-001': ['CN-WRD-004', 'CN-FOU-005'], 'CN-SEN-002': ['CN-REA-002', 'CN-WRD-003'], 'CN-SEN-003': ['CN-SEN-001', 'CN-WRD-012'],
  'CN-SEN-004': ['CN-SEN-001'], 'CN-SEN-005': ['CN-SEN-001', 'CN-SEN-003'], 'CN-SEN-006': ['CN-SEN-001'],
  'CN-SEN-007': ['CN-SEN-001', 'CN-SEN-006'], 'CN-SEN-008': ['CN-SEN-001'], 'CN-SEN-009': ['CN-SEN-001', 'CN-WRD-012'],
  'CN-SEN-010': ['CN-SEN-001', 'CN-SEN-005'],
  'CN-REA-001': ['CN-FOU-005', 'CN-WRD-001'], 'CN-REA-002': ['CN-WRD-003', 'CN-REA-001'], 'CN-REA-003': ['CN-SEN-001', 'CN-REA-002'],
  'CN-REA-004': ['CN-REA-001', 'CN-REA-003'], 'CN-REA-005': ['CN-REA-004'], 'CN-REA-006': ['CN-REA-003', 'CN-REA-004'],
  'CN-REA-007': ['CN-REA-004'], 'CN-REA-008': ['CN-REA-004', 'CN-REA-005'],
  'CN-EXP-001': ['CN-REA-006', 'CN-EXP-006'], 'CN-EXP-002': ['CN-EXP-001', 'CN-WRD-012'], 'CN-EXP-003': ['CN-EXP-001', 'CN-EXP-002'],
  'CN-EXP-004': ['CN-EXP-002'], 'CN-EXP-005': ['CN-EXP-002'], 'CN-EXP-006': ['CN-WRD-005', 'CN-SEN-004'],
  'CN-WRI-001': ['CN-SEN-006'], 'CN-WRI-002': ['CN-WRI-001', 'CN-REA-007'], 'CN-WRI-003': ['CN-SEN-009', 'CN-WRI-001'],
  'CN-WRI-004': ['CN-WRI-001'], 'CN-WRI-005': ['CN-SEN-001'], 'CN-WRI-006': ['CN-WRI-005', 'CN-SEN-004'],
  'CN-WRI-007': ['CN-WRI-005'], 'CN-WRI-008': ['CN-WRI-005'],
}

// [常见错误, 补救/讲解建议]
const CN_EXTRA = {
  'CN-FOU-001': ['认字靠猜、拼音回生；会读不会用。', '每天抽 10 个生字看字读音，把字放回词语和句子。'],
  'CN-FOU-002': ['笔顺颠倒、字形结构写散。', '书空 + 描红，只盯关键笔画，按笔顺规则分类练。'],
  'CN-FOU-003': ['偏旁部首混淆，不会用偏旁推字义。', '偏旁表义归类（三点水、言字旁、日字旁），做偏旁家族图。'],
  'CN-FOU-004': ['部首找错、剩余笔画数不清、查字慢。', '查字三步：定部首 → 数笔画 → 按页码查；每天查 2 个字。'],
  'CN-FOU-005': ['添字漏字、回读、停顿多。', '每天 10 分钟指读；不认识的字圈出来，读完再认。'],
  'CN-FOU-006': ['一个调子读到底，分不清人物语气。', '分角色读；标出感叹号、问号和人物说话词。'],
  'CN-FOU-007': ['读成念散文、没有节奏，把诗句读破。', '按节奏斜线跟读，先听范读再拍手读。'],
  'CN-FOU-008': ['默读时动唇出声、用手指，读不进内容。', '短段落默读 1 分钟，读完说出一句话内容。'],
  'CN-WRD-001': ['会读不会认，换语境就不认识。', '五级认读：看字读音 → 组词 → 入句 → 辨析 → 书写。'],
  'CN-WRD-002': ['同音字代替、多笔少笔、结构分家。', '每天听写 5 个词，错字进档案；先读词再写。'],
  'CN-WRD-003': ['只记读音不记字义，组词张冠李戴。', '字义配词句，一字多词做对比。'],
  'CN-WRD-004': ['只会一个词、组出来的不是词语。', '一字开花，每天 3 个字各说 2 个词。'],
  'CN-WRD-005': ['词义懂但放进句子选错。', '近义词语境对比，把词放回句子读。'],
  'CN-WRD-006': ['形近字半边推断，清/晴/情/请混用。', '偏旁表义辨析，错字入档案并组词对比。'],
  'CN-WRD-007': ['同音字凭音写，做/坐/座、再/在混用。', '同音字按字义归类，配句子判断。'],
  'CN-WRD-008': ['多音字只记一个读音，不结合词义。', '多音字词表：每个音配两个词，放句子里读。'],
  'CN-WRD-009': ['近义词只会重复原词，用词不准确。', '近义词成对卡 + 例句，先说再写。'],
  'CN-WRD-010': ['只会「不 + 原词」，反义词对错。', '反义词对子卡，配动作和情境理解。'],
  'CN-WRD-011': ['量词乱用（一只马、一头鸟）。', '量词配事物图片，积累 20 组常搭配。'],
  'CN-WRD-012': ['叠词、成语记不牢，写话干巴。', '按主题积累（颜色、动作、天气），每天写一句。'],
  'CN-SEN-001': ['只认字面，不会联系上下文。', '抓关键词、联系上下文和生活说句意。'],
  'CN-SEN-002': ['按字面理解词语，忽略语境。', '换词比较：把加点词换成近义词，句意变了吗？'],
  'CN-SEN-003': ['扩写太空泛，只会加「很」「非常」。', '从「什么样的、怎么样地」两个方向扩写并比较。'],
  'CN-SEN-004': ['顺序颠倒，排完不回读。', '找主语 → 找时间地点 → 找怎样做，排完读一遍。'],
  'CN-SEN-005': ['仿写只换词不换结构。', '先分析例句结构，再换内容仿写。'],
  'CN-SEN-006': ['问号、感叹号、句号乱用。', '读语气定标点：疑问升调、感叹强烈。'],
  'CN-SEN-007': ['反问句理解成字面意思。', '反问变陈述练习：还用治？= 不用治。'],
  'CN-SEN-008': ['把/被字句互换时宾语和动作位置乱。', '公式：把 A 怎么样；A 被谁怎么样。'],
  'CN-SEN-009': ['比喻不贴切，本体喻体没有相似点。', '先说相似点：弯弯的月亮像小船，因为都弯弯的。'],
  'CN-SEN-010': ['关联词搭配错、意思不完整。', '关联词配对卡，说半句让孩子补全。'],
  'CN-REA-001': ['添字漏字、读错字，读不通顺。', '指读 + 听读对照，每天读一段新课文。'],
  'CN-REA-002': ['生词跳过不查，影响理解。', '读前标生词，读中联系上下文猜，读完查证。'],
  'CN-REA-003': ['长句读不懂，不会拆句子。', '长句拆成短句：谁 + 做什么。'],
  'CN-REA-004': ['凭印象答，不回原文找。', '指读原句、圈关键词；答案必须能在原文找到。'],
  'CN-REA-005': ['只答情节，不联系人物想法和原因。', '追问「为什么」「他心里怎么想」，找依据句。'],
  'CN-REA-006': ['概括成背诵或只说一个词。', '谁 + 做什么 + 结果，用一两句话说清。'],
  'CN-REA-007': ['只看文字不看图，图文信息对不上。', '先看图说说看到什么，再读文字找对应。'],
  'CN-REA-008': ['答对却指不出依据句。', '每题追问「哪句话告诉你的」，用横线画出。'],
  'CN-EXP-001': ['复述变成背课文或遗漏关键事件。', '给顺序词支架：先…接着…最后…，合上书说。'],
  'CN-EXP-002': ['只说一两个词，句子不完整。', '五要素句式：什么时候 + 和谁 + 在哪 + 做什么 + 感受。'],
  'CN-EXP-003': ['想象不合理，不敢开口。', '给开头和画面，先口头编再补细节。'],
  'CN-EXP-004': ['不会提要求、不会回应拒绝。', '角色扮演：商量时说明理由、问对方意见。'],
  'CN-EXP-005': ['只夸「你真棒」，不具体。', '具体行为 + 我的感受：你帮我捡书，我觉得很温暖。'],
  'CN-EXP-006': ['顺序词乱用，事情说不清。', '用「先、接着、然后、最后」说一件小事。'],
  'CN-WRI-001': ['一段到底、标点缺失、开头不空两格。', '写话格式三看：空两格、标点占格、一句一句写。'],
  'CN-WRI-002': ['漏时间地点，写偏图意。', '看图四问：什么时候、谁、在哪、做什么。'],
  'CN-WRI-003': ['好像/真像用错，没有相似点。', '先找相似点再写，写完读一读通不通。'],
  'CN-WRI-004': ['留言条称呼、正文、署名日期格式错。', '对照样例写：称呼顶格、正文空两格、署名日期右下。'],
  'CN-WRI-005': ['句子缺主语或写半句。', '写前说完整句，写完检查有没有「谁做什么」。'],
  'CN-WRI-006': ['句子堆在一起，没有顺序。', '按时间顺序排句子，用顺序词连接。'],
  'CN-WRI-007': ['只叙事不写感受，结尾生硬。', '结尾加一句「我觉得……／真开心」，从事件自然引出。'],
  'CN-WRI-008': ['写完不读不改，错字病句多。', '三步改：读一遍、改错字、补标点。'],
}

const MA_EXTRA = {
  'MA-NUM-001': ['进位忘加 1、退位忘减 1，说不清算理。', '小棒捆十演示进位；每天 5 道并说先个位再十位。'],
  'MA-NUM-002': ['读数写作混淆、比较大小只看个位。', '计数器摆数，读写分离；比较先比十位。'],
  'MA-NUM-003': ['整十数加减把十位和个位混算。', '整十数只算十位，添 0 得结果；口算说过程。'],
  'MA-NUM-004': ['数位没对齐、忘记进位。', '竖式三检查：对齐、个位起算、进位标记。'],
  'MA-NUM-005': ['退位后十位忘减 1、被减数中间处理错。', '退位点标记；用小棒拆十验证。'],
  'MA-NUM-006': ['运算顺序乱、中间结果记错。', '从左往右，中间结果写下来。'],
  'MA-NUM-007': ['小括号先算被忽略。', '先看有没有括号，有括号先算括号里的。'],
  'MA-NUM-008': ['估算方法不清，验算流于形式。', '四舍五入到整十估一估，再用逆运算验算。'],
  'MA-NUM-009': ['数位顺序错、中间有 0 不会读。', '数位表摆数，从高位读起，中间 0 要读。'],
  'MA-NUM-010': ['位数多先看最高位，近似数不知看哪一位。', '先比位数再比最高位；近似数看尾数最高位。'],
  'MA-NUM-011': ['连续进位/退位出错。', '竖式分步标记进位退位，先估后算。'],
  'MA-MUL-001': ['口诀混记、乘法与加法意义混淆。', '几个几画图列式，口诀按组每天读背。'],
  'MA-MUL-002': ['读作写成符号、各部分名称混。', '读算式、写算式对照；说各部分名称。'],
  'MA-MUL-003': ['5 的口诀不熟，五五二十五写错。', '5 个 5 个数，口诀接龙。'],
  'MA-MUL-004': ['2、3、4 的口诀颠倒、得数错。', '对口令，每天 5 分钟口诀卡。'],
  'MA-MUL-005': ['6 的口诀与加减法混淆。', '6 个 6 个数；口诀配点子图。'],
  'MA-MUL-006': ['7、8、9 口诀不熟，七八五十六记错。', '分块记忆：7 的口诀 → 8 → 9，每天复习错题。'],
  'MA-MUL-007': ['乘加乘减顺序错，先算加减。', '先乘后加减，画图看多几少几。'],
  'MA-MUL-008': ['等分除与包含除分不清。', '小棒两种分法对比：平均分成几份 vs 每份几个。'],
  'MA-MUL-009': ['用口诀求商找错口诀。', '想乘法算除法：几乘 6 得 24。'],
  'MA-MUL-010': ['7～9 口诀求商慢或错。', '口诀表倒背，每天 10 道限时口算。'],
  'MA-MUL-011': ['两步问题只算一步。', '先求什么再求什么；画两步关系图。'],
  'MA-MUL-012': ['余数比除数大、竖式商错。', '余数必须比除数小；用小棒分验证。'],
  'MA-MEA-001': ['不知道统一单位的必要，测量结果不统一。', '用不同物体量同一张桌，体会结果不同。'],
  'MA-MEA-002': ['尺子 0 刻度没对齐、读数不估读。', '测量三步：对齐 0、看另一端、读刻度。'],
  'MA-MEA-003': ['米和厘米换算出错，单位选错。', '1 米 = 100 厘米；用身高、门高建立参照。'],
  'MA-MEA-004': ['线段画不直、端点漏标、长度不对。', '线段两要素：直的、两个端点；用尺画定长。'],
  'MA-MEA-005': ['单位选择凭感觉、不会估测。', '先估再量，建立 1 厘米、1 米参照。'],
  'MA-MEA-006': ['拃长不固定，估计偏差大。', '量一拃实际长度，用固定身体尺估。'],
  'MA-MEA-007': ['时针读数看错、半时读成整时。', '拨钟面：分针指 12 整时，指 6 半时。'],
  'MA-MEA-008': ['分针读成几时、时和分进率错。', '分针走一小格 1 分、一大格 5 分；1 时 = 60 分。'],
  'MA-MEA-009': ['克与千克进率混，估重无参照。', '1 千克 = 1000 克；掂一掂 1 千克物品。'],
  'MA-GEO-001': ['角的大小与边长混淆，找不准顶点和边。', '摸角：一个顶点两条边；用活动角比大小。'],
  'MA-GEO-002': ['直角辨认不出、锐角钝角弄反。', '三角尺直角去比，比直角小是锐角、大是钝角。'],
  'MA-GEO-003': ['视角混淆，把正面看成上面。', '实物从不同方向看并画下来。'],
  'MA-GEO-004': ['方向相对关系乱，图上方向错。', '上北下南左西右东；说「A 在 B 的哪面」并验证。'],
  'MA-GEO-005': ['平移旋转分不清，轴对称图形找错。', '动手转一转、折一折；判断沿直线移动还是绕点转。'],
  'MA-GEO-006': ['平面图形认错、边数不清。', '摸一摸、数一数边和角，分类摆放。'],
  'MA-GEO-007': ['拼组时漏数或多数小图形。', '拼一拼再数，按形状分类计数。'],
  'MA-REL-001': ['几个几说不清，加法改乘法出错。', '相同加数连加写乘法；画图数一数。'],
  'MA-REL-002': ['等分除与包含除混淆。', '动手分：平均分成几份 / 每几个一份，说区别。'],
  'MA-REL-003': ['看见「多」「少」套口诀，弄错谁多谁少。', '画线段图，先问谁和谁比、谁多。'],
  'MA-REL-004': ['倍数关系不会找标准量。', '是几倍 = 有几个这样的一份；画图对比。'],
  'MA-REL-005': ['单价、数量、总价关系混。', '购物情境：买几件多少钱，总价 = 单价 × 数量。'],
  'MA-REL-006': ['两步题只做一步、中间量找错。', '分步说先求什么再求什么，写中间问题。'],
  'MA-REL-007': ['余数如何处理不理解。', '分一分看余下几个，商和余数分别表示什么。'],
  'MA-LOG-001': ['分类标准不明确、重复遗漏。', '先定标准再分类，检查每样东西只进一类。'],
  'MA-LOG-002': ['多维分类漏层，不会换标准。', '按颜色/形状/用途逐层分，说分类标准。'],
  'MA-LOG-003': ['列举无序，重复或遗漏。', '固定十位、按顺序写，做到不重不漏。'],
  'MA-LOG-004': ['只找差值，不验证后面。', '看相邻两数差或倍数，验证后再填。'],
  'MA-LOG-005': ['条件漏用、推理无依据。', '列出条件逐条用，说清「因为…所以…」。'],
  'MA-LOG-006': ['数据不会整理，图表读不懂。', '先数一数再制表，看表回答问题。'],
  'MA-EXP-001': ['图式和算式对不上。', '先画图分类，再写数；图表与算式互相解释。'],
  'MA-EXP-002': ['竖式格式不规范，数位错位。', '写竖式三对齐：相同数位、等号、进位标记。'],
  'MA-EXP-003': ['会算不会说，说不清算理。', '每天 1 题说算法：先…再…因为…。'],
  'MA-EXP-004': ['口诀会背但不会用符号表达规律。', '观察口诀表规律，用算式写出来。'],
  'MA-EXP-005': ['数据收集不完整、图表表示错。', '先收集再整理，按类计数画图。'],
  'MA-APP-001': ['读题不清，拿数就加或减。', '五步法：读题 → 提取已知问题 → 画图 → 列式 → 检查。'],
  'MA-APP-002': ['单位不统一、测量结果无法比较。', '先统一单位再计算，写清单位。'],
  'MA-APP-003': ['两步购物问题只算一步。', '先求总价再求找零，分步列式。'],
  'MA-APP-004': ['路线顺序乱、方向说错。', '画路线图，按方向词描述。'],
  'MA-APP-005': ['估计与实际差太多。', '先估再量，记录误差。'],
  'MA-APP-006': ['图表数据读错、统计结论无依据。', '看图找数据，结论要有数据支撑。'],
}

const CN_HARD = new Set(['CN-FOU-004', 'CN-WRD-006', 'CN-WRD-007', 'CN-WRD-008', 'CN-SEN-004', 'CN-SEN-007', 'CN-SEN-009', 'CN-REA-005', 'CN-REA-006', 'CN-REA-008', 'CN-EXP-001', 'CN-WRI-002', 'CN-WRI-006', 'CN-WRI-007'])
const MA_HARD = new Set(['MA-NUM-001', 'MA-NUM-004', 'MA-NUM-005', 'MA-NUM-006', 'MA-MUL-001', 'MA-MUL-006', 'MA-MUL-008', 'MA-MUL-011', 'MA-REL-003', 'MA-REL-006', 'MA-APP-001', 'MA-LOG-003', 'MA-MEA-005', 'MA-GEO-002', 'MA-APP-003', 'MA-GEO-004'])
const MA_FOCUS = new Set(['MA-NUM-002', 'MA-NUM-003', 'MA-NUM-007', 'MA-MUL-002', 'MA-MUL-003', 'MA-MUL-004', 'MA-MUL-005', 'MA-MUL-007', 'MA-MUL-009', 'MA-MUL-010', 'MA-MEA-002', 'MA-MEA-003', 'MA-MEA-007', 'MA-MEA-008', 'MA-REL-001', 'MA-REL-002', 'MA-REL-004', 'MA-REL-005', 'MA-LOG-001', 'MA-LOG-002', 'MA-LOG-004', 'MA-LOG-005', 'MA-EXP-002', 'MA-EXP-003', 'MA-APP-002'])
const MA_ABILITY = {
  'MA-NUM-002': '理解', 'MA-NUM-003': '理解', 'MA-NUM-007': '理解',
  'MA-MUL-001': '理解', 'MA-MUL-002': '理解', 'MA-MUL-008': '理解',
  'MA-REL-001': '理解', 'MA-REL-002': '理解', 'MA-REL-006': '迁移', 'MA-MUL-011': '迁移',
  'MA-EXP-001': '理解', 'MA-EXP-004': '理解', 'MA-APP-001': '理解', 'MA-APP-003': '迁移', 'MA-APP-004': '迁移', 'MA-APP-005': '迁移',
  'MA-LOG-001': '理解', 'MA-LOG-004': '运用', 'MA-GEO-006': '认识', 'MA-GEO-007': '认识',
}

const CN_DOMAIN_OVERRIDE = {
  'CN-FOU-004': '识字写字', 'CN-FOU-005': '阅读理解', 'CN-FOU-006': '阅读理解', 'CN-FOU-007': '阅读理解', 'CN-FOU-008': '阅读理解',
}
function cnDomain(id) {
  if (CN_DOMAIN_OVERRIDE[id]) return CN_DOMAIN_OVERRIDE[id]
  const block = id.slice(3, 6)
  if (block === 'FOU') return '识字写字'
  if (block === 'WRD') return ['004', '005', '009', '010', '011', '012'].includes(id.slice(-3)) ? '词语积累' : '识字写字'
  if (block === 'SEN') return '句子运用'
  if (block === 'REA') return '阅读理解'
  if (block === 'EXP') return '口语表达'
  return '写话习作'
}
function maDomain(id) {
  const block = id.slice(3, 6)
  if (block === 'NUM' || (block === 'MUL' && !['008', '011'].includes(id.slice(-3)))) return '数与运算'
  if (block === 'MUL' || block === 'REL') return '数量关系'
  if (block === 'MEA') return '量与测量'
  if (block === 'GEO') return '图形与几何'
  if (block === 'LOG') return '逻辑推理'
  return '数学应用'
}
const ABILITY_CN = ['认识', '认识', '理解', '运用', '迁移']

const points = []
for (const p of catalog) {
  const id = p.kpId
  if (p.subject === 'chinese') {
    const lv = cnLevel.has(id) ? cnLevel.get(id) : 0
    const extra = CN_EXTRA[id]
    if (!extra) throw new Error(`缺 CN_EXTRA: ${id}`)
    const hard = CN_HARD.has(id)
    const importance = hard ? (lv >= 2 ? '重点·难点' : '难点') : lv >= 2 ? '重点' : '一般'
    points.push({
      kpId: id,
      subject: 'chinese',
      name: p.name,
      domain: cnDomain(id),
      textbook: lv >= 1 ? '二上' : '二下',
      ability: ABILITY_CN[lv] ?? '认识',
      levelNow: lv,
      prerequisites: CN_PREREQ[id] ?? [],
      chapters: chaptersOf.get(id) ?? [],
      importance,
      commonError: extra[0],
      remedy: extra[1],
    })
  } else {
    const row = mathRows.get(id)
    const extra = MA_EXTRA[id]
    if (!extra) throw new Error(`缺 MA_EXTRA: ${id}`)
    const statusRaw = row?.status ?? '已有'
    let status = '已有'
    let textbook = '二上'
    if (statusRaw.startsWith('补齐')) { status = '补齐'; textbook = '二上' } else if (statusRaw.startsWith('二下')) { status = '二下'; textbook = '二下' } else if (statusRaw.startsWith('衔接')) { status = '衔接'; textbook = '前置（一上）' } else if (statusRaw.startsWith('已有')) { status = '已有' }
    const ability = MA_ABILITY[id] ?? (status === '补齐' ? '理解' : status === '已有' ? '运用' : '认识')
    const hard = MA_HARD.has(id)
    const importance = hard ? (status === '已有' ? '重点·难点' : '难点') : MA_FOCUS.has(id) ? '重点' : '一般'
    points.push({
      kpId: id,
      subject: 'math',
      name: p.name,
      domain: maDomain(id),
      textbook,
      status,
      ability,
      prerequisites: row ? expandMathPre(id, row.pre) : [],
      chapters: chaptersOf.get(id) ?? [],
      importance,
      commonError: extra[0],
      remedy: extra[1],
    })
  }
}

const ids = new Set(points.map((p) => p.kpId))
for (const p of points) {
  p.prerequisites = p.prerequisites.filter((x) => ids.has(x) && x !== p.kpId)
}

// 学校教材已确认：浙江省人教版 2025 新版二年级上册。
// 数学知识点中未出现在 26 节同步课时映射里的，均标为 supplement（经典版补充或前置衔接），不参与同步诊断。
const mathMapped = new Set(Object.values(lessonsKp.math).flat())
for (const p of points) {
  if (p.subject !== 'math') continue
  p.track = mathMapped.has(p.kpId) ? 'sync' : 'supplement'
  if (p.track === 'supplement' && p.status !== '衔接' && p.status !== '二下') p.status = '补齐'
}

const DOMAINS = {
  chinese: [
    { no: '01', name: '识字写字', desc: '拼音与字音、常用字认读、笔画与偏旁、形近字与同音字、生字规范书写', priority: '常用字认读与书写 → 词语理解与语境运用' },
    { no: '02', name: '词语积累', desc: '组词扩词、近义反义、量词搭配、词语积累与语境选词', priority: '组词 → 理解字义 → 近义反义 → 语境选词' },
    { no: '03', name: '句子运用', desc: '完整句子、句子排序、扩句仿写、标点、句意理解、反问句与比喻句', priority: '读懂句子 → 排序与扩写 → 仿写与句式' },
    { no: '04', name: '阅读理解', desc: '朗读感知、词语语境理解、提取信息、事件顺序、推断原因、概括内容、证据意识', priority: '提取信息 → 事件顺序 → 推断与概括 → 指出依据句' },
    { no: '05', name: '口语表达', desc: '完整叙述、复述故事、按顺序说、描述、想象表达、商量与称赞', priority: '说完整句 → 按顺序说 → 复述与描述' },
    { no: '06', name: '写话习作', desc: '写话格式、看图写话、连句成段、写出感受、修改检查', priority: '写完整句 → 格式标点 → 写感受与修改' },
  ],
  math: [
    { no: '01', name: '数与运算', desc: '100 以内数的认识与数位、进位加、退位减、连加连减混合、表内乘法与除法', priority: '数位与加减算理 → 表内乘法 → 乘除求商' },
    { no: '02', name: '量与测量', desc: '厘米与米、长度估测、线段、钟面整时半时与几时几分', priority: '厘米米 → 单位选择与估测 → 时间' },
    { no: '03', name: '图形与几何', desc: '角与直角、观察物体、方向与位置、图形运动、平面图形', priority: '角的认识 → 观察物体 → 方向位置' },
    { no: '04', name: '数量关系', desc: '几个几、平均分、相差关系（比多比少）、两步问题、倍与总价', priority: '几个几 → 平均分 → 比多比少 → 两步问题' },
    { no: '05', name: '逻辑推理', desc: '分类、找规律、搭配、条件推理、统计初步', priority: '分类 → 找规律 → 搭配与推理' },
    { no: '06', name: '数学应用', desc: '读题提取信息、画图分析、列式计算、检查与估算、表达算理', priority: '读题画图 → 五步建模 → 说理与检查' },
  ],
}

const out = {
  version: '1.0',
  gradeId: 'g2-t1',
  source: 'design/数学二年级教学大纲.md、design/语文二年级教学大纲.md、kp-catalog.json、lessons-kp.json',
  note: '教材基线已确认：浙江省人教版 2025 新版二年级上册（数学 26 节、语文 35 节）。数学 track=sync 为 2025 新版同步知识点；track=supplement 为经典版补充或前置衔接（如 100 以内加减、角与观察物体、认识时间、搭配），不计入教材同步掌握度与复习计划，只作了解与补充练习。',
  domains: DOMAINS,
  points,
}

fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n', 'utf8')
const cnt = (s, d) => points.filter((p) => p.subject === s && p.domain === d).length
console.log('wrote', OUT, 'points', points.length)
for (const s of ['chinese', 'math']) {
  console.log(s, DOMAINS[s].map((d) => `${d.name}:${cnt(s, d.name)}`).join(' '))
}
