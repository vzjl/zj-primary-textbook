import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { foundations } from '../src/foundations.ts'
import { units } from '../src/units.ts'
import { groups, mods, paths } from '../src/catalogData.ts'
import { courses } from '../src/content.ts'
import { sample } from '../src/sample.ts'
import { checks as paperChecks } from '../src/paperChecks.ts'
import { parts } from '../src/courseParts.ts'
import { models, sequence, skills } from '../src/advanced/data.ts'
import { numeric, recall } from '../src/recallData.ts'
import { expectedRecallAnswers } from './recall-answers.mjs'

const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
const source = (dir, pattern) => readdirSync(dir).filter(name => pattern.test(name)).map(name => read(dir + '/' + name)).join('\n')
const errors = []
const require = (pass, context) => { if (!pass) errors.push(context) }
const present = value => typeof value === 'string' && !!value.trim()
const sameNumber = (a,b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b) < 1e-8
function unique(ids, label) {
  require(new Set(ids).size === ids.length, `${label}内有重复 ID`)
}
function definitionIds(text, pattern) {
  return [...text.matchAll(pattern)].map(match => match[1])
}
const definitions = definitionIds(source('src/foundations', /^(?!types\.ts$).*\.ts$/), /^(\w+):\{/gm)
const factoryIds = definitionIds(source('src/recall', /^(?!types\.ts$).*\.ts$/), /^ (\w+):[^(]*\(/gm)
const mathFigureSources = source('src/quizFigures', /^(?!drawing\.tsx$).*\.tsx$/)
const figureBodies = [...mathFigureSources.matchAll(/^ (\w+):.*=> \{\n([\s\S]*?)^ },/gm)]
const parameters = Object.fromEntries(figureBodies.map(([,id,body]) => [
  id, Object.fromEntries([...body.matchAll(/\b(num|str)\(params,\s*['"]([^'"]+)['"]/g)].map(([,kind,name])=>[name,kind==='num'?'number':'string'])),
]))
const unitsIds = definitionIds(read('src/units.ts'), /^(\w+):\s*\{/gm)
  .concat(definitionIds(read('src/units.ts'), /^units\.(\w+)\s*=\s*\{/gm))
unique(definitions, '基础题库')
unique(factoryIds, '换数题库')
unique(unitsIds, '进阶题库')
unique(figureBodies.map(x=>x[1]), 'SVG 自测图')
require(definitions.length === Object.keys(foundations).length, '基础题库定义与加载结果不一致')
require(factoryIds.length === definitions.length && factoryIds.every(id=>Object.hasOwn(foundations,id)), '换数题库的 ID 与基础题库不一致')
require(unitsIds.length === Object.keys(units).length, '进阶题库定义与加载结果不一致')
require(!Object.keys(units).some(id=>Object.hasOwn(foundations,id)), '基础和进阶题库存在同 ID')

const liveSource = read('src/Live.tsx')
const modelNames = [...liveSource.match(/export type Model=([^\r\n]+)/)[1].matchAll(/'(\w+)'/g)].map(match => match[1])
const assetRefs = [...liveSource.matchAll(/^import \w+ from '([^']+)\?raw'/gm)].map(match => resolve('src',match[1]))
for(const path of assetRefs) require(existsSync(path), '本地互动模型资源缺失')
for(const name of ['dragon','fish','hakimi','claude']) {
  for(const pose of ['chibi','chibi-happy','chibi-sad','chibi-think','full']) {
    require(existsSync(`src/assets/mascot/${name}-${pose}.webp`), `助教素材缺失 ${name}-${pose}`)
  }
}

function figureRules(figures, context, answer) {
  const result = []
  for (const [slot, spec] of Object.entries(figures || {})) {
    require(['stem','helper','onWrong','solution'].includes(slot), `${context}：未知图形槽位 ${slot}`)
    result.push({slot,kind:spec.kind,...('id' in spec?{id:spec.id}:{})})
    if (spec.kind === 'quiz') {
      require(Object.hasOwn(parameters,spec.id), `${context}：未注册题图 ${spec.id}`)
      for (const [key,arg] of Object.entries(spec.params || {})) {
        require(parameters[spec.id]?.[key] === typeof arg &&
          (typeof arg !== 'number' || Number.isFinite(arg)), `${context}：图形参数 ${spec.id}.${key} 无效`)
      }
      const p = spec.params || {}
      if ('sigma' in p) require(p.sigma > 0, `${context}：正态图标准差必须为正`)
      if ('l' in p && 'r' in p) require(p.l < p.r, `${context}：图形区间端点顺序错误`)
      if ('a2' in p && 'b2' in p) require(p.a2 >= p.b2 && p.b2 > 0, `${context}：椭圆轴参数错误`)
      const derived = {
        vietaChord: p.mode === 'delta' ? p.sum ** 2 - 4*p.prod : undefined,
        conicFixed: p.mode === 'slopeProd' ? -p.b2 / p.a2 : undefined,
        quadIneq: p.mode === 'interval' ? Math.max((p.l-p.center)**2,(p.r-p.center)**2) : undefined,
        circumSphere: p.askSq === 1 ? p.a*p.a+p.b*p.b+p.c*p.c : undefined,
      }[spec.id]
      if (Number.isFinite(answer) && derived !== undefined) require(sameNumber(derived,answer), `${context}：图形参数与答案不一致`)
    } else if (spec.kind === 'model') require(modelNames.includes(spec.id), `${context}：未注册互动模型`)
    else if (spec.kind === 'image') require(/^data:image\/(png|webp|jpeg|gif|svg\+xml)[;,]/i.test(spec.src) && present(spec.alt), `${context}：内嵌图片或替代文本无效`)
    else if (spec.kind === 'component') require(typeof spec.render === 'function', `${context}：图形组件无效`)
    else if (spec.kind === 'fraction') require(Number.isInteger(spec.parts) && spec.parts > 1,`${context}：分数图分格无效`)
    else if (spec.kind === 'groups') {
      require([spec.subset,spec.group,spec.total].every(Number.isInteger) && 0 <= spec.subset &&
        spec.subset <= spec.group && spec.group <= spec.total && spec.total > 0, `${context}：人群图数量无效`)
      if (Number.isFinite(answer)) require(sameNumber(spec.subset/spec.group,answer), `${context}：统计图与答案不一致`)
    } else errors.push(`${context}：未知图形类型`)
  }
  return result
}

const interactiveLessonIds = new Set(definitionIds(read('src/BasicVisual.tsx'), /['"]([a-zA-Z]\w*)['"]/g))
const focusSvgIds = new Set(definitionIds(read('src/Focus.tsx').match(/const setup:[\s\S]*?\nfunction Figure/)[0], /(\w+):\[/g))
const explore = read('src/Explore.tsx')
const bands = ['0～40','40～60','60～80','80～100','100～120']
const version = JSON.parse(read('package.json')).version
const advancedCounts = Object.fromEntries(models.map(model => [model.id, ['main','practice'].includes(model.id)?sequence(model).length:1]))
Object.assign(advancedCounts,{diag:skills.length,prep:skills.length,graphs:0})
const rows = groups.flatMap((modules,stage)=>modules.flatMap(([module,ids])=>ids.map(id=>{
  const foundation = foundations[id]
  const unit = units[id]
  const course = courses.find(item=>item.id===id)
  const part = parts.find(item=>item[0]===id)
  const model = mods[id]
  const item = foundation || unit
  const paper = paperChecks[id]
  const title = model?.[0] || course?.title || part?.[1] || item?.name || (id==='normal'?sample.name:'')
  require(present(title), `${id}：目录与源码未关联`)
  if (item) {
    require([item.book,item.exam,item.ask,foundation?.result || unit?.answer].every(present), `${id}：缺少来源、题面或答案`)
    // 共用的椭圆入口在目录中由互动模型覆盖，仍保留原教学条目的 stage。
    require(model || item.stage===stage, `${id}：难度与目录不一致`)
  }
  if (foundation) {
    require(foundation.options.length>=2 && foundation.options.length<=4 && foundation.options.every(present) &&
      new Set(foundation.options).size===foundation.options.length &&
      foundation.feedback.length===foundation.options.length && foundation.feedback.every(present) &&
      Number.isInteger(foundation.correct) && !!foundation.options[foundation.correct], `${id}：选项、答案或反馈无效`)
  }
  if (paper) require(paper.rows.every(row => row.every(present)), `${id}：分步核对字段缺失`)
  for (const step of course?.steps || []) {
    const quiz = step.quiz
    if (!quiz) continue
    const options = quiz.options || []
    const answer = quiz.answer
    require(present(quiz.prompt) && present(quiz.why) &&
      (quiz.kind==='single'||quiz.kind==='multi' ? [answer].flat().every(index=>Number.isInteger(index)&&!!options[index]) :
        typeof answer==='number'?Number.isFinite(answer):present(answer)), `${id}/${step.id}：题目或答案无效`)
    require(quiz.check.options.every(present) && !!quiz.check.options[quiz.check.right], `${id}/${step.id}：纠错选项无效`)
  }

  const questionFigures = figureRules(item?.figures,id,foundation ? numeric(foundation.options[foundation.correct] || '') : NaN)
  const recallFigures = []
  let recallCount = 0
  for (let round=0;round<5;round++) {
    const variation = recall(id,round)
    if (!variation) {
      require(!foundation, `${id}：第 ${round+1} 轮换数题缺失`)
      continue
    }
    recallCount++
    require(present(variation[0]) && present(variation[2]) && !/NaN|undefined/.test(variation[0]+variation[2])
      && sameNumber(variation[1],expectedRecallAnswers(round)[id]), `${id}：第 ${round+1} 轮独立验算未通过`)
    recallFigures.push(figureRules(variation[3]?.figures,`${id}#${round+1}`,variation[1]))
  }

  const lessonFigures = model ? ['iframe-model'] : id==='normal' ? ['interactive-svg'] :
    course ? [...new Set(course.steps.flatMap(step=>step.lab?[step.lab]:[]))] :
    (foundation && id==='pyramid') ? ['interactive-3d'] :
    foundation && (interactiveLessonIds.has(id)||id==='dataTable') ? [id==='dataTable'?'interactive-table':'interactive-svg'] :
    unit && (id==='area'||focusSvgIds.has(id)||explore.includes(`'${id}'`)) ? [id==='area'?'iframe-model':'interactive-svg'] :
    ['graphs','main','practice','paper','transfer','recall'].includes(id)?['linked-graphs']:[]
  return {
    id,title,module,stage,difficulty:bands[stage],
    kind: foundation?'foundation':unit?'advanced':'special',
    book:item?.book||model?.[2]||(id==='normal'?sample.book:null),
    source:item?.exam||(id==='normal'?sample.exam:model?.[4].match(/20\d{2}\s*第\s*\d+\s*题(?:首问|第[一二三四]问)?/)?.[0]||null),
    sourceDetails:item?.source||null,
    selfTests:foundation?1:course?course.steps.filter(step=>step.quiz).length:advancedCounts[id]||0,
    paperChecks:paper?.rows.length||0,
    recallCount,
    figures:{ hasAny:!!(lessonFigures.length||questionFigures.length||recallFigures.some(x=>x.length)),lesson:lessonFigures,question:questionFigures,recall:recallFigures },
  }
})))

unique(rows.map(row=>row.id),'课程目录')
const byId = new Map(rows.map(row=>[row.id,row]))
for (const id of [...Object.keys(foundations),...Object.keys(units),...Object.keys(paperChecks)]) require(byId.has(id), `${id}：未注册到目录`)
for (const [stage, entries] of paths.entries()) {
  for (const [title,,ids] of entries) for (const id of ids) require(byId.get(id)?.stage===stage, `${title}：目标组的课程 ${id} 难度错误`)
}
for (const skill of skills) require(!!skill.options?.[skill.answer], `${skill.id}：诊断答案无效`)
for (const model of models.slice(0,2)) {
  const challenge = sequence(model)
  unique(challenge.map(x=>x.id),model.id)
  for (const item of challenge) require(item.answer != null,`${model.id}/${item.id}：缺答案`)
}
assert.equal(errors.length,0,errors.join('\n'))

const totals = {entries: rows.length,foundation: Object.keys(foundations).length,advanced:Object.keys(units).length,
  special:rows.filter(row=>row.kind==='special').length, selfTests:rows.reduce((n,row)=>n+row.selfTests,0),
  paperChecks:rows.reduce((n,row)=>n+row.paperChecks,0), recall:rows.reduce((n,row)=>n+row.recallCount,0),
  questionFigures:rows.filter(row=>row.figures.question.length).length,
  recallWithFigures:rows.flatMap(row=>row.figures.recall).filter(figures=>figures.length).length}
const automatic = ['课程登记、题库及图形 ID 唯一性','自测、分步核对、换数题字段与答案结构','本地互动模型和助教素材存在性','题图注册、参数名、类型与常用范围','全部换数实例独立算式核对，含部分可计算图形参数一致性']
const manual = ['教材章页、真题题号和原文与官方资料复核','图例可读性、视觉层级、无剧透与教学表达','开放式推理、证明过程与其他无独立模型图形的语义复核']
const manifest = {version,totals,automatic,manual,lessons:rows}
const json = JSON.stringify(manifest,null,2)+'\n'
const md = [
  '# 拾阶数学课程清单', '', `版本 ${version}。共 **${totals.entries}** 个目录入口，包括 **${totals.foundation}** 节基础、**${totals.advanced}** 节进阶和 **${totals.special}** 个实验或专题入口。`,
  '',`${totals.selfTests} 项自测或专题独立练习，${totals.paperChecks} 个真题分步核对小项，${totals.recall} 道换数实例。${totals.questionFigures} 节课程配置了独立题图，${totals.recallWithFigures} 道换数实例有独立题图。`,
  '', '## 源码自动检查','',...automatic.map(x=>'- '+x),'','## 待人工复核','',...manual.map(x=>'- '+x),'',
  '## 课程目录','', '| ID | 课程 | 难度 | 模块 | 教材与题源 | 自测 | 分步 | 换数 | 图形 |','| --- | --- | --- | --- | --- | ---: | ---: | ---: | --- |',
  ...rows.map(r=>`| \`${r.id}\` | ${r.title} | ${r.difficulty} | ${r.module} | ${[r.book,r.source].filter(Boolean).join(' · ')||'专题或实验'} | ${r.selfTests} | ${r.paperChecks} | ${r.recallCount} | ${[...new Set([...r.figures.lesson,...r.figures.question.map(({kind})=>kind),...r.figures.recall.flat().map(({kind})=>kind)])].join('、')||'—'} |`),
  '', '清单由 `npm run curriculum` 生成。字段和逐轮图形类型见同目录的 JSON。','',
].join('\n')
mkdirSync('curriculum',{recursive:true})
for (const [path,output] of [['curriculum/catalog.json',json],['curriculum/README.md',md]]) {
  if (process.argv.includes('--check')) assert.equal(read(path).replaceAll('\r\n','\n'),output,`${path} 已过期，请重新生成`)
  else writeFileSync(path,output)
}
console.log(totals)
