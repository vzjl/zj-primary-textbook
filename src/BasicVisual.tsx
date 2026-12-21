import {PyramidProof} from './PyramidProof'
import {useState,type ReactNode} from 'react'
const green='#14785f',orange='#be5618',blue='#435db7'
const fmt=(x:number)=>+x.toFixed(3)
const L=(x:number,y:number,u:number,v:number,c=green,d=false)=><line x1={x} y1={y} x2={u} y2={v} stroke={c} strokeWidth={2.6} strokeDasharray={d?'5 4':undefined}/>
const arrow=(x:number,y:number,u:number,v:number,c:string)=><g>{L(x,y,u,v,c)}<path transform={'translate('+u+' '+v+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')'} d="M0 0 L-11 -5 L-9 0 L-11 5 Z" fill={c}/></g>
const P=(x:number,y:number,c=orange)=><circle cx={x} cy={y} r="5" fill={c}/>
const T=(x:number,y:number,t:string,c='#203f4a')=><text x={x} y={y} textAnchor="middle" fill={c}>{t}</text>
const plot=(g:ReactNode)=><svg viewBox="0 0 320 210" className="mini">{g}</svg>
export function Table({plain=false}:{plain?:boolean}){
 const [col,select]=useState(-1)
 return <div className="gridtable">{!plain&&<small>点列名，试着只留下检查不正常的人。</small>}
 <table><thead><tr><th>人数</th>{['正常','不正常','合计'].map((v,k)=><th key={v}>{plain?v:<button aria-pressed={col===k} onClick={()=>select(k)}>{v}</button>}</th>)}</tr></thead>
 <tbody>{['患病','未患病','合计'].map((s,i)=><tr key={i}><th>{s}</th>{[[20,180,200],[780,20,800],[800,200,1000]][i].map((x,j)=><td key={j} className={j===col?'lit':''}>{x}</td>)}</tr>)}</tbody></table>
 {!plain&&col>=0&&<div role="status">{['这一列的 800 人检查正常，和题目限定的结果相反。','看绿色一列，从最下面的 200 人往上找，只有 180 人患病。','这里包括正常和不正常的所有人。题目只问其中一组。'][col]}</div>}</div>
}
export function BasicVisual({id}:{id:string}){
 const [offset,move]=useState(60),[k,set]=useState(0),[marked,mark]=useState<number[]>([])
 const pick=(list:string[])=><div className="tools">{list.map((s,j)=><button key={j} aria-pressed={k===j} onClick={()=>set(j)}>{s}</button>)}</div>
 const range=(label:string,max:number)=><label className="slide">{label}<input type="range" aria-label={label} min={0} max={max} value={k} onChange={e=>set(+e.target.value)}/></label>
 const box=(task:string,child:ReactNode,note:ReactNode)=><div className="tryit"><b>{task}</b>{child}<div className="explain" aria-live="polite">{note}</div></div>
 if(id==='pyramid')return <PyramidProof/>
 if(id==='radian'){
 const n=[6,7,10,7.5][k],a=n*Math.PI/6
 return box('从正右方开始转，注意哪一步过了半圈',<>
 {plot(<><circle cx="160" cy="106" r="79" fill="none" stroke="#c9d5e5" strokeWidth="2"/>{L(55,106,265,106,'#bfcbd0')}{L(160,10,160,202,'#bfcbd0')}
 {Array.from({length:12},(_,i)=><circle key={i} cx={160+79*Math.cos(i*Math.PI/6)} cy={106-79*Math.sin(i*Math.PI/6)} r="3" fill={blue}/>)}
 <path d={'M239 106 A79 79 0 '+(n>6?1:0)+' 0 '+(160+79*Math.cos(a))+' '+(106-79*Math.sin(a))} fill="none" stroke={green} strokeWidth="5"/>
 {L(160,106,160+79*Math.cos(a),106-79*Math.sin(a),orange)}{P(160+79*Math.cos(a),106-79*Math.sin(a))}{T(43,100,'180°')}{T(277,100,'0°')}{T(160,76,n*30+'°')}</>)}
 {pick(['π','7π/6','5π/3','5π/4'])}</>,'圆上相邻蓝点间隔 30°。现在转过 '+n+' 段，即 '+n*30+'°。')
 }
 if(id==='special'){
 const q=k===2,h=q?125:145,x=q?185:144
 return box('先找斜边，再看哪个角正对短边',<>
 {plot(<>{q?<>{L(60,170,60,45,'#adbdc4',true)}{L(60,45,185,45,'#adbdc4',true)}</>:<>{L(144,25,228,170,'#adbdc4',true)}{L(144,170,228,170,'#adbdc4',true)}</>}
 {L(60,170,x,170,green)}{L(x,170,x,170-h,blue)}{L(x,170-h,60,170,orange)}
 {T((60+x)/2,191,'1')}{T(x+17,105,q?'1':'√3')}{T((60+x)/2-21,90,q?'√2':'2',orange)}
 {k===0?T(132,95,'30°'):T(98,158,q?'45°':'60°')}</>)}
 {pick(['30°','60°','45°'])}</>,['绿色短边正对 30°。正弦＝1÷2。','绿色短边靠着 60°。余弦＝1÷2。','两条直角边相等。正切＝1，正弦与余弦相等。'][k])
 }
 if(id==='power'){
 const n=k-2
 return box('从 1 出发，往左和往右各走一步',<>
 {range('指数 '+n,6)}
 <div className="cards">{[n-1,n,n+1].map((v,i)=><div key={i}><small>{['左边','当前','右边'][i]}</small>2<sup>{v}</sup><strong>{v<0?'1/'+2**(-v):2**v}</strong></div>)}</div></>,'向右读，每一步乘 2。反过来读，每一步除以 2。')
 }
 if(id==='rise'){
 const v=k-1,X=(x:number)=>198+52*x,Y=(x:number)=>40+16*(x-v)**2
 return box('把顶点移到 0 的右边，观察阴影内是否还有下坡',<>
 {plot(<><defs><clipPath id="slice"><rect x="15" y="10" width="290" height="170"/></clipPath></defs><rect x="15" y="14" width="183" height="166" fill="#e1eee7"/>{L(15,180,303,180,'#90a9b1')}{L(198,11,198,182,'#90a9b1')}
 <g clipPath="url(#slice)">{Array.from({length:110},(_,i)=>{const u=-3.5+i*.05;return <g key={i}>{L(X(u),Y(u),X(u+.05),Y(u+.05),u>=v?orange:green)}</g>})}</g>
 {P(X(v),40)}{T(X(v),28,'顶点 '+v)}{T(198,199,'0')}{T(72,34,'x＜0')}</>)}
 {pick(['顶点 −1','顶点 0','顶点 1'])}</>,k?'阴影内只剩绿色上坡。图示只比较升降，竖直位置已统一。':'右侧还有一段橙色下坡落在阴影里。')
 }
 if(id==='sign'){
 const a=[-2,0,2][k],b=[1,3,-1][k]
 return box('观察蓝点和橙点，什么时候左右交换？',<>
 {plot(<>{L(14,108,306,108,'#96a5b8')}{Array.from({length:7},(_,i)=><g key={i}>{L(40+40*i,102,40+40*i,112,'#96a5b8')}{T(40+40*i,135,String(i-3))}</g>)}{P(160+a*40,108,blue)}{P(160+b*40,108)}{T(160+a*40,87,'蓝',blue)}{T(160+b*40,87,'橙',orange)}</>)}
 {pick(['原来的数','都加 2','原数乘 −1'])}</>,['−2＜1，蓝点靠左。','0＜3，蓝点仍靠左。','2＞−1，蓝点跑到了右边。'][k])
 }
 if(id==='line'){
 const m=k-2
 return box('让直线绕固定点转动，横向每次走 1 格',<>
 {plot(<>{L(18,180,300,180,'#a4b4b8')}{L(142,10,142,199,'#a4b4b8')}{L(124,90+m*36,196,90-m*36,green)}{L(160,90,178,90,blue,true)}{L(178,90,178,90-m*18,orange,true)}{P(160,90,green)}{P(178,90-m*18)}{T(112,73,'(1,5)')}{T(237,93-m*18,'(2,'+(5+m)+')',orange)}{T(277,196,'x')}</>)}
 {range('斜率 k＝'+m,4)}</>,'横向走 1，竖直改变 '+m+'。新高度为 '+(5+m)+'。')
 }
 if(id==='parabola'){
 const swap=k===1,coord=(x:number,y:number)=>swap?[160+y,153-x]:[94+x,105-y]
 const path=Array.from({length:161},(_,j)=>coord((j-80)**2/100,j-80).join(',')).join(' ')
 const [x,y]=coord(offset**2/100,offset),[fx,fy]=coord(25,0),[hx,hy]=coord(-25,offset)
 return box('切换开口方向，比较橙线与绿色垂线',<>
 {plot(<>{swap?L(22,178,298,178,blue):L(69,8,69,201,blue)}
 <polyline points={path} stroke="#516277" fill="none" strokeWidth={2.6}/>{L(x,y,fx,fy,orange)}{L(x,y,hx,hy,green)}{P(fx,fy)}{P(x,y,blue)}{T(fx+13,fy+8,'F')}{T(x+(swap?17:14),y+(swap?2:6),'P')}{T(swap?66:38,swap?199:162,'准线',blue)}</>)}
 {pick(['向右开口','向上开口'])}<label className="slide">移动 P　橙线与绿线都长 {fmt((offset**2/100+25)/25)}<input type="range" min="-80" max="80" step="5" value={offset} onChange={e=>move(+e.target.value)}/></label></>,k?'图中取 p＝2，焦点在纵轴上。':'图中取 p＝2，焦点在横轴上。')
 }
 if(id==='natural'){
 const u=k-2
 return box('从左往右算结果，从右往左找次数',<>
 {range('指数 u ＝ '+u,4)}
 <div className="cards"><div><small>指数</small><strong>{u}</strong></div><div>取 e 的幂 →<br/>← 取 ln</div><div><small>结果</small><strong>{['1/e²','1/e','1','e','e²'][k]}</strong></div></div></>,'e 的 '+u+' 次方约为 '+fmt(Math.exp(u))+'。反过来取自然对数，回到 '+u+'。')
 }
 if(id==='expMono'){
 const base=[.5,2,Math.E][k],label=['1/2','2','e'][k],up=base>1
 const X=(u:number)=>125+u*42,Y=(v:number)=>138-v*34
 const expPts=Array.from({length:65},(_,j)=>{const u=-2.2+j*.07;const v=base**u;return v<=3.8?[X(u),Y(v)].join(','):''}).filter(Boolean).join(' ')
 const logPts=Array.from({length:65},(_,j)=>{const u=.18+j*.065;const v=Math.log(u)/Math.log(base);return v>=-1.8&&v<=3.6?[X(u),Y(v)].join(','):''}).filter(Boolean).join(' ')
 return box('切换底数，看指数曲线（绿）和对数曲线（蓝）同时怎么变',<>
 {plot(<>{L(14,138,306,138,'#9cb1bc')}{L(125,10,125,200,'#9cb1bc')}{L(56,194,258,31,'#c6d5dc',true)}
 <polyline points={expPts} fill="none" stroke={green} strokeWidth={2.6}/>
 <polyline points={logPts} fill="none" stroke={blue} strokeWidth={2.6}/>
 {P(X(0),Y(1),green)}{P(X(1),Y(0),blue)}{T(X(0)-22,Y(1)-6,'(0,1)',green)}{T(X(1)+18,Y(0)+17,'(1,0)',blue)}
 {T(264,28,'y=x','#7d96a2')}{T(62,24,'a = '+label,orange)}</>)}
 {pick(['底数 1/2','底数 2','底数 e'])}</>,up?`底数 ${label}＞1：绿线和蓝线从左到右都上升，输入越大输出越大。`:'底数 1/2 介于 0 和 1 之间：绿线和蓝线都下降，比较大小时不等号要掉头。')
 }
 if(id==='logOps'){
 const m=[1,2,3][k],n=2,p=2**m,q=2**n
 const mode=offset<30?0:offset<70?1:2
 const left=mode===0?`log₂(${p}×${q}) = log₂${p*q}`:mode===1?`log₂(${p*q}÷${q}) = log₂${p}`:`log₂(${p}²)`
 const right=mode===0?`log₂${p} + log₂${q} = ${m}+${n}`:mode===1?`log₂${p*q} − log₂${q} = ${m+n}−${n}`:`2×log₂${p} = 2×${m}`
 const val=mode===0?m+n:mode===1?m:2*m
 return box('换一条运算律，再改真数大小，核对左右两边',<>
 <div className="tools">{['乘法变加法','除法变减法','提次方'].map((s,j)=><button key={s} aria-pressed={mode===j} onClick={()=>move([10,50,90][j])}>{s}</button>)}</div>
 {pick(['取 2¹=2','取 2²=4','取 2³=8'])}
 <div className="cards"><div><small>真数先算</small><strong>{left}</strong></div><div><small>拆开算指数</small><strong>{right}</strong></div><div><small>结果</small><strong>{val}</strong></div></div></>,mode===0?'真数相乘对应指数相加；但 log₂(M+N) 不能拆成 log₂M+log₂N。':mode===1?'真数相除对应指数相减，所以 ln 3 − ln 2 ＝ ln(3/2)。':'括号里的幂次可以直接提到对数前面，把指数式压平。')
 }
 if(id==='expBridge'){
 const t=k+1
 const vals=[['x = 2^(t−2)',2**(t-2),green],['y = 3^(t−3)',3**(t-3),blue],['z = 5^(t−5)',5**(t-5),orange]] as [string,number,string][]
 const yPos=(v:number)=>Math.max(24,Math.min(182,114-Math.log(v)*11))
 const rank=[...vals].sort((a,b)=>b[1]-a[1]).map(v=>v[0][0]).join(' ＞ ')
 return box('拖动 t 或点原题特值，看哪个数先跨过分界线 1',<>
 {plot(<>{L(20,114,300,114,orange,true)}{T(274,107,'分界线 1',orange)}
 {vals.map(([name,v,c],idx)=>{const x=72+idx*88,y=yPos(v);return <g key={name}>
  <rect x={x-24} y={Math.min(y,114)} width={48} height={Math.max(4,Math.abs(114-y))} rx="5" fill={c} opacity=".28" stroke={c} strokeWidth="2"/>
  {P(x,y,c)}{T(x,y-9,v>=10?String(Math.round(v)):v>=1?String(fmt(v)):'1/'+Math.round(1/v),c)}{T(x,198,name.slice(0,1),c)}
 </g>})}</>)}
 {range('参数 t ＝ '+t,8)}
 <div className="tools">{[2,5,8].map(v=><button key={v} aria-pressed={t===v} onClick={()=>set(v-1)}>原题特值 t＝{v}</button>)}</div></>,`当前 t＝${t}：排序为 ${rank}。高于虚线表示大于 1，低于虚线表示在 0 和 1 之间。`)
 }
 if(id==='expCross'){
 const t=1+k*.5,X=(u:number)=>24+(u-1)*27.2,Y=(v:number)=>140-v*11.5
 const t1=(3*Math.log(3)-2*Math.log(2))/Math.log(1.5),t2=(5*Math.log(5)-3*Math.log(3))/Math.log(5/3)
 const lx=(u:number)=>(u-2)*Math.log(2),ly=(u:number)=>(u-3)*Math.log(3),lz=(u:number)=>(u-5)*Math.log(5)
 const order=[['x',lx(t)],['y',ly(t)],['z',lz(t)]].sort((a,b)=>(b[1] as number)-(a[1] as number)).map(v=>v[0]).join(' ＞ ')
 return box('拖动竖线扫过整个 t 轴，找找 x＞z＞y 能否出现',<>
 {plot(<><rect x={X(1)} y="14" width={X(t1)-X(1)} height="162" fill="#dff3ea"/>
 <rect x={X(t2)} y="14" width={X(11)-X(t2)} height="162" fill="#fdebe0"/>
 {L(20,140,304,140,'#a7b9c2')}{L(X(t1),14,X(t1),176,green,true)}{L(X(t2),14,X(t2),176,orange,true)}
 {L(X(1),Y(lx(1)),X(11),Y(lx(11)),green)}{L(X(1),Y(ly(1)),X(11),Y(ly(11)),blue)}{L(X(1),Y(lz(1)),X(11),Y(lz(11)),orange)}
 {L(X(t),14,X(t),176,'#24404d')}{P(X(t),Y(lx(t)),green)}{P(X(t),Y(ly(t)),blue)}{P(X(t),Y(lz(t)),orange)}
 {T(X(2.8),28,'x＞y 区',green)}{T(X(10.1),28,'z＞y 区',orange)}{T(X(7),28,'无交集','#9c3a1a')}
 {T(X(t1),193,'4.71',green)}{T(X(t2),193,'9.30',orange)}{T(X(t),193,'t='+t,'#24404d')}</>)}
 {range('当前 t ＝ '+t,20)}</>,`t＝${t} 时三者顺序：${order}。绿区在 4.71 左侧，橙区在 9.30 右侧，永不重叠，故 x＞z＞y 不可能。`)
 }
 if(id==='domain'){
 const x=k-2
 return box('试试两个端点，再试试它们两边的数',<>
 {plot(<>{L(15,102,305,102,'#acb9c7')}{L(110,102,210,102,green)}{[0,2].map(v=><circle key={v} cx={110+50*v} cy="102" r="5" stroke={green} strokeWidth="2" fill="white"/>)}
 {[-1,0,1,2,3].map(v=><g key={v}>{T(110+50*v,131,String(v))}</g>)}{P(110+50*x,79)}{T(160,37,'分子 '+x+'　分母 '+(2-x))}{T(160,173,x===2?'分母为零，不能相除':x===0?'分式为零':x===1?'分式为正':'分式为负',x===1?green:orange)}</>)}
 {range('输入 x ＝ '+x,6)}</>,x===2?'不能把 0 放到分母。':x===0?'ln 0 没有实数值。':x===1?'分式为 1，可以取 ln，结果为 0。':'负数不能取实数范围内的对数。')
 }
 if(id==='rate'||id==='reverse'){
 const rev=id==='reverse',a=k+1,h=[1,.5,.25,.1,.05,.01][k]
 const X=(x:number)=>rev?160+73*x:30+117*x,Y=(y:number)=>rev?166-15*y:178-9*y
 const f=(x:number)=>rev?Math.exp(x)+x+a:5*x+8*Math.log(x)
 const m=(f(1+h)-f(1))/h
 const path=Array.from({length:201},(_,i)=>{const x=rev?-2+.018*i:.4+.009*i;return [X(x),Y(f(x))].join(',')}).join(' ')
 return box(rev?'把绿线抬到与蓝线恰好相切':'两点越来越近，蓝色割线会靠向哪里？',<>
 {plot(<><defs><clipPath id="plotarea"><rect x="7" y="4" width="306" height="197"/></clipPath></defs>
 <g clipPath="url(#plotarea)">
 {L(12,Y(0),305,Y(0),'#a8b9bf')}{L(X(0),12,X(0),195,'#a8b9bf')}
 {rev?L(X(-2),Y(1),X(2),Y(9),blue):L(X(.3),Y(5-13*.7),X(2.25),Y(5+13*1.25),orange,true)}
 <polyline points={path} stroke={green} strokeWidth="3" fill="none"/>
 {rev?<>{P(X(0),Y(5),blue)}{P(X(0),Y(1+a),orange)}{T(80,37,'直线高度 5',blue)}{T(80,59,'曲线高度 '+(1+a),green)}</>:<>{L(X(.4),Y(5-.6*m),X(2.25),Y(5+1.25*m),blue)}{P(X(1+h),Y(f(1+h)),blue)}{P(X(1),Y(5))}{T(106,122,'(1,5)')}{T(108,30,'割线斜率 ≈ '+fmt(m),blue)}</>}</g></>)}
 {rev?range('上下移动 a ＝ '+a,6):range('向右走 h ＝ '+h,5)}</>,rev?(a===4?'高度和斜率都相同，两点重合。':'在 x＝0 处斜率同为 2，曲线比直线'+(a<4?'低':'高')+Math.abs(a-4)+'。'):'直线部分贡献 5，对数部分约贡献 '+fmt(m-5)+'。两项加起来约 '+fmt(m)+'，橙色虚线斜率为 13。')
 }
 if(id==='negative')return box('切换写法，负号跟着一起乘了吗？',<>
 {pick(['(−2)²','(−2)³','−2²'])}<div className="mathline">{['(−2) × (−2)','(−2) × (−2) × (−2)','− (2 × 2)'][k]}</div>
 {plot(<>{L(10,99,304,99,'#b5c6d2')}{[-8,-4,0,4,8].map(v=><g key={v}>{L(160+16*v,93,160+16*v,105,'#798ba3')}{T(160+16*v,128,String(v))}</g>)}{P(160+16*[4,-8,-4][k],99)}{T(160+16*[4,-8,-4][k],78,'结果',orange)}</>)}</>,['负数乘负数，得到正 4。','前两个数乘得 4，再乘 −2，得到 −8。','先算 2 的平方，最后才取相反数。'][k])
 if(id==='common')return box('让上下两排的每格一样大',<>
 {plot(<>{T(160,30,k?'5 ＝ 10 个一半':'上面有 5 个整份')}
 {Array.from({length:k?10:5},(_,j)=><rect key={j} x={13+(k?26:52)*j} y={46} width={k?24:50} height={36} fill={green} rx={3}/>)}
 {Array.from({length:11},(_,j)=><rect key={j} x={13+26*j} y={104} width={24} height={36} fill={k===2&&j===10?orange:'#829ccf'} rx={3}/>)}
 {T(160,168,'下面有 11 个一半')}{k===2&&L(273,40,273,148,orange,true)}</>)}
 {pick(['看整份','切成半份','比较差额'])}</>,['先猜哪一排更长。','只切分，绿色这一排的长短没变。','上面比下面少一个半份。上面减下面，差为 −1/2。'][k])
 if(id==='expand')return box('分两步，把外面的 x 分给两项',<>
 {plot(<>{T(74,81,'x',green)}{T(120,81,'(')}{T(152,81,'x',blue)}{T(200,81,'− 4',orange)}{T(234,81,')')}
 <path d="M74 64 Q113 4 152 64" stroke={blue} fill="none" strokeWidth="3"/>{P(152,64,blue)}
 {k>0&&<><path d="M74 92 Q136 147 200 92" stroke={orange} fill="none" strokeWidth="3"/>{P(200,92,orange)}</>}
 {T(160,164,['x × x ＝ x²','x × (−4) ＝ −4x','x² − 4x'][k],k===1?orange:blue)}</>)}
 {pick(['乘第一项','乘第二项','合起来'])}</>,['蓝线连到第一个 x。','橙线连到带负号的 4。','取 x＝5，5×(5−4) 和 25−20 都等于 5。'][k])
 if(id==='balance')return box('观察等号两边怎样一起变化',<>
 <div className="mathline">{['3x ＋ 2 ＝ 14','3x ＝ 12','x ＝ 4'][k]}</div>
 {plot(<>{Array.from({length:k===2?1:3},(_,j)=><g key={j}><rect x={21+j*34} y={65} width="30" height="56" rx="4" fill="#cceae0"/>{T(36+j*34,98,'x')}</g>)}
 {!k&&T(140,103,'2',orange)}{T(163,100,'＝')}
 {Array.from({length:[14,12,4][k]},(_,j)=><circle key={j} cx={197+j%4*25} cy={112-Math.floor(j/4)*20} r={8} fill={j>=12?orange:blue}/>)}
 {L(13,123,152,123)}{L(181,123,305,123)}{T(160,168,['两边一样多','橙色的 2 都拿走了','每边只取三分之一'][k])}</>)}
 {pick(['原式','两边减 2','再除以 3'])}</>,['每个绿色盒子装着同样多的球。','三个盒子共 12 个球。','一个盒子有 4 个球。代回 3×4＋2＝14。'][k])
 
 if(id==='dataTable')return <Table/>
 if(id==='subset'||id==='complement'){
 const sub=id==='subset',list=sub?[-3,-1,0,2,3]:[1,2,3,4,5,6,7,8]
 return box(sub?'点选一个数，检查它的立方':'亲手划掉 A 中的 1、3、5',<div className="tools">{list.map((x,i)=><button key={i} className={!sub&&marked.includes(x)?'cross':''} aria-pressed={sub?k===i:marked.includes(x)} onClick={()=>sub?set(i):mark(marked.includes(x)?marked.filter(t=>t!==x):[...marked,x])}>{x}</button>)}</div>,sub?'('+list[k]+')³ ＝ '+list[k]**3+(Math.abs(list[k]**3)<5?'，两道关都通过。':'，不在 −5 和 5 之间。'):marked.some(x=>![1,3,5].includes(x))?'划掉了名单 A 以外的数。再点一次可以恢复。':marked.length===3?'剩下 2、4、6、7、8。试着自己数一遍。':'还要划掉 '+(3-marked.length)+' 个。')
 }
 if(id==='fraction'||id==='chance'){
 const f=id==='fraction',n=f?[3,6,9][k]:9
 return box(f?'再细分一次，涂色部分会变吗？':'从 9 个等份里追踪第二次才投中的部分',<>
 {plot(<>{Array.from({length:n},(_,i)=><rect key={i} x={16+i*288/n} y={64} width={288/n-2} height={74} rx={3} fill={f?i<n/3?green:'#cbdfea':i<3?blue:k&&i<5?orange:'#cbdfea'}/>)}{T(160,41,f?n/3+' / '+n:k?'蓝 · 首次中　橙 · 第二次才中':'蓝 · 首次中　浅色 · 继续投')}{T(160,168,f?'同一块饼，切成 '+n+' 份':k?'第二次才中占全部的 2/9':'还剩 6/9 能投第二次')}</>)}
 {pick(f?['分 3 份','分 6 份','分 9 份']:['第一次','再投一次'])}</>,f?'分子和分母一起乘相同的正整数，比例不变。':k?'6 份中的三分之一就是 2 份。':'先取走 9 份中的三分之一。')
 }
 if(['mirror','coordinates','wind','basis'].includes(id)){
 const m=id==='mirror',b=id==='basis',w=id==='wind'
 const x=m?3:b?2+k:w?-3:[3,-3,-3][k], y=m?k?-2:2:b?k:w?-1:[2,2,-1][k]
 const X=158+x*25,Y=105-y*25
 return box(m?'翻到横轴另一边，哪一个数变了？':b?'第二支箭头变长，能只沿横向走回来吗？':w?'先接上船速，再看合成结果':'先看横向，再看竖向',<>
 {plot(<>{L(12,105,304,105,'#a4b9bd')}{L(158,9,158,200,'#a4b9bd')}{T(303,94,m?'实':'x')}{T(172,19,m?'虚':'y')}{T(146,121,'O')}
 {b?<>{L(158,105,208,105,green)}{L(208,105,X,Y,orange)}{T(180,134,'2a')}{T(231,178,'b 代表右 1 上 1 步')}</>:<>{L(158,105,X,105,green,true)}{L(X,105,X,Y,orange,true)}</>}
 {m?<>{L(158,105,X,Y,blue)}{P(X,Y,blue)}</>:arrow(158,105,X,Y,blue)}{T(X,Y+(y<0?23:-13),'('+x+', '+y+')',blue)}
 {w&&k>0&&<>{arrow(X,Y,108,55,orange)}{T(103,39,'(−2, 2)')}{k===2&&arrow(158,105,108,55,green)}</>}
 </>)}{pick(m?['3＋2i','取共轭']:b?['2a','2a＋b','2a＋2b']:w?['视风','加船速','连起终点']:['右 3 上 2','左 3 上 2','左 3 下 1'])}</>,m?'距离平方始终为 3²＋2²＝13。':b?'竖直高度为 '+k+'，完全由 b 的步数决定。':w?['蓝线从原点到 (−3，−1)。','从蓝线终点向右 1、向上 3。','绿色线段的长度就是要查表的速度。'][k]:'横向 '+x+'，竖向 '+y+'。直线距离为 √'+(x*x+y*y)+'。')
 }
 if(id==='squareI')return box('逐格乘，看看两个 6i 从哪来',<>{pick(['第一行','第二行','合并'])}<table><tbody><tr><th>×</th><th>3</th><th>2i</th></tr><tr><th>3</th><td className={k!==1?'lit':''}>9</td><td className={k!==1?'lit':''}>6i</td></tr><tr><th>2i</th><td className={k?'lit':''}>6i</td><td className={k?'lit':''}>4i²</td></tr></tbody></table></>,['3 乘右边的每一项。','2i 也要乘右边的每一项。','9−4 是实部，6i＋6i 是虚数项。'][k])
 if(id==='divideI')return box('哪种操作能把 iz 变成 z？',pick(['乘 i','乘 −i','乘 −1']),['i²z＝−z，还差一个负号。','−i²z＝z，右边也乘 −i。','−iz 仍然带 i。'][k])
 if(id==='input'||id==='period'){
 const a=id==='input',x=a?2+k/8:[-.75,.75,2.75][k],y=a?5-2*x:-.5
 const X=(u:number)=>88+62*u,Y=(v:number)=>100-v*53
 return box(a?'拖动输入，观察点在何时穿过横轴':'想办法把橙点搬进绿色区间',<>
 {plot(<><rect x={X(2)} y={20} width={62} height={160} fill="#d9efe4"/>{L(8,100,308,100,'#a7b7c5')}{L(88,12,88,190,'#a7b7c5')}{L(X(2),Y(1),X(3),Y(-1))}{T(X(2),34,'2')}{T(X(3),34,'3')}{T(301,89,'x')}{T(75,20,'y')}{L(11,Y(y),302,Y(y),orange,true)}{P(X(x),Y(y))}{T(X(x),Y(y)+24,String(x),orange)}</>)}
 {a?range('移动 x',8):pick(['原位置','左右翻折','向右走 2'])}</>,a?'5 − 2 × '+x+' ＝ '+y:['虚线表示同一高度，绿色部分才有已知公式。','0.75 仍在绿色区间外。','2.75 落在绿色区间，高度为 −0.5。'][k])
 }
 if(id==='sequence'||id==='cancel'){
 const n=k+1
 return id==='sequence'?box('观察最后两张卡，相差还是相乘？',<>{pick(['每步加 1','每步乘 2'])}<div className="cards">{[0,1,2,3].map(i=><div key={i}><small>第 {i+1} 项</small><strong>{k?3*2**i:3+i}</strong></div>)}</div></>,k?'6÷3＝12÷6＝24÷12＝2。':'4−3＝5−4＝6−5＝1。'):box('换一个项号，看看消去分母后剩下什么',<>{range('项号 n＝'+n,6)}<div className="cards">{[n,n+1,n*(n+1)].map((v,i)=><div key={i}><small>第 {i+1} 项</small>{n*(n+1)}÷{v}<strong>{n*(n+1)/v}</strong></div>)}</div></>,'左边剩 '+(n+1)+' 倍，右边剩 '+n+' 倍和常数 1。')
 }
 if(id==='sumDiff'){
 const n=k+1,sn=n*n+2*n,sp=(n-1)*(n-1)+2*(n-1),an=sn-sp
 return box('拖动项号，看总和 Sₙ 减去前一项总和 Sₙ₋₁ 剩下什么',<>
 {range('当前项号 n ＝ '+n,4)}
 <div className="cards">
  <div><small>前 {n} 项总和</small>S<sub>{n}</sub><strong>{sn}</strong></div>
  <div><small>{n===1?'前面无项':'前 '+(n-1)+' 项总和'}</small>{n===1?'—':<>S<sub>{n-1}</sub></>}<strong>{n===1?'—':sp}</strong></div>
  <div><small>单独第 {n} 项</small>a<sub>{n}</sub><strong>{an}</strong></div>
 </div></>,n===1?'n＝1 时前面没有项，直接算 a₁＝S₁＝3。':`从总和 ${sn} 中拿走前 ${n-1} 项的和 ${sp}，剩下的就是第 ${n} 项 a${n}＝${an}。`)
 }
 if(id==='classicProb'){
 const hit=(i:number,j:number)=>k===0?true:k===1?i===j:k===2?i!==j:i+j===5
 const cnt=k===0?16:k===1?4:k===2?12:4
 return box('切换要找的事件，数清亮起的格子占 16 格的几分之几',<>
 {plot(<>{Array.from({length:4},(_,r)=>Array.from({length:4},(_,c)=>{const on=hit(r+1,c+1),x=68+c*48,y=24+r*42;return <g key={r+'-'+c}>
  <rect x={x} y={y} width="42" height="36" rx="6" fill={on?'#cdebe0':'#f1f5f8'} stroke={on?green:'#cbd8df'} strokeWidth={on?2:1}/>
  {T(x+21,y+23,`(${r+1},${c+1})`,on?green:'#7a929e')}
 </g>}))}</>)}
 {pick(['全部 16 种','两次同号','两次不同','和为 5'])}</>,`符合条件的格子有 ${cnt} 个，全部等可能结果 16 个 ⇒ 概率 ${cnt}/16。`)
 }
 if(id==='seqSum'){
 const isGeo=k===2,isOne=k===1
 return box('切换等差倒序拼矩形、等比 q＝1 与 q＝2',<>
 {plot(k===0?<>{[2,5,8,11,14].map((v,i)=>{const h=v*9,h2=(16-v)*9,x=48+i*46;return <g key={i}>
  <rect x={x} y={175-h} width="34" height={h} rx="4" fill="#cdebe0" stroke={green} strokeWidth="1.5"/>
  <rect x={x} y={175-h-h2} width="34" height={h2} rx="4" fill="#fde9d8" stroke={orange} strokeWidth="1.5" strokeDasharray="3 2"/>
  {T(x+17,193,String(v),green)}
 </g>})}{T(160,18,'每列拼成 16，5 列共 80，一半得 40',blue)}</>:
 <>{(isOne?[3,3,3,3]:[2,4,8,16]).map((v,i)=>{const h=v*8.5,x=56+i*56;return <g key={i}>
  <rect x={x} y={175-h} width="40" height={h} rx="5" fill={isOne?'#e4ecfc':'#cdebe0'} stroke={isOne?blue:green} strokeWidth="1.8"/>
  {T(x+20,168-h,String(v),isOne?blue:green)}{T(x+20,193,'a'+(i+1))}
 </g>})}{T(160,20,isOne?'q＝1：每项都为 3，直接 4×3＝12':'q＝2：2(1−2⁴)/(1−2)＝30',isOne?blue:green)}</>)}
 {pick(['等差倒序拼矩形','等比 q＝1','等比 q＝2'])}</>,k===0?'把数列倒过来叠上去，拼成宽 5 高 16 的矩形，总和正好是一半：40。':isOne?'公比 q＝1 时分母 1−q＝0 不能套分式，直接乘项数！':'公比 q≠1 时套用 a₁(1−qⁿ)/(1−q) 即可一步算总和。')
 }
 if(id==='vecCoord'){
 const pts:[string,number,number,number][]=[['B(2,0,0)',2,0,0],['D(0,3,0)',0,3,0],['P(0,0,2)',0,0,2],['C(2,3,0)',2,3,0]]
 const [lbl,vx,vy,vz]=pts[k]
 const proj=(x:number,y:number,z:number):[number,number]=>[150-x*28+y*36,154+x*16+y*8-z*42]
 const O=proj(0,0,0),X=proj(3,0,0),Y=proj(0,3.6,0),Z=proj(0,0,2.8),Q=proj(vx,vy,vz),Qx=proj(vx,0,0),Qxy=proj(vx,vy,0)
 return box('点选顶点，看它从原点 A 沿 x、y、z 轴各走了几步',<>
 {plot(<>{arrow(O[0],O[1],X[0],X[1],green)}{arrow(O[0],O[1],Y[0],Y[1],blue)}{arrow(O[0],O[1],Z[0],Z[1],orange)}
 {T(X[0]-10,X[1]+14,'x',green)}{T(Y[0]+12,Y[1]+6,'y',blue)}{T(Z[0],Z[1]-10,'z',orange)}{T(O[0]-14,O[1]+4,'A')}
 {vx>0&&L(O[0],O[1],Qx[0],Qx[1],green)}{vy>0&&L(Qx[0],Qx[1],Qxy[0],Qxy[1],blue,true)}{vz>0&&L(Qxy[0],Qxy[1],Q[0],Q[1],orange)}
 {P(Q[0],Q[1],orange)}{T(Q[0]+(vx&&vy?18:0),Q[1]-12,lbl,orange)}</>)}
 {pick(['顶点 B','顶点 D','顶点 P','顶点 C'])}</>,`从原点 A 出发：沿 x 走 ${vx}，沿 y 走 ${vy}，沿 z 走 ${vz} ⇒ 坐标 ${lbl}。`)
 }
 if(id==='derivMono'){
 const x=-2+k*.4,y=(x**3)/3-x,sl=x*x-1
 const X=(u:number)=>160+u*56,Y=(v:number)=>106-v*46
 const col=Math.abs(sl)<.05?blue:sl>0?green:orange
 const pts=Array.from({length:81},(_,i)=>{const u=-2.1+i*.0525;return [X(u),Y((u**3)/3-u)].join(',')}).join(' ')
 return box('拖动切点，观察切线斜率 f′(x) 的正负与曲线升降',<>
 {plot(<>{L(16,106,304,106,'#9eb2bc')}{L(160,12,160,198,'#9eb2bc')}
 <polyline points={pts} fill="none" stroke="#456572" strokeWidth="2.4"/>
 {L(X(x-.55),Y(y-sl*.55),X(x+.55),Y(y+sl*.55),col)}{P(X(x),Y(y),col)}
 {T(X(-1),124,'−1')}{T(X(1),124,'1')}{T(76,26,`x=${fmt(x)}  f′=${fmt(sl)}`,col)}</>)}
 {range('移动横坐标 x ＝ '+fmt(x),10)}</>,Math.abs(sl)<.05?'此处 f′(x)＝0，切线水平，正是增减转折点！':sl>0?'f′(x)＞0，绿色切线朝上，曲线正在递增上坡。':'f′(x)＜0，橙色切线朝下，曲线正在递减下坡。')
 }
 if(id==='lineConic'){
 const m=-3.2+k*.8,disc=48*(7-m*m)
 const X=(u:number)=>160+u*36,Y=(v:number)=>106-v*36
 const roots=disc>1e-6?[(-8*m-Math.sqrt(disc))/14,(-8*m+Math.sqrt(disc))/14]:Math.abs(disc)<=1e-6?[-8*m/14]:[]
 return box('拖动截距 m，看直线 y＝x＋m 与椭圆有几个交点',<>
 {plot(<>{L(18,106,302,106,'#a3b7c0')}{L(160,12,160,198,'#a3b7c0')}
 <ellipse cx="160" cy="106" rx={72} ry={36*Math.sqrt(3)} fill="#e6f4ee" stroke={green} strokeWidth="2.2"/>
 {L(X(-3.6),Y(-3.6+m),X(3.6),Y(3.6+m),blue)}
 {roots.map((rx,i)=><g key={i}>{P(X(rx),Y(rx+m),orange)}</g>)}
 {T(84,26,`Δ = ${fmt(disc)}`,disc>0?green:disc<0?orange:blue)}</>)}
 {range('截距 m ＝ '+fmt(m),8)}</>,disc>1e-6?`Δ＝${fmt(disc)}＞0：直线穿过椭圆，有 2 个不同交点。`:Math.abs(disc)<=1e-6?'Δ＝0：刚好相切，只有 1 个交点。':`Δ＝${fmt(disc)}＜0：直线离开椭圆，无交点。`)
 }
 if(id==='expectVal'){
 const dists=[[9/27,6/27,4/27,8/27],[.25,.25,.25,.25],[.1,.15,.25,.5]]
 const ps=dists[k],ex=ps.reduce((s,p,i)=>s+(i+1)*p,0)
 const X=(v:number)=>52+(v-1)*72
 return box('切换概率分布，看天平重心（期望 E(X)）如何移动',<>
 {plot(<>{L(36,156,284,156,'#4f6b77')}
 {ps.map((p,i)=>{const h=p*170,x=X(i+1);return <g key={i}>
  <rect x={x-18} y={156-h} width="36" height={h} rx="5" fill="#cdebe0" stroke={green} strokeWidth="1.6"/>
  {T(x,148-h,Math.round(p*100)+'%',green)}{T(x,175,'X='+(i+1))}
 </g>})}
 <polygon points={`${X(ex)},157 ${X(ex)-10},173 ${X(ex)+10},173`} fill={orange}/>
 {T(X(ex),194,`E(X)≈${fmt(ex)}`,orange)}</>)}
 {pick(['2026投篮(65/27)','均匀分布','偏重右侧'])}</>,`支点停在 E(X) ≈ ${fmt(ex)}：哪边概率高，重心就被拉向哪边。`)
 }
 if(id==='chiSquare'){
 const vals=[2.5,7.2,765.625],v=vals[k],px=k===0?78:k===1?175:282
 return box('切换算出的 χ² 值，对照右侧三个临界值标尺',<>
 {plot(<><rect x="20" y="74" width="280" height="24" rx="12" fill="#eef4f8" stroke="#c8d8e2"/>
 <rect x="108" y="74" width="192" height="24" rx="10" fill="#fde9d8"/>
 {[[108,'3.841','0.05'],[156,'6.635','0.01'],[214,'10.828','0.001']].map(([x,c,a])=><g key={String(a)}>
  {L(Number(x),66,Number(x),108,orange,true)}{T(Number(x),58,String(c),orange)}{T(Number(x),126,'α='+a)}
 </g>)}
 {P(px,86,v>6.635?green:blue)}{T(px,154,`χ² = ${v}`,v>6.635?green:blue)}</>)}
 {pick(['χ²＝2.5','χ²＝7.2','2025真题 765.6'])}</>,k===0?'2.5＜3.841：未达临界值，不能拒绝无关假设。':k===1?'7.2 超过 6.635（α＝0.01），在该标准下认为有关。':'765.625 远超 10.828，在 α＝0.001 下强力认为检查结果与患病有关。')
 }
 if(id==='derivExt'){
 const X=(u:number)=>142+u*44,Y=(v:number)=>138-v*6.2
 const pts=Array.from({length:101},(_,i)=>{const u=-2+i*.05;return [X(u),Y(u**3-3*u)].join(',')}).join(' ')
 const focus=[[-1,2,'极大值 2'],[1,-2,'极小值 −2'],[3,18,'右端点 18（最大！）']][k] as [number,number,string]
 return box('切换关键点，对比局部极大值与右端点高度',<>
 {plot(<>{L(18,138,302,138,'#a3b7c0')}{L(142,14,142,196,'#a3b7c0')}
 <polyline points={pts} fill="none" stroke="#3f6270" strokeWidth="2.4"/>
 {P(X(-1),Y(2),blue)}{P(X(1),Y(-2),blue)}{P(X(-2),Y(-2),green)}{P(X(3),Y(18),orange)}
 {P(X(focus[0]),Y(focus[1]),orange)}{T(Math.min(242,Math.max(70,X(focus[0]))),Math.max(24,Y(focus[1])-12),focus[2],orange)}
 {T(X(-2),156,'−2')}{T(X(3),156,'3')}</>)}
 {pick(['极大值点','极小值点','右端点最高'])}</>,k===2?'右端点 f(3)＝18 远高于局部极大值 2，求最值一定要比端点！':'f′(x)＝0 只给出局部峰谷，还要把两端点一起比大小。')
 }
 if(id==='vecNormal'){
 const ang=[30,45,60,90][k],rad=ang*Math.PI/180
 return box('改变两平面夹角，观察两法向量夹角怎样同步变化',<>
 {plot(<>{L(60,156,260,156,green)}{L(160,156,160+95*Math.cos(rad),156-95*Math.sin(rad),blue)}
 {arrow(160,156,160,72,green)}{arrow(160,156,160-84*Math.sin(rad),156-84*Math.cos(rad),orange)}
 {T(176,78,'n₁',green)}{T(146-84*Math.sin(rad),152-84*Math.cos(rad),'n₂',orange)}{T(246,174,'平面1')}{T(160,26,`夹角 ${ang}°  |cos| = ${fmt(Math.cos(rad))}`,blue)}</>)}
 {pick(['30°','45°','60°','90° 垂直'])}</>,ang===90?'两法向量垂直（n₁·n₂＝0）时，两个平面互相垂直！':`两平面夹角与两法向量夹角相等或互补，直接算 |n₁·n₂|÷(|n₁||n₂|)＝${fmt(Math.cos(rad))}。`)
 }
 if(id==='vietaChord'){
 const sl=[0,1,2][k],len=fmt(Math.sqrt(1+sl*sl)*2)
 return box('改变斜率 k，看弦长 |AB| 为什么一定要乘 √(1＋k²)',<>
 {plot(<><ellipse cx="160" cy="106" rx="108" ry="64" fill="#eaf5f0" stroke={green} strokeWidth="2"/>
 {L(110,126,210,126,blue,true)}{L(210,126,210,126-sl*34,blue,true)}{L(110,126,210,126-sl*34,orange)}
 {P(110,126,orange)}{P(210,126-sl*34,orange)}
 {T(160,145,'|x₁−x₂| = 2',blue)}{sl>0&&T(248,126-sl*17,`k|x₁−x₂|=${2*sl}`,blue)}{T(160,30,`|AB| = √(1+${sl}²)×2 ≈ ${len}`,orange)}</>)}
 {pick(['k＝0 水平','k＝1 斜着','k＝2 更陡'])}</>,sl===0?'水平弦时 k＝0，|AB| 就是 |x₁−x₂|。':`斜着切时，弦长是直角三角形斜边，必须乘 √(1＋k²) 得到 ${len}。`)
 }
 if(id==='compFunc'){
 const modes=[['增 ↑','增 ↑','总效果：递增 ↑',green],['增 ↑','减 ↓','总效果：递减 ↓',orange],['减 ↓','增 ↑','总效果：递减 ↓',orange],['减 ↓','减 ↓','总效果：递增 ↑',green]]
 const [in1,out1,res,c]=modes[k]
 return box('切换内外两层的增减方向，看总效果如何合成',<>
 {plot(<><rect x="18" y="64" width="76" height="58" rx="10" fill="#eaf4fc" stroke={blue} strokeWidth="1.8"/>
 <rect x="122" y="64" width="76" height="58" rx="10" fill="#eef6f2" stroke={green} strokeWidth="1.8"/>
 <rect x="226" y="64" width="76" height="58" rx="10" fill="#fdf2e4" stroke={orange} strokeWidth="1.8"/>
 {arrow(94,93,120,93,blue)}{arrow(198,93,224,93,green)}
 {T(56,88,'输入 x',blue)}{T(56,109,'增大 ↑',blue)}{T(160,88,'内层 u',green)}{T(160,109,in1,green)}{T(264,88,'外层 y',orange)}{T(264,109,out1,orange)}
 {T(160,164,res,c)}</>)}
 {pick(['增+增','增+减','减+增','减+减'])}</>,k===0||k===3?'内外两层方向一致（同增或同减），负负得正，合起来递增！':'内外两层方向相反（一增一减），合起来递减。')
 }
 if(id==='seqSplit'){
 const n=k+2
 return box('拖动项数 n，看中间相邻项如何一对对全部抵消',<>
 {range('求和项数 n ＝ '+n,4)}
 <div className="cards">
  <div><small>首项保留</small><strong>1</strong></div>
  <div><small>中间抵消</small><strong>{n-1} 对全消</strong></div>
  <div><small>尾项保留</small><strong>−1/{n+1}</strong></div>
 </div></>,`1 − 1/${n+1} ＝ ${n}/${n+1}。无论加到第几项，最后都只剩一头一尾！`)
 }
 if(id==='seqShift'){
 return box('按步骤点开，看乘公比错一位后为什么中间变成等比数列',<>
 {plot(<><rect x="14" y="24" width="292" height="36" rx="8" fill="#eaf5f0" stroke={green} strokeWidth="1.5"/>
 {T(160,47,'Sₙ  =  1·2 + 2·2² + 3·2³ + … + n·2ⁿ',green)}
 {k>=1&&<><rect x="14" y="76" width="292" height="36" rx="8" fill="#eaf3fc" stroke={blue} strokeWidth="1.5"/>
 {T(160,99,'2Sₙ =        1·2² + 2·2³ + … + n·2ⁿ⁺¹',blue)}</>}
 {k>=2&&<><rect x="14" y="130" width="292" height="44" rx="8" fill="#fdeee3" stroke={orange} strokeWidth="1.8"/>
 {T(160,150,'−Sₙ = (2 + 2² + 2³ + … + 2ⁿ) − n·2ⁿ⁺¹',orange)}
 {T(160,168,'最后别忘乘 −1 ⇒ Sₙ = (n−1)·2ⁿ⁺¹ + 2','#9c3a1a')}</>}</>)}
 {pick(['① 写 Sₙ','② 乘 2 错位','③ 上下相减'])}</>,k===0?'先按升幂写好原和 Sₙ。':k===1?'乘公比 2 后整体向右错一格，同次幂上下对齐！':'上下相减后系数全变成 1，中间就是普通等比数列；尾项带负号！')
 }
 if(id==='derivParam'){
 const a=.15+k*.07,maxV=1/Math.E,ok=a>=maxV
 const X=(u:number)=>26+u*42,Y=(v:number)=>166-v*240
 const pts=Array.from({length:80},(_,i)=>{const u=.35+i*.078;return [X(u),Y(Math.log(u)/u)].join(',')}).join(' ')
 return box('拖动水平线 y＝a，什么时候才能完全压住曲线 g(x)＝(ln x)/x？',<>
 {plot(<>{L(20,166,304,166,'#a3b7c0')}{L(26,16,26,188,'#a3b7c0')}
 <polyline points={pts} fill="none" stroke={ok?green:orange} strokeWidth="2.5"/>
 {L(20,Y(a),304,Y(a),ok?green:blue,true)}{P(X(Math.E),Y(maxV),orange)}
 {T(X(Math.E),Y(maxV)-12,'最高点 (e, 1/e≈0.37)',orange)}{T(262,Y(a)-7,`y=${fmt(a)}`,ok?green:blue)}</>)}
 {range('调整水平线高度 a ＝ '+fmt(a),6)}</>,ok?`a＝${fmt(a)} ≥ 1/e≈0.368：水平线全程压住曲线，恒成立！`:`a＝${fmt(a)} ＜ 0.368：峰顶露出了水平线上方，不满足恒成立。`)
 }
 if(id==='conicFixed'){
 const sl=-1.5+k*.5,X=(u:number)=>190+u*36,Y=(v:number)=>104-v*28
 return box('转动斜率 k，观察直线 y＝k(x＋2)−1 绕着哪个点永远不动',<>
 {plot(<>{L(18,104,302,104,'#a3b7c0')}{L(190,14,190,194,'#a3b7c0')}
 {[-1.5,-0.5,0.5,1.5].map((s,i)=><g key={i}>{L(X(-4.5),Y(s*(-2.5)-1),X(2.5),Y(s*4.5-1),'#d5e2ea',true)}</g>)}
 {L(X(-4.5),Y(sl*(-2.5)-1),X(2.5),Y(sl*4.5-1),blue)}{P(X(-2),Y(-1),orange)}
 {T(X(-2)+28,Y(-1)+20,'定点 (−2, −1)',orange)}{T(76,28,`当前斜率 k = ${fmt(sl)}`,blue)}</>)}
 {range('转动斜率 k ＝ '+fmt(sl),6)}</>,'无论 k 怎么变，令 x＋2＝0 就消掉了 k，直线始终锁死在定点 (−2, −1)！')
 }
 if(id==='funcZero'){
 const a=-3+k*.75,X=(u:number)=>160+u*50,Y=(v:number)=>106-v*22
 const pts=Array.from({length:91},(_,i)=>{const u=-2.2+i*.049;return [X(u),Y(u**3-3*u)].join(',')}).join(' ')
 const cnt=Math.abs(a)<2?3:Math.abs(a)===2?2:1
 return box('上下拖动水平线 y＝a，数一数它和 y＝x³−3x 有几个交点',<>
 {plot(<>{L(18,106,302,106,'#a3b7c0')}{L(160,12,160,198,'#a3b7c0')}
 <polyline points={pts} fill="none" stroke="#3f6270" strokeWidth="2.4"/>
 {L(22,Y(2),298,Y(2),'#d4dee4',true)}{L(22,Y(-2),298,Y(-2),'#d4dee4',true)}
 {L(20,Y(a),300,Y(a),cnt===3?green:cnt===2?blue:orange)}{P(X(-1),Y(2),blue)}{P(X(1),Y(-2),blue)}
 {T(256,Y(a)-8,`y=${fmt(a)} · ${cnt}个交点`,cnt===3?green:cnt===2?blue:orange)}</>)}
 {range('调整参数 a ＝ '+fmt(a),8)}</>,cnt===3?`a＝${fmt(a)} 落在 (−2, 2) 之间，水平线穿过三段单调区间，恰有 3 个零点！`:cnt===2?`a＝${fmt(a)} 刚好擦过极值点，恰有 2 个零点。`:`a＝${fmt(a)} 超出极值范围，只有 1 个零点。`)
 }
 if(id==='logicUse'){
 return box('切换查看范围包含关系，或一键演示量词否定翻转',<>
 {plot(k<2?<><ellipse cx="160" cy="108" rx="116" ry="70" fill="#eaf3fc" stroke={blue} strokeWidth="2"/>
 <ellipse cx="132" cy="112" rx="54" ry="38" fill="#d9f0e6" stroke={green} strokeWidth="2.2"/>
 {T(132,116,'x = 2',green)}{T(226,102,'x² = 4',blue)}{T(226,124,'(含 −2)',blue)}
 {T(160,24,k===0?'小圈在里 ⇒ 充分成立 (A⇒B)':'大圈含 −2 ⇒ 必要不成立 (B⇏A)',k===0?green:orange)}</>:
 <><rect x="20" y="34" width="280" height="44" rx="10" fill="#eaf3fc" stroke={blue} strokeWidth="1.6"/>
 {T(160,61,'原命题：∀ x ∈ R ，x² ≥ 0',blue)}
 {arrow(160,82,160,112,orange)}
 <rect x="20" y="118" width="280" height="44" rx="10" fill="#fdeee3" stroke={orange} strokeWidth="1.8"/>
 {T(160,145,'否定：∃ x ∈ R ，x² ＜ 0',orange)}</>)}
 {pick(['充分 A⇒B','必要 B⇏A','量词否定翻转'])}</>,k===0?'小范围 {2} 一定落在 {−2,2} 里，所以 x＝2 是 x²＝4 的充分条件。':k===1?'x²＝4 还能取到 −2，推不回 x＝2，所以不必要。':'量词否定口诀：改量词（∀↔∃）并否结论（≥↔＜），前面范围不变。')
 }
 if(id==='quadIneq'){
 const X=(u:number)=>125+u*32,Y=(v:number)=>116-v*11
 const pts=Array.from({length:81},(_,i)=>{const u=-2.1+i*.09;return [X(u),Y(u*u-3*u-4)].join(',')}).join(' ')
 return box('切换看横轴下方、上方，或闭区间含顶点的值域',<>
 {plot(k<2?<>{L(14,116,306,116,'#9eb2bc')}{L(125,14,125,196,'#9eb2bc')}
 <polyline points={pts} fill="none" stroke="#456572" strokeWidth="2.3"/>
 {k===0?<line x1={X(-1)} y1={116} x2={X(4)} y2={116} stroke={green} strokeWidth="6"/>:<><line x1={18} y1={116} x2={X(-1)} y2={116} stroke={orange} strokeWidth="6"/><line x1={X(4)} y1={116} x2={302} y2={116} stroke={orange} strokeWidth="6"/></>}
 {P(X(-1),116,blue)}{P(X(4),116,blue)}{T(X(-1),137,'−1')}{T(X(4),137,'4')}
 {T(160,26,k===0?'＜0 取中间：(−1, 4)':'＞0 取两边：(−∞,−1)∪(4,+∞)',k===0?green:orange)}</>:
 <>{L(18,166,302,166,'#9eb2bc')}{L(180,18,180,192,'#9eb2bc')}
 <rect x={180-2*48} y="24" width={3*48} height="142" fill="#e5f4ed"/>
 <polyline points={Array.from({length:61},(_,i)=>{const u=-2+i*.05;return [180+u*48,166-((u+1)**2)*28].join(',')}).join(' ')} fill="none" stroke={green} strokeWidth="2.8"/>
 {P(180-48,166,orange)}{P(180+48,166-112,blue)}{T(132,184,'顶点(−1,0)',orange)}{T(246,48,'最高(1,4)',blue)}</>)}
 {pick(['＜0 取中间','＞0 取两边','闭区间查顶点'])}</>,k===0?'抛物线开口向上，落在横轴下方的部分正好夹在两根 −1 和 4 之间。':k===1?'落在横轴上方的部分在两根外侧。':'顶点 x＝−1 在 [−2,1] 内，最小值是 0 而不是端点值 1！')
 }
 if(id==='amgm'){
 const x=.5+k*.5,y=x+4/x,eq=Math.abs(x-2)<.05
 const X=(u:number)=>30+u*64,Y=(v:number)=>182-v*17
 const pts=Array.from({length:75},(_,i)=>{const u=.45+i*.05;return [X(u),Y(u+4/u)].join(',')}).join(' ')
 return box('拖动 x，观察 y＝x＋4/x 什么时候碰到最低红线 y＝4',<>
 {plot(<>{L(20,182,302,182,'#9eb2bc')}{L(30,14,30,190,'#9eb2bc')}
 {L(20,Y(4),300,Y(4),orange,true)}
 <polyline points={pts} fill="none" stroke={green} strokeWidth="2.5"/>
 {P(X(x),Y(y),eq?orange:blue)}{T(X(x),Math.max(24,Y(y)-12),`x=${fmt(x)}  y=${fmt(y)}`,eq?orange:blue)}
 {T(254,Y(4)+16,'最低线 2√4=4',orange)}</>)}
 {range('移动正数 x ＝ '+fmt(x),6)}</>,eq?'当 x＝4/x 即 x＝2 时，两项相等，刚好取到最小值 4！':`当前 x＝${fmt(x)}，4/x＝${fmt(4/x)}，两项不等，和 ${fmt(y)}＞4。`)
 }
 if(id==='normalDist'){
 const X=(u:number)=>160+(u-1.95)*240,g=(u:number,mu:number)=>Math.exp(-((u-mu)**2)/(2*.01))
 const curve=(mu:number)=>Array.from({length:81},(_,i)=>{const u=1.45+i*.0125;return [X(u),166-g(u,mu)*118].join(',')}).join(' ')
 return box('对照 2024 第 9 题，看 2.0 分别在两条钟形曲线的哪一侧',<>
 {plot(<>{L(16,166,304,166,'#9eb2bc')}
 {(k===0||k===2)&&<polyline points={curve(1.8)} fill="none" stroke={green} strokeWidth="2.4"/>}
 {(k===1||k===2)&&<polyline points={curve(2.1)} fill="none" stroke={blue} strokeWidth="2.4"/>}
 {L(X(2),20,X(2),172,orange,true)}{T(X(2),18,'阈值 2.0',orange)}
 {T(X(1.8),184,'μ₁=1.8',green)}{T(X(2.1),184,'μ₂=2.1',blue)}
 {T(84,36,k===0?'P(X>2) < 0.16 < 0.2':k===1?'P(Y>2) ≈ 0.84 > 0.8':'两峰相距 0.3',k===0?green:blue)}</>)}
 {pick(['看 X 曲线','看 Y 曲线','双曲线对比'])}</>,k===0?'2.0 比均值 1.8 高出 2σ，右侧尾巴很小，远小于 0.2。':k===1?'2.0 比均值 2.1 低 1σ，由对称性右侧面积约 0.8413＞0.8。':'只看阈值在均值左边还是右边，立刻就能比出与 0.5 的大小！')
 }
 if(id==='counting'){
 return box('对比“有序排列 A”与“无序组合 C”，以及杨辉三角二项式系数',<>
 {plot(k===0?<>{['AB','BA','AC','CA','AD','DA','BC','CB','BD','DB','CD','DC'].map((s,i)=><g key={s}>
  <rect x={22+(i%4)*70} y={32+Math.floor(i/4)*46} width="58" height="34" rx="7" fill="#eaf3fc" stroke={blue}/>
  {T(51+(i%4)*70,54,s,blue)}</g>)}{T(160,20,'区分顺序：A₄² = 4×3 = 12 种',blue)}</>:
 k===1?<>{['{A,B}','{A,C}','{A,D}','{B,C}','{B,D}','{C,D}'].map((s,i)=><g key={s}>
  <rect x={26+(i%3)*94} y={48+Math.floor(i/3)*56} width="80" height="40" rx="8" fill="#e5f4ed" stroke={green}/>
  {T(66+(i%3)*94,73,s,green)}</g>)}{T(160,24,'不计顺序：C₄² = 12÷2 = 6 种',green)}</>:
 <>{[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]].map((row,r)=>row.map((v,c)=>{const x=160+(c-r/2)*44,y=36+r*34;return <g key={r+'-'+c}>
  <circle cx={x} cy={y} r="14" fill={r===4&&c===2?'#fde9d8':'#eaf5f0'} stroke={r===4&&c===2?orange:green}/>
  {T(x,y+5,String(v),r===4&&c===2?orange:green)}</g>}))}{T(160,198,'(x+1)⁴ 系数：1, 4, 6, 4, 1',orange)}</>)}
 {pick(['排列 A₄²=12','组合 C₄²=6','二项式 (x+1)⁴'])}</>,k===0?'AB 和 BA 算两种不同排法，共 12 种。':k===1?'把互换顺序的每两对合并，12÷2＝6 种。':'第 5 行中间的 6 就是 C₄²，即 x² 项的系数！')
 }
 if(id==='doubleAngle'){
 const deg=[30,45,60][k],r=deg*Math.PI/180,s=Math.sin(r),c=Math.cos(r),c2=Math.cos(2*r)
 return box('切换角 α，核对 sin²α＋cos²α＝1 与二倍角三种公式完全相等',<>
 {plot(<><circle cx="100" cy="110" r="64" fill="none" stroke="#c5d6df" strokeWidth="2"/>
 {L(28,110,172,110,'#a7b9c2')}{L(100,38,100,182,'#a7b9c2')}
 {arrow(100,110,100+64*c,110-64*s,green)}{arrow(100,110,100+64*c2,110-64*Math.sin(2*r),orange)}
 {T(100+74*c,110-68*s,`α=${deg}°`,green)}{T(100+74*c2,108-70*Math.sin(2*r),`2α=${2*deg}°`,orange)}
 <rect x="186" y="42" width="122" height="128" rx="10" fill="#f5f9fb" stroke="#d4e2e8"/>
 {T(247,68,`cos²−sin² = ${fmt(c*c-s*s)}`,blue)}{T(247,104,`1−2sin² = ${fmt(1-2*s*s)}`,green)}{T(247,140,`2cos²−1 = ${fmt(2*c*c-1)}`,orange)}</>)}
 {pick(['α＝30°','α＝45°','α＝60°'])}</>,`α＝${deg}° 时，2α＝${2*deg}°，cos 2α 的三种变形全都等于 ${fmt(c2)}。`)
 }
 if(id==='commonTan'){
 const a=k*.231,hit=k===3,X=(u:number)=>165+u*85,Y=(v:number)=>132-v*46
 const ePts=Array.from({length:60},(_,i)=>{const u=-1.3+i*.035;return [X(u),Y(Math.exp(u)+u)].join(',')}).join(' ')
 const lPts=Array.from({length:65},(_,i)=>{const u=-.88+i*.035;return [X(u),Y(Math.log(u+1)+a)].join(',')}).join(' ')
 return box('上下平移蓝色对数曲线，让它刚好贴住橙色切线 y＝2x＋1',<>
 {plot(<>{L(14,132,306,132,'#9eb2bc')}{L(165,12,165,196,'#9eb2bc')}
 <polyline points={ePts} fill="none" stroke={green} strokeWidth="2.4"/>
 <polyline points={lPts} fill="none" stroke={blue} strokeWidth="2.4"/>
 {L(X(-1.1),Y(-1.2),X(.7),Y(2.4),orange)}
 {P(X(0),Y(1),green)}{P(X(-.5),Y(0),hit?orange:blue)}
 {T(X(0)+28,Y(1)+12,'(0,1)',green)}{T(X(-.5)-28,Y(0)+16,'(−0.5,0)',orange)}{T(74,26,`a ≈ ${fmt(a)}`,hit?orange:blue)}</>)}
 {range('调整参数 a ＝ '+fmt(a)+(hit?' (ln 2)':''),5)}</>,hit?'a＝ln 2 ≈ 0.693：蓝线在 (−1/2, 0) 处刚好与橙色切线相切！':'移动 a 直到蓝色对数曲线刚好贴住橙线 y＝2x＋1 且不穿过它。')
 }
 if(id==='circumSphere'){
 const z=(k-2)*.4,ob=Math.sqrt(3+z*z),op=Math.sqrt(1+(z-Math.sqrt(2))**2),hit=k===2
 return box('拖动球心高度 z，看 O 到 B 和到 P 的距离何时相等（2025#17）',<>
 {plot(<>{L(30,152,290,152,'#9eb2bc')}{L(140,26,140,178,'#9eb2bc')}
 {P(140,56,blue)}{P(240,152,green)}{P(140,152-z*56,orange)}
 {L(140,152-z*56,140,56,blue,true)}{L(140,152-z*56,240,152,green,true)}
 {T(124,54,'P',blue)}{T(252,156,'B',green)}{T(112,152-z*56,'O(0,1,z)',orange)}
 {T(224,42,`OB ≈ ${fmt(ob)}`,green)}{T(224,66,`OP ≈ ${fmt(op)}`,blue)}{T(224,94,hit?'等距 √3 ⇒ z=0 在底面！':'距离不等',hit?orange:'#607884')}</>)}
 {range('球心竖坐标 z ＝ '+fmt(z),4)}</>,hit?'当且仅当 z＝0 时，OP＝OB＝OC＝OD＝√3，所以球心 O(0,1,0) 就在底面内！':'球心到所有顶点必须等距，继续调 z 让 OB 与 OP 相等。')
 }
 if(id==='root')return box('小正方形面积为 3，边长扩大后面积怎么变？',<>{plot(<>{Array.from({length:(k+1)**2},(_,j)=><g key={j}><rect x={160-(k+1)*26+j%(k+1)*52} y={23+Math.floor(j/(k+1))*52} width={50} height={50} rx={4} fill="#cdebe0"/>{T(185-(k+1)*26+j%(k+1)*52,54+Math.floor(j/(k+1))*52,'3')}</g>)}</>)}{pick(['原边长','变 2 倍','变 3 倍'])}</>,'面积＝'+(k+1)**2+' × 3 ＝ '+3*(k+1)**2+'。')

 if(id==='midpoint'){
 const x=92+1.78*(k+30),y=26+1.4*(k+30)
 return box('移动 E，让橙线与底边平行',<>
 {plot(<>{L(92,26,34,166)}{L(92,26,270,166)}{L(34,166,270,166,blue)}{L(63,96,x,y,orange)}{P(63,96)}{P(x,y)}{T(92,18,'A')}{T(26,185,'B')}{T(277,185,'C₁')}{T(46,94,'D')}{T(x+16,y-6,'E')}{T(158,195,'BC₁',blue)}</>)}
 {range('AE 占 AC₁ 的 '+(30+k)+'%',40)}<button onClick={()=>set(20)}>把 E 放到中点</button></>,k===20?'两边都取一半，DE 与 BC₁ 平行。':'D 在一半处。E '+(k<20?'还没到':'已经越过')+'一半，橙线仍斜着。')
 }
 if(id==='hinge')return box('画出高度，找出两个直角三角形',<>
 {plot(<>{L(54,168,204,168)}{L(54,168,154,26,blue)}{L(154,26,204,168)}{T(40,182,'B')}{T(218,182,'A')}{T(154,18,'C')}{T(70,87,'2√3')}{T(133,198,'AB = 3')}{k>0&&<>{L(154,26,154,168,orange,true)}{T(154,183,'H')}{T(97,157,'2')}{T(180,157,'1')}{L(143,168,143,157,orange)}{L(143,157,154,157,orange)}</>}{k===2&&<>{L(154,26,204,168,orange)}{T(222,95,'AC = 3',orange)}</>}</>)}
 {pick(['看已知','作垂线','求 AC'])}</>,['两条已知边交在 B。','左侧 BH 由余弦求出。右侧还剩 AH＝1。','右侧用 AH²＋CH²，得到 1＋8＝9。'][k])
 const u=33,arc=Math.PI*Math.sqrt(3)*u,gap=Math.PI*(1-Math.sqrt(3)/2),dx=u*Math.sin(gap),dy=u*Math.cos(gap)
 if(id==='cone')return box('沿中心切开，哪条线才是高？',<>
 {plot(<>{k===0?<><ellipse cx={78} cy={88} rx={62} ry={16} fill="#dbece7" stroke={green}/><ellipse cx={78} cy={124} rx={62} ry={16} fill="none" stroke={green}/>{L(16,88,16,124)}{L(140,88,140,124)}<ellipse cx={235} cy={124} rx={62} ry={16} fill="none" stroke={green}/>{L(173,124,235,88)}{L(235,88,297,124,orange)}{L(235,88,235,124,blue,true)}{T(78,170,'圆柱')}{T(235,170,'圆锥')}{T(160,42,'底面相同，高也相等')}</>:k===1?<><rect x={9} y={90} width={arc} height={u/2} fill="#d8eee7" stroke={green}/>{T(99,77,'长 2πr')}{T(99,132,'宽 h')}
 <path d={'M237 104 L'+(237-dx)+' '+(104+dy)+' A'+u+' '+u+' 0 1 1 '+(237+dx)+' '+(104+dy)+' Z'} fill="#ffead4" stroke={orange} strokeWidth={2}/>{T(236,55,'弧长 2πr')}{T(234,94,'扇形')}{T(239,159,'母线 l')}{T(160,193,'同一比例 · 扇形接近一整圆')}</>:<>{L(160,71,36,143)}{L(160,71,284,143,orange)}{L(36,143,284,143)}{L(160,71,160,143,blue,true)}{T(145,115,'h',blue)}{T(224,164,'r')}{T(239,98,'l',orange)}{T(155,39,'沿轴切开，看右半边')}</>}</>)}
 {pick(['立体外形','展开侧面','取轴截面'])}</>,['两者的底面半径与高相同。','侧面积相等时 l＝2h。扇形的弧与长方形的长相等，扇形约为 312°。','蓝色高在内部。橙色母线为斜边，l²＝h²＋r²。'][k])
 if(id==='hyper'||id==='standard'){
 const r=[1,Math.sqrt(7),Math.sqrt(5/6)][k],a=39,b=a*r,c=Math.hypot(a,b)
 return box('换一个轴长比，焦点 F 会落在顶点里面吗？',<>
 {plot(<>{L(9,105,311,105,'#b7cbd2')}{L(160,3,160,207,'#b7cbd2')}
 {[-1,1].map(s=><g key={s}><polyline points={Array.from({length:193},(_,i)=>[160+s*a*Math.sqrt(1+((i-96)/b)**2),i+9].join(',')).join(' ')} fill="none" stroke={green} strokeWidth="2.5"/>{P(160+s*c,105)}{T(160+s*c,89,'F',orange)}{P(160+s*a,105,blue)}</g>)}
 {L(160,105,199,105,blue)}{L(199,105,199,105+b,blue,true)}{L(160,105,199,105+b,orange,true)}{T(179,98,'a')}{T(210,111+b/2,'b')}</>)}
 {pick(['比值 1','√7','√(5/6)'])}</>,'橙点比蓝点更靠外。e² ＝ 1 ＋ '+['1','7','5/6'][k]+' ＝ '+['2','8','11/6'][k]+'。')
 }
 if(!['axes','focus26','point24','corner25'].includes(id))return null
 const corner=id==='corner25',pt=id==='point24'
 const a=92,c=a*(corner?Math.sqrt(8)/3:pt ? .5 : (k+2)/10),b=Math.sqrt(a*a-c*c)
 return box(corner?'连接下顶点和右顶点':pt?'最高点降到一半时，横坐标是多少？':'向两侧拉开焦点，观察高度',<>
 {plot(<g transform="translate(0 0)"><ellipse cx={160} cy={105} rx={a} ry={b} fill="#e3f0ec" stroke={green} strokeWidth={2.3}/>{L(12,105,307,105,'#afc3c4')}{L(160,-20,160,231,'#afc3c4')}{P(160-c,105)}{P(160+c,105)}
 {corner?<>{L(160,105,160,105+b,blue)}{L(160,105,252,105,blue)}{k>0&&L(160,105+b,252,105,orange)}{T(148,132,'b')}{T(218,93,'a')}{T(252,130,'B')}{T(160,164,'A')}</>:pt?<>{P(160,105-b,blue)}{T(111,21,'A(0,3)')}{k>0&&<>{P(160+a*Math.sqrt(.75),105-b/2,blue)}{L(160,105-b/2,160+a*Math.sqrt(.75),105-b/2,blue,true)}{T(261,46,'P(3,1.5)')}</>}</>:<>{L(160,105,160,105-b,blue)}{L(160,105-b,160+c,105,green)}{L(160,105,160+c,105,orange)}{T(148,105-b/2,'b')}{T(160+c/2,127,'c')}{T(176+c/2,100-b/2,'a')}</>}</g>)}
 {corner?pick(['找两个顶点','连线']):pt?pick(['只看 A','代入 P']):range('离心率 e＝'+fmt(c/a),7)}</>,corner?k?'AB 是斜边，所以 AB²＝a²＋b²。':'两段蓝线沿坐标轴，夹角是直角。':pt?k?'纵坐标为 1.5，占半短轴的一半。':'横坐标是 0，直接读出 b＝3。':'把 a 看成 1，c＝'+fmt(c/a)+'，b ≈ '+fmt(b/a)+'。')
}

