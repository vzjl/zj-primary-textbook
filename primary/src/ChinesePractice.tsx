import { useEffect, useRef, useState } from 'react'
import { addPractice, getV1 } from './v1Diag'

/**
 * 语文练习角：朗读（录音/回放）、背诵检查、田字格写字、扩句。
 * 形式参考 shiyi 的 recite-check / read-aloud / writing-grid / sentence-expand，
 * 文本与界面为本教材自编；练习记录写入诊断层 v1.practice，随备份导出导入。
 */

type Tab = 'read-aloud' | 'recite' | 'writing' | 'expand'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'read-aloud', label: '朗读', icon: '🎙' },
  { id: 'recite', label: '背诵', icon: '🧠' },
  { id: 'writing', label: '写字', icon: '✍️' },
  { id: 'expand', label: '扩句', icon: '🧩' },
]

const READ_TEXT = '小蝌蚪游哇游，过了几天，长出了两条后腿。他们看见鲤鱼妈妈在教小鲤鱼捕食，就迎上去，问：“鲤鱼阿姨，我们的妈妈在哪里？”鲤鱼妈妈说：“你们的妈妈四条腿，宽嘴巴。你们到那边去找吧！”'
const RECITE_TEXT = '秋天来了，天气凉了。一片片黄叶从树上落下来。一群大雁往南飞，一会儿排成个“人”字，一会儿排成个“一”字。啊！秋天来了！'

const PLACES = ['在书桌前', '在教室里', '在家里']
const MANNERS = ['认真地', '专心地', '仔细地']
/** 写字练习常用字快选（二上写字表高频字），孩子点字即可，不用打字。 */
const WRITE_PRESETS = ['秋', '天', '叶', '树', '飞', '雨', '花', '草', '春', '风', '山', '水', '田', '火', '小', '大', '人', '口']

function ReadAloud({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState(READ_TEXT)
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const [msg, setMsg] = useState('')
  const [saved, setSaved] = useState(false)
  const recRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
  }, [audioUrl])

  const start = async () => {
    setMsg('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMsg('这台设备不支持网页录音。可以请家长直接听孩子朗读，再点下面的评价。')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        if (audioUrl) URL.revokeObjectURL(audioUrl)
        setAudioUrl(URL.createObjectURL(blob))
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
      }
      recRef.current = rec
      rec.start()
      setRecording(true)
    } catch {
      setMsg('没有拿到麦克风权限。可以在系统设置里允许，或请家长直接听孩子朗读。')
    }
  }
  const stop = () => { recRef.current?.stop() }
  const save = (result: 'good' | 'again') => {
    if (!text.trim()) { setMsg('先放一段要读的文字。'); return }
    addPractice({ type: 'read-aloud', text: text.trim().slice(0, 300), result, note: audioUrl ? '已录音回放' : '家长旁听' })
    setSaved(true)
    setMsg(result === 'good' ? '已记录：读得准确，继续加油！' : '已记录：再练一次，明天再读给家长听。')
    onSaved()
  }
  return (
    <div className="ml-demo">
      <div className="ml-head"><div><div className="ml-title">🎙 朗读一段</div><div className="ml-prompt">先听孩子读一遍，注意有没有漏字、添字、读错字。录音只保存在本机，不上传。</div></div></div>
      <textarea className="cn-text" value={text} onChange={(e) => setText(e.target.value)} rows={5} aria-label="朗读文本" />
      <div className="ml-actions">
        {!recording ? <button className="btn primary" onClick={start}>开始录音</button> : <button className="btn danger" onClick={stop}>停止录音</button>}
        {audioUrl ? <audio controls src={audioUrl} className="cn-audio" /> : null}
        <button className="btn ghost" onClick={() => save('good')} disabled={saved}>读得准确</button>
        <button className="btn ghost" onClick={() => save('again')} disabled={saved}>再练一次</button>
      </div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
      {saved ? <p className="muted">本次已记录。换一段文字可以继续练。</p> : null}
    </div>
  )
}

