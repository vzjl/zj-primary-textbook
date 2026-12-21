import hakimiFull from './assets/mascot/hakimi-full.webp'
import hakimiChibi from './assets/mascot/hakimi-chibi.webp'
import hakimiHappy from './assets/mascot/hakimi-chibi-happy.webp'
import hakimiSad from './assets/mascot/hakimi-chibi-sad.webp'
import hakimiThink from './assets/mascot/hakimi-chibi-think.webp'
import fishFull from './assets/mascot/fish-full.webp'
import fishChibi from './assets/mascot/fish-chibi.webp'
import fishHappy from './assets/mascot/fish-chibi-happy.webp'
import fishSad from './assets/mascot/fish-chibi-sad.webp'
import fishThink from './assets/mascot/fish-chibi-think.webp'
import claudeFull from './assets/mascot/claude-full.webp'
import claudeChibi from './assets/mascot/claude-chibi.webp'
import claudeHappy from './assets/mascot/claude-chibi-happy.webp'
import claudeSad from './assets/mascot/claude-chibi-sad.webp'
import claudeThink from './assets/mascot/claude-chibi-think.webp'
import dragonFull from './assets/mascot/dragon-full.webp'
import dragonChibi from './assets/mascot/dragon-chibi.webp'
import dragonHappy from './assets/mascot/dragon-chibi-happy.webp'
import dragonSad from './assets/mascot/dragon-chibi-sad.webp'
import dragonThink from './assets/mascot/dragon-chibi-think.webp'

export type PersonaId='hakimi'|'fish'|'claude'|'gpt'
export type Mood='idle'|'happy'|'sad'|'think'

type PersonaInfo={
 name:string
 full:string
 faces:Record<Mood,string>
 hintLead:string
}

export const personas:Record<PersonaId,PersonaInfo>={
 hakimi:{
  name:'哈基米',
  full:hakimiFull,
  faces:{idle:hakimiChibi,happy:hakimiHappy,sad:hakimiSad,think:hakimiThink},
  hintLead:'看这里呀：'
 },
 fish:{
  name:'大肥鱼',
  full:fishFull,
  faces:{idle:fishChibi,happy:fishHappy,sad:fishSad,think:fishThink},
  hintLead:'提示来啦：'
 },
 claude:{
  name:'Claude',
  full:claudeFull,
  faces:{idle:claudeChibi,happy:claudeHappy,sad:claudeSad,think:claudeThink},
  hintLead:'关键一步：'
 },
 gpt:{
  name:'GPT',
  full:dragonFull,
  faces:{idle:dragonChibi,happy:dragonHappy,sad:dragonSad,think:dragonThink},
  hintLead:'抓核心：'
 }
}

export const byLesson:Record<string,PersonaId>={
 dataTable:'hakimi',classicProb:'hakimi',logicUse:'hakimi',median:'hakimi',sets:'hakimi',complement:'hakimi',subset:'hakimi',
 negative:'hakimi',fraction:'hakimi',common:'hakimi',root:'hakimi',expand:'hakimi',
 balance:'hakimi',factor:'hakimi',coordinates:'hakimi',basis:'hakimi',input:'hakimi',
 sequence:'hakimi',power:'hakimi',radian:'hakimi',midpoint:'hakimi',axes:'hakimi',
 chance:'fish',stop:'fish',complex:'fish',mirror:'fish',squareI:'fish',divideI:'fish',
 wind:'fish',vector:'fish',ratio:'fish',cancel:'fish',sumDiff:'fish',seqSum:'fish',special:'fish',
 trig:'fish',quad:'fish',quadIneq:'fish',period:'fish',line:'fish',rate:'fish',reverse:'fish',derivMono:'fish',
 natural:'fish',log:'fish',parabola:'fish',ellipse:'fish',focus26:'fish',lineConic:'fish',
 point24:'fish',corner25:'fish',hyper:'fish',standard:'fish',cone:'fish',
 parallel:'claude',normal:'claude',pyramid:'claude',vecCoord:'claude',rec:'claude',hinge:'claude',
 domain:'claude',expMono:'claude',logOps:'claude',expectVal:'claude',chiSquare:'claude',derivExt:'claude',amgm:'claude',normalDist:'claude',counting:'claude',doubleAngle:'claude',wave:'claude',tancenter:'claude',
 cosine:'claude',twice:'claude',slope:'claude',diff:'claude',tangent:'claude',
 circle:'claude',addition:'claude',area:'claude',even:'claude',tail:'claude',
 rise:'claude',sign:'claude',
 expBridge:'gpt',piece:'gpt',turn:'gpt',distance:'gpt',vecNormal:'gpt',vietaChord:'gpt',compFunc:'gpt',commonTan:'gpt',order:'gpt',
 expCross:'gpt',seqSplit:'gpt',seqShift:'gpt',derivParam:'gpt',conicFixed:'gpt',funcZero:'gpt',circumSphere:'gpt',speed:'gpt',extend:'gpt',conditional:'gpt',angle:'gpt',
 graphs:'gpt',main:'gpt',practice:'gpt',paper:'gpt',transfer:'gpt',recall:'gpt'
}

export const byStage:PersonaId[]=['hakimi','fish','claude','gpt','gpt']
export const stageHints=['从读数、辨符号和一步计算起步，先点开图试着动一动手～','把两三个步骤连起来，稳稳拿下常见大题的第一问。','这一段聚焦单调性、对数运算、余弦定理与切线，把每步依据理顺。','跨步骤综合推理：盯紧题目给的衔接条件，把前后两问串起来。','高阶参数、临界点与压轴拆解，抓住不变量和边界条件。']
