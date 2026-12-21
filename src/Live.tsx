import {useEffect,useRef,useState} from 'react'
export type Model='area'|'angle'|'wave'|'slope'|'ellipse'
const names:Record<Model,string>={area:'正弦定理',angle:'二面角',wave:'正弦曲线',slope:'割线与切线',ellipse:'椭圆'}
import ellipse from '../research/reuse/gaoshu/dist/m01-ellipse.html?raw'
import slope from '../research/reuse/gaoshu/dist/m04-derivative.html?raw'
import angle from '../research/reuse/gaoshu/dist/m16-dihedral.html?raw'
import wave from '../research/reuse/math-viz-demos/k12/math-cases/高中/C-G02-sinx/index.html?raw'
import law from '../research/reuse/gaoshu/dist/m18-sinelaw.html?raw'
const style='<style>.nav,.phead,.tools,.walk,.layers,footer,h1,.sub,#btnCopy{display:none!important}body{background:white!important;margin:0}.wrap{padding:4px!important}.grid,.layout{gap:8px!important}.panel{padding:10px!important}.stage{max-height:315px}.stage-card{padding:3px}button{touch-action:manipulation}.panel button{min-height:44px}input[type=range]{touch-action:pan-y;min-height:35px}#scene{max-height:305px}#scene text{font-size:26px!important}html{overflow:hidden}</style>'
function embed(html:string,id:string){
 const hook='<script>let lastTap=null; document.addEventListener("pointerup",e=>{const b=e.target.closest("button");if(b&&e.pointerType==="touch"&&!b.disabled){lastTap=[b,performance.now()];b.click()}}); document.addEventListener("click",e=>{if(e.isTrusted&&e.detail&&lastTap&&e.target.closest("button")===lastTap[0]&&performance.now()-lastTap[1]<650){e.preventDefault();e.stopImmediatePropagation()}},true);new ResizeObserver(()=>parent.postMessage({name:"mathHeight",h:document.body.scrollHeight},"*")).observe(document.body)</script>'
 return html.replace('</head>',style+'</head>').replace('</body>',hook+'</body>')
 .replace('只有垂直于棱的那两条射线，才量得出二面角。','按定义作两条垂直于棱的射线，就能稳定地量出二面角。')
 .replace('两条焦半径此消彼长','两段长度随动点改变')
 .replace('if (trace.length > 1){','if (th > 0){trace=Array.from({length:121},(_,j)=>({t:j*th/120,y:Math.sin(j*th/120)}));')
 .replace('S.seg(P, f1,', "if(g.state==='none'){S.dot(f1,4.5,'#D93B4A');S.dot(f2,4.5,'#D93B4A');return} S.seg(P, f1,")
 .replace("verdict: function (st, v) {",id==='ellipse'?"verdict: function (st, v) {document.getElementById('meter').hidden=st.c>st.a;if(st.c===0)return {html:'焦点重合时，每段距离都为 a，轨迹是圆。'};":"verdict: function (st, v) {")
 .replace('椭圆没消失，只是退化了。','这时不满足教材中椭圆的定义。')


 .replace('data-invariant="1"','data-invariant="1" data-book="'+id+'"')
}
const pages:Record<string,string>={area:embed(law.replace('A: 52, B: 63, R: 2.0','A: 75, B: 60, R: 1.5').replace('if (m.onInput) m.onInput(st, c.key);','if (m.onInput) m.onInput(st, c.key);syncControls();'),'area'),angle:embed(angle,'angle'),slope:embed(slope,'slope'),ellipse:embed(ellipse,'ellipse'),wave:embed(wave,'wave')}
export function Live({id}:{id:Model}){
 const ref=useRef<HTMLIFrameElement>(null)
 const [h,size]=useState(900)
 useEffect(()=>{
 const fn=(e:MessageEvent)=>{if(e.source===ref.current?.contentWindow&&e.data?.name==='mathHeight'&&Number.isFinite(e.data.h))size(Math.min(3000,e.data.h+8))}
 window.addEventListener('message',fn);return ()=>window.removeEventListener('message',fn)
 },[])
 return <iframe ref={ref} title={names[id]} sandbox="allow-scripts" style={{height:h}} srcDoc={pages[id]}/>
}
