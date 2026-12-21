import {aliases,hotKeys,firstQuestions,groups,paths,mods} from './catalogData'
import {BackupPanel} from './BackupPanel'
import {CatalogPicker} from './CatalogPicker'
import {storage} from './storage'
import {useEffect,useState} from 'react'
import {ChevronRight,ArrowLeft,BookOpen} from 'lucide-react'
import {Normal} from './Normal'
import {sample} from './sample'
import apache from '../research/reuse/gaoshu/LICENSE?raw'
import mit from '../research/reuse/math-viz-demos/LICENSE?raw'
import three from '../node_modules/three/LICENSE?raw'
import './trial.css'

import {Focus,bands as titles} from './Focus'
import {units} from './units'
import {ReadPrompt} from './ReadPrompt'
import {PaperCheck} from './PaperCheck'
import {Foundation,badge,due,title} from './Foundation'
import {foundations} from './foundations'
import {ExamWalkthrough} from './ExamWalkthrough'
import {Live,type Model} from './Live'
import {Enlarge} from './Visual'
import {stageHints} from './mascotConfig'
import {MascotCard} from './Mascot'
function Chapter({link}:{link:(id:string)=>void}){
 const [i,go]=useState(()=>{try{return Math.min(10,Math.max(0,Number(storage.getItem('normal-step'))||0))}catch{return 0}})
 const step=sample.steps[i]
 const move=(k:number)=>{go(k);try{storage.setItem('normal-step',String(k))}catch{}window.scrollTo(0,0)}
 return <><div className="pathway">{['旗杆','反例','折纸','判定','找线','辅助线','真题','推理','证明','迁移','独立写'].map((s,j)=><button key={s} aria-pressed={j===i} onClick={()=>move(j)}>{s}</button>)}</div>
 <div className="leaf" key={i}><small>{i===6?sample.exam:sample.book} · {i+1}/11</small><h2>{step?.[0]||'不看图试想 · 可视化核对'}</h2><p>{step?.[1]||sample.ask}</p>
 {step?<Enlarge><Normal i={i}/></Enlarge>:<ExamWalkthrough id="normal" exam={sample.exam} ask={sample.ask} steps={['① PA⊥底面 ABCD，AB 在底面内 ⇒ PA⊥AB。','② 已知 AD⊥AB，且 PA 与 AD 在平面 PAD 内交于点 A ⇒ AB⊥平面 PAD。','③ AB 在平面 PAB 内 ⇒ 平面 PAB⊥平面 PAD。']} result={sample.answer} visual={<Normal i={6}/>} summaryText="核对证明的三个环节（含可视化原题图解）"/>}
 {i===10&&<ReadPrompt id="normal"/>}{i===10&&<PaperCheck id="normal" link={link}/>}
 {i===0&&<details><summary>为什么也能说它垂直于不过杆脚的线？</summary><p>在地面上过 B 画一条与那条线平行的直线。平移没有改变方向，比较方向时仍然是直角。线面垂直说的是平面内所有方向。</p></details>}
 {i===3&&<details><summary>为什么两个方向足够？</summary><p>把两条相交线看成地面上的两条坐标轴，可以斜着交。地面上任意位移都能分成沿这两条轴走的两段。每一段沿杆方向的投影都是零，加在一起仍为零。如果两轴平行，就不能拼出另一个方向。</p></details>}
 {i===9&&<details><summary>核对迁移思路</summary><p>BD 在平面 A₁BD 内，而前面已证明 BD⊥平面 ACC₁A₁，所以两面垂直。</p></details>}
 </div><div className="turns"><button onClick={()=>move(Math.max(0,i-1))} disabled={!i}>上一步</button><button onClick={()=>move(i===10?0:i+1)}>{i===10?'重新观察':'下一步'}</button></div></>
}
type Link={id:string;title:string;tip:string;status:string;url:string}
export function Trial({list,Mark}:{list:Link[];Mark:()=>React.JSX.Element}){
 const [at,select]=useState(()=>{try{const n=Number(storage.getItem('trial-stage'))||0;return Math.min(Math.max(0,n),groups.length-1)}catch{return 0}})
 const [active,open]=useState('')
 const [query,setQuery]=useState('')
 const [filter,apply]=useState(0)
 const [pathIndex,setPath]=useState(()=>{try{return Number(storage.getItem('lesson-path-'+at)??-1)}catch{return -1}})
 useEffect(()=>{try{storage.setItem('lesson-path-'+at,String(pathIndex))}catch{}},[at,pathIndex])
 const path=paths[at]?.[pathIndex]
 const shown:[string,string[]][]=path?[[path[0],path[2]]]:groups[at]
 const submenu=path?.[2].indexOf(active)??-1
 const [last,remember]=useState(()=>{try{return storage.getItem('foundation-last')||''}catch{return ''}})
 const current=groups[at].flatMap(([,ids])=>ids)
 const pick=path?(path[2].includes(last)?last:path[2][0]):current.includes(last)?last:['dataTable','parallel','cosine','area','speed'][at]
 const matches=(id:string)=>!filter||(filter===1?firstQuestions.includes(id):due(id))
 const count=current.filter(due).length
 const choose=(n:number,id='')=>{if(at!==n){apply(0);setPath(-1)}
 select(n);open(id);if(id)remember(id);try{if(id)storage.setItem('foundation-last',id);storage.setItem('trial-stage',String(n))}catch{}window.scrollTo(0,0)}
 const m=mods[active]
 const link=(id:string)=>{
 const n=groups.findIndex(g=>g.some(([,ids])=>ids.includes(id)))
 if(n<0)return
 const old=list.find(l=>l.id===id)
 if(old){choose(n);location.href=old.url}else choose(n,id)
 }
 const qClean=query.trim().toLowerCase()
 const hits=qClean?groups.flatMap((secList,stage)=>secList.flatMap(([sec,ids])=>ids.map(id=>{
  const old=list.find(l=>l.id===id),t=mods[id],u=foundations[id]||units[id]
  const name=t?.[0]||old?.title||u?.name||sample.name
  const sub=t?.[1]||old?.tip||u?.aim||sample.exam
  const hay=[name,sub,sec,u?.exam||'',u?.book||'',aliases[id]||''].join(' ').toLowerCase()
  const ok=qClean.split(/\s+/).every(tok=>tok==='指数对数'?(hay.includes('指数')||hay.includes('对数')):hay.includes(tok))
  return ok?{id,stage,name,sub}:null
 }).filter(Boolean) as {id:string;stage:number;name:string;sub:string}[])):[]
 return <div className="trial"><header><div className="top wrap"><div className="brand"><Mark/>拾阶数学</div>{active?<button onClick={()=>choose(at)}><ArrowLeft size={16}/>课程目录</button>:<small>全国Ⅰ卷·2027</small>}</div></header>
 <main>{foundations[active]?<Foundation key={active} id={active} link={link} exit={()=>choose(at)}/>:active==='normal'?<Chapter link={link}/>:units[active]&&!m?<Focus key={active} id={active} link={link} lab={active==='area'?<Live id="area"/>:null}/>:m?<article className="leaf"><small>{m[2]}</small><h1>{m[0]}</h1><p>{m[3]}</p><Enlarge><Live id={active as Model}/></Enlarge><ExamWalkthrough id={active} exam={m[2]} ask={m[3]} steps={[m[4]]} result="可结合上方互动图重新拖动验证每一步条件。" summaryText="回到高考 · 可视化原题讲解"/>{active==='ellipse'&&<button className="jump" onClick={()=>link('focus26')}>2026 首问 · 自己写方程 →</button>}{active==='wave'&&<button className="jump" onClick={()=>link('trig')}>← 回看特殊角</button>}{active==='wave'&&<button className="jump" onClick={()=>link('even')}>进阶 · 根据对称性找相位 →</button>}<button onClick={()=>choose(at)}>返回目录</button></article>:<>
 <div className="searchbox" role="search">
  <div className="s-row">
   <span aria-hidden="true">🔍</span>
   <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索知识点或真题，如：函数、二次函数、一次函数、2025第15题" aria-label="搜索知识点"/>
   {query&&<button type="button" className="s-clear" aria-label="清空搜索" onClick={()=>setQuery('')}>×</button>}
  </div>
  <div className="s-chips">{hotKeys.map(k=><button key={k} type="button" onClick={()=>setQuery(k)}>{k}</button>)}</div>
  {qClean&&<div className="s-list">{hits.length?hits.slice(0,12).map(h=><button key={h.id} type="button" className="s-hit" onClick={()=>{setQuery('');link(h.id)}}>
   <div><b>{h.name}</b><small>{h.sub}</small></div><span className="s-band">{titles[h.stage]} 分</span>
  </button>):<div className="s-empty">没找到匹配项，试试“函数”“二次函数”“一次函数”“数列”或年份题号</div>}</div>}
 </div>
 <button className="cover" onClick={()=>link(pick)}><small><BookOpen size={18}/>　{titles[at]} 分 · {pick===last?'继续上次阅读':path?'本组第一课':'建议起点'}</small><strong>{mods[pick]?.[0]||list.find(v=>v.id===pick)?.title||title(pick)}</strong><span>{pick===last?'回到这一课':path?'从这里开始':at===0?'2025 第 15 题首问 · 点表格找分母':'开始学习'} →</span></button>
 <h2>选择学习阶段</h2><div className="bands">{titles.map((s,i)=><button key={s} aria-pressed={at===i} onClick={()=>choose(i)}>{s}</button>)}</div>
 <MascotCard stage={at} size="large" text={stageHints[at]}/>
 <p className="note">{['先做读数、辨符号和一步计算。','把两三个步骤连起来，试着独立写出大题首问。','先学余弦定理，用它解决解三角形的第一问。','把角度、面积和边长联系起来，学习跨步骤推理。','再加入参数分类、向量与条件概率。'][at]} 区间用于安排学习顺序，可以跳读。</p>
 {paths[at]?.length>0&&<div className="routebox"><CatalogPicker value={pathIndex}
 options={[{value:-1,label:'按目标选课 · 每组 2～4 节'},...paths[at].map(([label],value)=>({value,label}))]}
 onChange={value=>{setPath(value);apply(0)}}/>
 {path&&<p className="note">{path[1]}</p>}</div>}
 {at<4&&<div className="tools filters">{['本段全部','大题首问',...(at<2?['到期复习 '+count]:[])].map((s,i)=><button key={s} aria-pressed={!path&&filter===i} onClick={()=>{apply(i);setPath(-1)}}>{s}</button>)}</div>}
 {filter===2&&!count&&<p className="note">本段暂无到期自测。新课自测首次作答后，隔一天再来复习。</p>}
 {filter===1&&<p className="note">包含首问的准备步骤。进入同一道题的不同课时，分数只算一次。</p>}
 {shown.map(([name,all])=>{const ids=all.filter(matches);return ids.length>0&&<section key={name}><h3>{name}</h3>{ids.map(id=>{
 const old=list.find(l=>l.id===id),t=mods[id]
 const u=foundations[id]||units[id];const body=<><div><b>{t?.[0]||old?.title||u?.name||sample.name}</b><small>{t?.[1]||old?.tip||u?.aim||'2025 年第 17 题首问 · 整题 15 分，首问未单列'}</small>{u&&<small className="examtag">{u.exam}</small>}{badge(id)&&<small className="saved">{badge(id)}</small>}</div><ChevronRight size={17}/></>
 return old?<a key={id} data-item={id} href={old.url}>{body}</a>:<button key={id} data-item={id} onClick={()=>choose(at,id)}>{body}</button>})}</section>})}
 <p className="note">选用 2024—2026 年真题。整题分值仅供参考，同一道题的分数不重复计算。阅读进度不代表掌握。建议始终用同一浏览器打开同一份文件。</p>
 <BackupPanel/>
 <details><summary>模型来源与开源许可</summary><p>正弦定理、椭圆、割线和二面角取自 qzp001 的不变量动态模型实验室（gitcode.com/qzp001/gaoshu，8acf7a1，代码 Apache 2.0，文档 CC BY 4.0，creativecommons.org/licenses/by/4.0/）。正弦曲线来自一知未来 math-viz-demos（2c3a88d）。已调整手机排版、导航、说明和拖动轨迹。立体几何样章用 Three.js 投影。教学文字与教材例图对应，非教材原文。</p><pre>{apache+'\n'+mit+'\n'+three}</pre></details></>}
 {active&&path&&submenu>=0&&<div className="routebox routed"><small>{path[0]} · 第 {submenu+1} / {path[2].length} 节</small>
 {path[2][submenu+1]?<button className="jump" onClick={()=>link(path[2][submenu+1])}>本组下一节 · {mods[path[2][submenu+1]]?.[0]||title(path[2][submenu+1])} →</button>:<button className="jump" onClick={()=>choose(at)}>回到本组目录</button>}</div>}</main></div>
}