function Recite({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState(RECITE_TEXT)
  const [hidden, setHidden] = useState(false)
  const [msg, setMsg] = useState('')
  const save = (result: 'good' | 'again') => {
    addPractice({ type: 'recite', text: text.trim().slice(0, 300), result })
    setMsg(result === 'good' ? '已记录：能独立背诵。' : '已记录：还要再读读，明天再背一次。')
    onSaved()
  }
  return (
    <div className="ml-demo">
      <div className="ml-head"><div><div className="ml-title">🧠 背诵检查</div><div className="ml-prompt">先读两遍，再点「遮住」尝试独立背诵。背不下来可以点「看提示」。</div></div></div>
      <textarea className="cn-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="背诵文本" />
      <div className={`cn-recite ${hidden ? 'hidden' : ''}`} aria-hidden={hidden}>{text}</div>
      <div className="ml-actions">
        <button className="btn ghost" onClick={() => setHidden(!hidden)}>{hidden ? '看提示' : '遮住'}</button>
        <button className="btn primary" onClick={() => save('good')}>能独立背诵</button>
        <button className="btn ghost" onClick={() => save('again')}>还要再读读</button>
      </div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </div>
  )
}

function WritingGrid({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState('秋')
  const [msg, setMsg] = useState('')
  const chars = [...text.replace(/\s+/g, '')].slice(0, 6)
  const toggle = (c: string) => {
    const cur = [...text.replace(/\s+/g, '')]
    if (cur.includes(c)) setText(cur.filter((x) => x !== c).slice(0, 6).join(''))
    else if (cur.length < 6) setText((cur.join('') + c).slice(0, 6))
  }
  const save = (result: 'good' | 'again') => {
    if (!chars.length) { setMsg('先输入要练的字。'); return }
    addPractice({ type: 'writing', text: chars.join(''), result })
    setMsg(result === 'good' ? '已记录：写得不错。' : '已记录：还要再练，注意每一笔在田字格里的位置。')
    onSaved()
  }
  return (
    <div className="ml-demo">
      <div className="ml-head"><div><div className="ml-title">✍️ 田字格练字</div><div className="ml-prompt">点下面的字选进田字格（最多 6 个），再在纸上写一写，请家长看结构、笔画和位置。</div></div></div>
      <div className="tap-tiles" role="group" aria-label="选要练的字">
        {WRITE_PRESETS.map((c) => (
          <button key={c} type="button" className={`tap-tile ${chars.includes(c) ? 'on' : ''}`} aria-pressed={chars.includes(c)} onClick={() => toggle(c)}>
            {c}
          </button>
        ))}
      </div>
      {chars.length > 0 ? (
        <div className="tap-tile-ctrl">
          <button className="btn ghost" onClick={() => setText('')}>清空</button>
        </div>
      ) : null}
      <div className="cn-grid">
        {chars.map((c, i) => (
          <div key={i} className="cn-tzg" aria-label={`田字格 ${c}`}>
            <span className="cn-tzg-char">{c}</span>
          </div>
        ))}
      </div>
      <div className="ml-actions">
        <button className="btn primary" onClick={() => save('good')}>写得不错</button>
        <button className="btn ghost" onClick={() => save('again')}>还要再练</button>
      </div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </div>
  )
}

function Expand({ onSaved }: { onSaved: () => void }) {
  const [place, setPlace] = useState(PLACES[0])
  const [manner, setManner] = useState(MANNERS[0])
  const [msg, setMsg] = useState('')
  const sentence = `小明${place}${manner}写作业。`
  const save = () => {
    addPractice({ type: 'expand', text: sentence, result: 'good' })
    setMsg('已记录这句扩好的句子。让孩子再说一句自己的。')
    onSaved()
  }
  return (
    <div className="ml-demo">
      <div className="ml-head"><div><div className="ml-title">🧩 扩句：谁 + 在哪里 + 怎样 + 做什么</div><div className="ml-prompt">给句子加上「在哪里」和「怎样」，句子就更具体了。</div></div></div>
      <div className="cn-base">小明写作业。</div>
      <div className="ml-actions">
        <span>在哪里：</span>
        {PLACES.map((p) => <button key={p} className={`btn ${place === p ? 'primary' : 'ghost'}`} onClick={() => setPlace(p)}>{p}</button>)}
      </div>
      <div className="ml-actions">
        <span>怎样地：</span>
        {MANNERS.map((m) => <button key={m} className={`btn ${manner === m ? 'primary' : 'ghost'}`} onClick={() => setManner(m)}>{m}</button>)}
      </div>
      <div className="cn-expanded">→ {sentence}</div>
      <div className="ml-actions"><button className="btn primary" onClick={save}>记录下来</button></div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </div>
  )
}

export function CnPracticeView({ onBack, onChange }: { onBack: () => void; onChange?: () => void }) {
  const [tab, setTab] = useState<Tab>('read-aloud')
  const [, setTick] = useState(0)
  const bump = () => { setTick((t) => t + 1); onChange?.() }
  const v1 = getV1()
  const history = (v1.practice ?? []).slice(-5).reverse()
  return (
    <div className="page mathlab-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">✍️ 语文练习角</span>
      </div>
      <div className="subject-head chinese">
        <div>
          <h2>✍️ 语文练习角 · 朗读 · 背诵 · 写字 · 扩句</h2>
          <p>每天 10 分钟口头与书面练习。家长听、家长评，记录只保存在本机。</p>
        </div>
      </div>
      <div className="ml-tabs" role="tablist" aria-label="练习类型">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`ml-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            <span className="ml-tab-title">{t.icon} {t.label}</span>
          </button>
        ))}
      </div>
      {tab === 'read-aloud' && <ReadAloud onSaved={bump} />}
      {tab === 'recite' && <Recite onSaved={bump} />}
      {tab === 'writing' && <WritingGrid onSaved={bump} />}
      {tab === 'expand' && <Expand onSaved={bump} />}
      {history.length > 0 ? (
        <section className="diag-card">
          <h3>最近练习</h3>
          <ul className="cn-history">
            {history.map((r) => (
              <li key={r.id}>
                <span className="v1-badge soft">{TABS.find((t) => t.id === r.type)?.label}</span>
                <span>{r.text.slice(0, 40)}{r.text.length > 40 ? '…' : ''}</span>
                <span className={`v1-badge ${r.result === 'good' ? 'ok' : 'wc-review'}`}>{r.result === 'good' ? '完成' : '再练'}</span>
                <small>{r.at.slice(0, 10)}</small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
