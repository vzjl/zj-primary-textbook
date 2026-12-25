import { useEffect, useRef, useState } from 'react'
import { addPractice, getV1 } from './v1Diag'
import type {
  PracticeDetailedResult,
  PracticeExpandLevel,
  V1PracticeRecord,
  V1WritingReview,
} from './v1Model'

/**
 * 语文练习角：朗读、背诵、写字、扩句。
 * 每种活动都按「孩子先做 → 家长检查 → 系统如实记录」设计：
 * - 朗读：录音只用于本次即时回放，不上传、不长期保存；
 * - 背诵：遮住后原文与编辑框都不再渲染，提示分级并如实记录；
 * - 写字：观察范字 → 描红 → 独立写 → 家长按结构/笔画/位置分项评价，可打印练习纸；
 * - 扩句：模仿扩句（有支架）→ 给基础句自己扩 → 自己造句，均记录孩子真正说出的句子。
 * 练习记录写入诊断层 v1.practice，随备份导出导入；不直接并入知识点掌握度。
 */

type Tab = 'read-aloud' | 'recite' | 'writing' | 'expand'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'read-aloud', label: '朗读', icon: '🎙' },
  { id: 'recite', label: '背诵', icon: '🧠' },
  { id: 'writing', label: '写字', icon: '✍️' },
  { id: 'expand', label: '扩句', icon: '🧩' },
]

export const READ_TEXT = '小蝌蚪游哇游，过了几天，长出了两条后腿。他们看见鲤鱼妈妈在教小鲤鱼捕食，就迎上去，问：“鲤鱼阿姨，我们的妈妈在哪里？”鲤鱼妈妈说：“你们的妈妈四条腿，宽嘴巴。你们到那边去找吧！”'
export const RECITE_TEXT = '秋天来了，天气凉了。一片片黄叶从树上落下来。一群大雁往南飞，一会儿排成个“人”字，一会儿排成个“一”字。啊！秋天来了！'

const PLACES = ['在书桌前', '在教室里', '在家里']
const MANNERS = ['认真地', '专心地', '仔细地']
const EXPAND_BASE_IMITATE = '小明写作业。'
const EXPAND_BASE_OWN = '小鸟唱歌。'

/** 写字练习常用字快选（二上写字表高频字），孩子点字即可，不用打字。 */
const WRITE_PRESETS = ['秋', '天', '叶', '树', '飞', '雨', '花', '草', '春', '风', '山', '水', '田', '火', '小', '大', '人', '口']

export interface WritingCharInfo {
  structure: string
  radical: string
  strokes: number
  tip: string
}

/** 范字的结构、部首、笔画与书写提示（与二上写字表常用字对应）。 */
export const WRITE_INFO: Record<string, WritingCharInfo> = {
  秋: { structure: '左右结构', radical: '禾', strokes: 9, tip: '左边“禾”写得窄一些，右边“火”的撇捺要舒展。' },
  天: { structure: '独体字', radical: '大', strokes: 4, tip: '两横上短下长，撇捺舒展，重心落在竖中线上。' },
  叶: { structure: '左右结构', radical: '口', strokes: 5, tip: '左窄右宽，“口”写得小而偏上，“十”的竖要直。' },
  树: { structure: '左中右结构', radical: '木', strokes: 9, tip: '三部分都要写窄，中间“又”的捺改成点，避让右边。' },
  飞: { structure: '独体字', radical: '飞', strokes: 3, tip: '横斜钩要稳，撇和点落在横斜钩里面。' },
  雨: { structure: '独体字', radical: '雨', strokes: 8, tip: '上面一横短，外框写正，里面四点分布均匀。' },
  花: { structure: '上下结构', radical: '艹', strokes: 7, tip: '草字头写得扁而宽，下面“化”的竖弯钩向右舒展。' },
  草: { structure: '上下结构', radical: '艹', strokes: 9, tip: '草字头盖住下面，“日”写扁，最后一竖落在竖中线上。' },
  春: { structure: '上下结构', radical: '日', strokes: 9, tip: '三横间距均匀，撇捺向两边张开，“日”写在中间。' },
  风: { structure: '半包围结构', radical: '风', strokes: 4, tip: '外框要稳，里面是撇和点，横斜钩向外舒展。' },
  山: { structure: '独体字', radical: '山', strokes: 3, tip: '中间一竖最高，两边竖稍短，底部横写平。' },
  水: { structure: '独体字', radical: '水', strokes: 4, tip: '竖钩在竖中线上，横撇和撇捺左右舒展。' },
  田: { structure: '全包围结构', radical: '田', strokes: 5, tip: '外框方正，竖中线与中间的竖对齐，封口横写平。' },
  火: { structure: '独体字', radical: '火', strokes: 4, tip: '点、撇相向，撇和捺舒展，捺要写出脚。' },
  小: { structure: '独体字', radical: '小', strokes: 3, tip: '竖钩居中，左右两点对称，左点低右点高。' },
  大: { structure: '独体字', radical: '大', strokes: 3, tip: '横在上，撇捺舒展，撇短捺长，重心要稳。' },
  人: { structure: '独体字', radical: '人', strokes: 2, tip: '撇和捺在竖中线上相接，撇短捺长，向两边张开。' },
  口: { structure: '独体字', radical: '口', strokes: 3, tip: '上宽下窄，横折要方，封口横写平。' },
}

export function writingInfo(c: string): WritingCharInfo {
  return WRITE_INFO[c] ?? { structure: '先看清字形', radical: '—', strokes: 0, tip: '先看清每一笔的位置，再按笔顺一笔一笔写。' }
}

export const PRACTICE_TYPE_LABEL: Record<V1PracticeRecord['type'], string> = {
  'read-aloud': '朗读',
  recite: '背诵',
  writing: '写字',
  expand: '扩句',
}

export const READ_RESULT_LABEL: Record<PracticeDetailedResult, string> = {
  good: '读得准确',
  partial: '基本准确，有少量错漏',
  again: '再练一次',
}

export type ReciteVerdict = 'independent' | 'partial' | 'need-hint'
export const RECITE_RESULT_LABEL: Record<ReciteVerdict, string> = {
  independent: '能独立背下来',
  partial: '基本能背，有遗漏',
  'need-hint': '需要提示再背',
}

export const HINT_LABEL: Record<NonNullable<V1PracticeRecord['hintLevel']>, string> = {
  none: '未用提示',
  keyword: '关键词提示',
  'first-line': '首句提示',
  full: '完整原文',
}

export type ReciteHint = 'none' | 'keyword' | 'first-line'

export const EXPAND_LEVEL_LABEL: Record<PracticeExpandLevel, string> = {
  imitate: '模仿扩句（有支架）',
  expand: '给基础句自己扩',
  sentence: '自己造句',
}

export const EXPAND_RESULT_LABEL: Record<PracticeDetailedResult, string> = {
  good: '说清楚了',
  partial: '基本清楚，还能更具体',
  again: '还需要练习',
}

export const ENTRY_MODE_LABEL: Record<'child-typed' | 'parent-dictated', string> = {
  'child-typed': '孩子自己写',
  'parent-dictated': '家长代录（孩子口头说）',
}

export const WRITING_DIM_LABEL: Record<'structure' | 'strokes' | 'position', string> = {
  structure: '结构',
  strokes: '笔画',
  position: '位置',
}

// ---------- 纯逻辑：提示、摘要（便于独立测试） ----------

function splitSentences(text: string): string[] {
  return text.trim().match(/[^。！？!?…]+[。！？!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? []
}

/** 首句提示：只有确实比全文短时才给首句，否则只给开头几个字，避免变相泄露全文。 */
export function firstLineHint(text: string): string {
  const t = text.trim()
  if (!t) return ''
  const sentences = splitSentences(t)
  if (sentences.length > 1 && sentences[0].length < t.length) return sentences[0]
  if (t.length <= 6) return t.slice(0, 2) + '…'
  return t.slice(0, 6) + '…'
}

/** 关键词提纲：每句只露出开头几个字，不显示完整句子。 */
export function keywordHint(text: string): string {
  const sentences = splitSentences(text)
  if (!sentences.length) return ''
  return sentences
    .map((s) => {
      const core = s.replace(/[。！？!?…]+$/g, '')
      return core.length <= 4 ? core : core.slice(0, 4) + '…'
    })
    .join(' / ')
}

export function reciteHint(text: string, hint: ReciteHint): string {
  if (hint === 'keyword') return keywordHint(text)
  if (hint === 'first-line') return firstLineHint(text)
  return ''
}

export function detailedResultLabel(rec: V1PracticeRecord): string {
  const d = rec.detailedResult
  if (rec.type === 'read-aloud') return d ? READ_RESULT_LABEL[d] : rec.result === 'good' ? '完成' : '再练'
  if (rec.type === 'recite') {
    if (d === 'good') return RECITE_RESULT_LABEL.independent
    if (d === 'partial') return RECITE_RESULT_LABEL.partial
    if (d === 'again') return RECITE_RESULT_LABEL['need-hint']
    return rec.result === 'good' ? '完成' : '再练'
  }
  if (rec.type === 'writing') {
    if (d === 'good') return '写得不错'
    if (d === 'partial') return '部分做到'
    if (d === 'again') return '还要再练'
    return rec.result === 'good' ? '完成' : '再练'
  }
  if (d) return EXPAND_RESULT_LABEL[d]
  return rec.result === 'good' ? '完成' : '再练'
}

export interface PracticeView {
  typeLabel: string
  main: string
  badges: string[]
  details: string[]
}

/** 把练习记录转成历史列表展示所需的文字（旧记录同样兼容）。 */
export function practiceView(rec: V1PracticeRecord): PracticeView {
  const badges: string[] = []
  const details: string[] = []
  if (rec.type === 'expand') {
    const level = rec.expandLevel ?? (rec.mode === 'guided' ? 'imitate' : 'expand')
    badges.push(EXPAND_LEVEL_LABEL[level])
    badges.push(detailedResultLabel(rec))
    if (rec.entryMode) badges.push(ENTRY_MODE_LABEL[rec.entryMode])
    if (rec.baseSentence) details.push('原句：' + rec.baseSentence)
    if (rec.parentReviewed) details.push('家长已听/已检查')
    if (rec.parentNote) details.push('家长备注：' + rec.parentNote)
    return { typeLabel: PRACTICE_TYPE_LABEL[rec.type], main: rec.childSentence || rec.text, badges, details }
  }
  if (rec.type === 'writing') {
    badges.push(detailedResultLabel(rec))
    if (rec.writingReview) {
      for (const key of ['structure', 'strokes', 'position'] as const) {
        const v = rec.writingReview[key]
        if (typeof v === 'boolean') badges.push(`${WRITING_DIM_LABEL[key]}${v ? ' ✓' : ' ✗'}`)
      }
    }
    if (rec.parentReviewed) details.push('家长已检查')
    if (rec.parentNote) details.push('家长备注：' + rec.parentNote)
    return { typeLabel: PRACTICE_TYPE_LABEL[rec.type], main: '汉字：' + [...rec.text].join(' '), badges, details }
  }
  if (rec.type === 'recite') {
    badges.push(detailedResultLabel(rec))
    if (rec.hintLevel && rec.hintLevel !== 'none') badges.push('用了' + HINT_LABEL[rec.hintLevel])
    if (rec.parentNote) details.push('家长备注：' + rec.parentNote)
    return { typeLabel: PRACTICE_TYPE_LABEL[rec.type], main: rec.text, badges, details }
  }
  badges.push(detailedResultLabel(rec))
  if (rec.parentNote) details.push('家长备注：' + rec.parentNote)
  else if (rec.note) details.push(rec.note)
  return { typeLabel: PRACTICE_TYPE_LABEL[rec.type], main: rec.text, badges, details }
}

function truncateMain(s: string, n = 40): string {
  return s.length > n ? s.slice(0, n) + '…' : s
}

/** 朗读评价只对“当时那段文字”有效；换文本后自动失效，需要重新检查。 */
export function readSavedFor(savedText: string | null, text: string): boolean {
  return savedText !== null && savedText === text
}

// ---------- 朗读 ----------

export function ReadAloud({ onSaved, initialText }: { onSaved: () => void; initialText?: string }) {
  const [text, setText] = useState(initialText ?? READ_TEXT)
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const [msg, setMsg] = useState('')
  const [parentNote, setParentNote] = useState('')
  /** 记录“哪段文字已经评价过”；文字一改，saved 自动变回 false。 */
  const [savedText, setSavedText] = useState<string | null>(null)
  const saved = readSavedFor(savedText, text)
  const recRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const audioUrlRef = useRef('')
  const discardRef = useRef(false)
  const mountedRef = useRef(true)

  const revokeAudio = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = ''
    }
    setAudioUrl('')
  }
  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      discardRef.current = true
      try {
        if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop()
      } catch {
        /* 停止失败时仍释放麦克风 */
      }
      releaseStream()
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current)
        audioUrlRef.current = ''
      }
    }
  }, [])

  const stopRecording = () => {
    setMsg('')
    const rec = recRef.current
    if (rec && rec.state !== 'inactive') rec.stop()
    else releaseStream()
  }

  const changeText = (next: string) => {
    setText(next)
    setMsg('')
    setParentNote('')
    if (recRef.current && recRef.current.state !== 'inactive') {
      discardRef.current = true
      stopRecording()
    }
    revokeAudio()
  }

  const start = async () => {
    setMsg('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMsg('这台设备不支持网页录音。可以请家长直接听孩子朗读，再点下面的评价。')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      releaseStream()
      streamRef.current = stream
      revokeAudio()
      const rec = new MediaRecorder(stream)
      const chunks: Blob[] = []
      chunksRef.current = chunks
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }
      rec.onstop = () => {
        releaseStream()
        recRef.current = null
        const discard = discardRef.current
        discardRef.current = false
        if (!discard && mountedRef.current) {
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob)
            audioUrlRef.current = url
            setAudioUrl(url)
          }
        }
        if (mountedRef.current) setRecording(false)
      }
      rec.onerror = () => {
        releaseStream()
        recRef.current = null
        if (mountedRef.current) {
          setRecording(false)
          setMsg('录音出错了。可以让家长直接听孩子朗读，再点下面的评价。')
        }
      }
      recRef.current = rec
      discardRef.current = false
      rec.start()
      setRecording(true)
    } catch {
      releaseStream()
      setMsg('没有拿到麦克风权限。可以在系统设置里允许，或请家长直接听孩子朗读。')
    }
  }

  const save = (result: PracticeDetailedResult) => {
    if (recording) {
      setMsg('先点「停止录音」，再记录家长评价。')
      return
    }
    if (!text.trim()) {
      setMsg('先放一段要读的文字。')
      return
    }
    addPractice({
      type: 'read-aloud',
      text: text.trim().slice(0, 300),
      result: result === 'good' ? 'good' : 'again',
      detailedResult: result,
      parentReviewed: true,
      parentNote: parentNote.trim().slice(0, 200) || undefined,
      note: audioUrl ? '当场录音回放（音频不长期保存）' : '家长旁听',
    })
    setSavedText(text)
    setMsg(
      result === 'good'
        ? '已记录：读得准确。'
        : result === 'partial'
          ? '已记录：基本准确，下次留意漏字、添字和错读。'
          : '已记录：再练一次，明天再读给家长听。',
    )
    onSaved()
  }

  const practiceAgain = () => {
    setSavedText(null)
    setMsg('')
    setParentNote('')
    revokeAudio()
  }

  return (
    <div className="ml-demo">
      <div className="ml-head">
        <div>
          <div className="ml-title">🎙 朗读一段</div>
          <div className="ml-prompt">
            请孩子读一遍，家长听有没有漏字、添字、读错字、停顿。录音只用于本次即时回放，不会长期保存，也不会上传。
          </div>
        </div>
      </div>
      <textarea className="cn-text" value={text} onChange={(e) => changeText(e.target.value)} rows={5} aria-label="朗读文本" />
      <p className="muted">可以直接改成其他课文或短文，换一段文字可以继续练；改了文字，下面的家长评价会自动重新开始。</p>
      <div className="ml-actions">
        {!recording ? (
          <button type="button" className="btn primary" onClick={start}>开始录音</button>
        ) : (
          <button type="button" className="btn danger" onClick={stopRecording}>停止录音</button>
        )}
        {audioUrl ? <audio controls src={audioUrl} className="cn-audio" aria-label="本次朗读回放" /> : null}
      </div>
      {audioUrl ? <p className="ml-prompt">这段录音只在当前页面回放，刷新或换文字后就没有了，不会保存进学习记录。</p> : null}
      <label className="cn-note-label" htmlFor="cn-read-note">家长备注（可选，记下漏了哪个字、哪里停顿）</label>
      <input
        id="cn-read-note"
        className="cn-note"
        value={parentNote}
        disabled={saved}
        onChange={(e) => setParentNote(e.target.value)}
        placeholder="例如：第三句漏了「轻轻地」"
      />
      <div className="ml-actions" role="group" aria-label="家长朗读评价">
        <span>家长评价：</span>
        <button type="button" className="btn ghost" onClick={() => save('good')} disabled={saved}>读得准确</button>
        <button type="button" className="btn ghost" onClick={() => save('partial')} disabled={saved}>基本准确，有少量错漏</button>
        <button type="button" className="btn ghost" onClick={() => save('again')} disabled={saved}>再练一次</button>
      </div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
      {saved ? (
        <p className="muted">
          本次已记录。换一段文字可以继续练，也可以
          <button type="button" className="linklike" onClick={practiceAgain}>再练一遍</button>
          这段。
        </p>
      ) : null}
    </div>
  )
}

// ---------- 背诵 ----------

export type ReciteStage = 'learn' | 'recall' | 'check'

export function Recite({
  onSaved,
  initialText,
  initialStage,
  initialHint,
}: {
  onSaved: () => void
  initialText?: string
  initialStage?: ReciteStage
  initialHint?: ReciteHint
}) {
  const [text, setText] = useState(initialText ?? RECITE_TEXT)
  const [stage, setStage] = useState<ReciteStage>(initialStage ?? 'learn')
  const [hint, setHint] = useState<ReciteHint>(initialHint ?? 'none')
  const [usedHint, setUsedHint] = useState<ReciteHint>(initialHint ?? 'none')
  const [parentNote, setParentNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [msg, setMsg] = useState('')

  const rank: Record<ReciteHint, number> = { none: 0, keyword: 1, 'first-line': 2 }

  const changeText = (next: string) => {
    setText(next)
    setSaved(false)
    setMsg('')
  }
  const startRecall = () => {
    if (!text.trim()) {
      setMsg('先放一段要背的文字。')
      return
    }
    setStage('recall')
    setHint('none')
    setUsedHint('none')
    setSaved(false)
    setMsg('')
  }
  const showHint = (level: Exclude<ReciteHint, 'none'>) => {
    setHint(level)
    if (rank[level] > rank[usedHint]) setUsedHint(level)
  }
  const backToLearn = () => {
    setStage('learn')
    setHint('none')
    setUsedHint('none')
    setMsg('')
  }
  const retryRecall = () => {
    setStage('recall')
    setHint('none')
    setUsedHint('none')
    setSaved(false)
    setMsg('')
  }
  const restart = () => {
    setStage('learn')
    setHint('none')
    setUsedHint('none')
    setSaved(false)
    setParentNote('')
    setMsg('')
  }
  const save = (verdict: ReciteVerdict) => {
    if (!text.trim()) {
      setMsg('先放一段要背的文字。')
      return
    }
    if (verdict === 'independent' && usedHint !== 'none') {
      setMsg('刚才看过提示，不能记为独立背诵。可以选「基本能背，有遗漏」或「需要提示再背」，也可以点「再背一次」重新背。')
      return
    }
    const detailedResult: PracticeDetailedResult = verdict === 'independent' ? 'good' : verdict === 'partial' ? 'partial' : 'again'
    const hintLevel: V1PracticeRecord['hintLevel'] = verdict === 'independent' ? 'none' : usedHint
    addPractice({
      type: 'recite',
      text: text.trim().slice(0, 300),
      result: detailedResult === 'good' ? 'good' : 'again',
      detailedResult,
      hintLevel,
      parentReviewed: true,
      parentNote: parentNote.trim() || undefined,
    })
    setSaved(true)
    setMsg(
      verdict === 'independent'
        ? '已记录：能独立背下来。'
        : verdict === 'partial'
          ? '已记录：基本能背，有遗漏。'
          : '已记录：需要提示再背，明天再背一次。',
    )
    onSaved()
  }

  const hintText = reciteHint(text, hint)

  return (
    <div className="ml-demo">
      <div className="ml-head">
        <div>
          <div className="ml-title">🧠 背诵检查</div>
          <div className="ml-prompt">
            {stage === 'learn'
              ? '先读两遍，再点「遮住原文开始背」。家长也可以在这里改字或换成课文段落。'
              : stage === 'recall'
                ? '原文已经收起来了，请试着从头背一遍。背不下来可以看提示。'
                : '请家长对照原文核对：有没有漏字、添字、顺序错误。检查后选一个结果记录。'}
          </div>
        </div>
      </div>

      {stage === 'learn' ? (
        <>
          <textarea
            className="cn-text"
            value={text}
            onChange={(e) => changeText(e.target.value)}
            rows={4}
            aria-label="背诵原文"
          />
          <div className="ml-actions">
            <button type="button" className="btn primary" onClick={startRecall}>我读好了，遮住原文开始背</button>
          </div>
        </>
      ) : null}

      {stage === 'recall' ? (
        <>
          <div className="cn-recite-cover" role="note">原文已经收起来了，请试着从头背一遍。</div>
          {hint !== 'none' ? (
            <div className="cn-recite-hint" role="note">
              <strong>{hint === 'keyword' ? '关键词提示' : '首句提示'}：</strong>
              {hintText}
            </div>
          ) : null}
          <div className="ml-actions" role="group" aria-label="背诵提示">
            <button type="button" className="btn ghost" onClick={() => showHint('keyword')} aria-pressed={hint === 'keyword'}>看关键词提示</button>
            <button type="button" className="btn ghost" onClick={() => showHint('first-line')} aria-pressed={hint === 'first-line'}>看首句提示</button>
            {hint !== 'none' ? (
              <button type="button" className="btn ghost" onClick={() => setHint('none')}>收起提示</button>
            ) : null}
          </div>
          {usedHint !== 'none' ? (
            <p className="cn-recite-used">已经用过{HINT_LABEL[usedHint]}。记录时会如实写明，不能算独立背诵。</p>
          ) : null}
          <div className="ml-actions">
            <button type="button" className="btn primary" onClick={() => { setStage('check'); setMsg('') }}>背完了，请家长检查</button>
            <button type="button" className="btn ghost" onClick={backToLearn}>重新看原文</button>
          </div>
        </>
      ) : null}

      {stage === 'check' ? (
        <>
          <div className="cn-recite" aria-label="背诵原文">{text}</div>
          <div className="cn-parent-box">
            <label className="cn-note-label" htmlFor="cn-recite-note">家长备注（可选，记下漏了哪句、错在哪里）</label>
            <input
              id="cn-recite-note"
              className="cn-note"
              value={parentNote}
              onChange={(e) => setParentNote(e.target.value)}
              disabled={saved}
              placeholder="例如：第二句漏了「一会儿」"
            />
            <div className="ml-actions" role="group" aria-label="家长背诵评价">
              <button
                type="button"
                className="btn primary"
                onClick={() => save('independent')}
                disabled={saved || usedHint !== 'none'}
                title={usedHint !== 'none' ? '用了提示，不能记为独立背诵' : undefined}
              >
                能独立背下来
              </button>
              <button type="button" className="btn ghost" onClick={() => save('partial')} disabled={saved}>基本能背，有遗漏</button>
              <button type="button" className="btn ghost" onClick={() => save('need-hint')} disabled={saved}>需要提示再背</button>
            </div>
            {usedHint !== 'none' ? (
              <p className="cn-recite-used">这次用了{HINT_LABEL[usedHint]}；想记为独立背诵，请点「再背一次」重新背。</p>
            ) : null}
          </div>
          <div className="ml-actions">
            <button type="button" className="btn ghost" onClick={retryRecall} disabled={saved}>再背一次</button>
            {saved ? <button type="button" className="btn ghost" onClick={restart}>换一篇再练</button> : null}
          </div>
        </>
      ) : null}

      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </div>
  )
}

// ---------- 写字 ----------

export type WritingStep = 'observe' | 'trace' | 'write' | 'review'
type WritingDim = keyof V1WritingReview

const WRITING_STEPS: { id: WritingStep; label: string }[] = [
  { id: 'observe', label: '① 观察范字' },
  { id: 'trace', label: '② 描一描' },
  { id: 'write', label: '③ 自己写' },
  { id: 'review', label: '④ 家长评价' },
]

const WRITING_DIMS: { key: WritingDim; label: string; help: string }[] = [
  { key: 'structure', label: '结构', help: '左右、上下、包围结构是否合理' },
  { key: 'strokes', label: '笔画', help: '主要笔画是否正确、有没有遗漏' },
  { key: 'position', label: '位置', help: '重心、大小和占格是否合适' },
]

export function WritingGrid({
  onSaved,
  initialChars,
  initialStep,
}: {
  onSaved: () => void
  initialChars?: string
  initialStep?: WritingStep
}) {
  const [text, setText] = useState(initialChars ?? '秋')
  const [step, setStep] = useState<WritingStep>(initialStep ?? 'observe')
  const [review, setReview] = useState<Partial<Record<WritingDim, boolean>>>({})
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [msg, setMsg] = useState('')
  const chars = [...text.replace(/\s+/g, '')].slice(0, 6)

  const changeChars = (next: string) => {
    setText(next.slice(0, 6))
    setReview({})
    setSaved(false)
    setMsg('')
  }
  const toggle = (c: string) => {
    if (chars.includes(c)) changeChars(chars.filter((x) => x !== c).join(''))
    else if (chars.length < 6) changeChars(chars.join('') + c)
  }
  const setDim = (key: WritingDim, value: boolean) => {
    setReview((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
    setMsg('')
  }
  const printSheet = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') window.print()
  }
  const save = () => {
    if (!chars.length) {
      setMsg('先输入要练的字。')
      return
    }
    if (WRITING_DIMS.some((d) => typeof review[d.key] !== 'boolean')) {
      setMsg('请家长分别评价结构、笔画、位置三项（做得好 / 还需练习）。')
      return
    }
    const writingReview: V1WritingReview = {
      structure: review.structure,
      strokes: review.strokes,
      position: review.position,
    }
    const allGood = writingReview.structure === true && writingReview.strokes === true && writingReview.position === true
    const anyGood = writingReview.structure === true || writingReview.strokes === true || writingReview.position === true
    const detailedResult: PracticeDetailedResult = allGood ? 'good' : anyGood ? 'partial' : 'again'
    addPractice({
      type: 'writing',
      text: chars.join(''),
      result: detailedResult === 'good' ? 'good' : 'again',
      detailedResult,
      writingReview,
      parentReviewed: true,
      parentNote: note.trim() || undefined,
    })
    setSaved(true)
    setMsg(allGood ? '已记录：结构、笔画、位置都做得好。' : anyGood ? '已记录：有做到的部分，也记下了还要练的方面。' : '已记录：还要再练，先练结构、笔画和占格。')
    onSaved()
  }

  return (
    <div className="ml-demo cn-writing">
      <div className="cn-writing-ui">
        <div className="ml-head">
          <div>
            <div className="ml-title">✍️ 田字格练字</div>
            <div className="ml-prompt">
              点下面的字选进田字格（最多 6 个）。按「观察 → 描红 → 自己写 → 家长评价」在纸上练，最后请家长分别评价结构、笔画、位置。
            </div>
          </div>
        </div>
        <div className="tap-tiles" role="group" aria-label="选要练的字">
          {WRITE_PRESETS.map((c) => (
            <button key={c} type="button" className={`tap-tile ${chars.includes(c) ? 'on' : ''}`} aria-pressed={chars.includes(c)} onClick={() => toggle(c)}>
              {c}
            </button>
          ))}
        </div>
        {chars.length > 0 ? (
          <div className="tap-tile-ctrl">
            <button type="button" className="btn ghost" onClick={() => changeChars('')}>清空</button>
            <button type="button" className="btn ghost" onClick={printSheet}>🖨 打印练习纸</button>
          </div>
        ) : null}

        <div className="cn-steps" role="group" aria-label="写字步骤">
          {WRITING_STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`cn-step ${step === s.id ? 'active' : ''}`}
              aria-pressed={step === s.id}
              onClick={() => { setStep(s.id); setMsg('') }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {chars.length === 0 ? <p className="muted">还没有选字。先在上面点一个字，再开始练习。</p> : null}

        {chars.length > 0 && step === 'observe' ? (
          <div className="cn-char-blocks">
            {chars.map((c) => {
              const info = writingInfo(c)
              return (
                <div className="cn-char-block" key={c}>
                  <div className="cn-tzg" aria-label={`范字 ${c}`}>
                    <span className="cn-tzg-char">{c}</span>
                  </div>
                  <div className="cn-char-info">
                    <strong>{c}</strong>
                    <span>结构：{info.structure} · 部首：{info.radical} · {info.strokes ? `${info.strokes} 画` : '看清笔顺'}</span>
                    <span>关键提示：{info.tip}</span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : null}

        {chars.length > 0 && step === 'trace' ? (
          <>
            <div className="cn-grid" aria-label="描红范字">
              {chars.map((c) => (
                <div key={c} className="cn-tzg cn-tzg-trace" aria-label={`描红 ${c}`}>
                  <span className="cn-tzg-char">{c}</span>
                </div>
              ))}
            </div>
            <p className="muted">在纸上沿着浅灰色字描一遍，注意每一笔在田字格里的位置。也可以打印下面的练习纸。</p>
          </>
        ) : null}

        {chars.length > 0 && step === 'write' ? (
          <>
            <div className="cn-grid" aria-label="空白田字格">
              {chars.map((_, i) => (
                <div key={i} className="cn-tzg cn-tzg-blank" aria-label="空白田字格" />
              ))}
            </div>
            <p className="muted">盖住范字，不看范字独立写一遍。写完请家长对照范字检查。</p>
          </>
        ) : null}

        {chars.length > 0 && step === 'review' ? (
          <div className="cn-review">
            {WRITING_DIMS.map((d) => (
              <div className="cn-review-row" key={d.key}>
                <span className="cn-review-label">
                  {d.label}
                  <small>{d.help}</small>
                </span>
                <button
                  type="button"
                  className={`btn ghost cn-choice ${review[d.key] === true ? 'on' : ''}`}
                  aria-pressed={review[d.key] === true}
                  disabled={saved}
                  onClick={() => setDim(d.key, true)}
                >
                  做得好
                </button>
                <button
                  type="button"
                  className={`btn ghost cn-choice ${review[d.key] === false ? 'on' : ''}`}
                  aria-pressed={review[d.key] === false}
                  disabled={saved}
                  onClick={() => setDim(d.key, false)}
                >
                  还需练习
                </button>
              </div>
            ))}
            <label className="cn-note-label" htmlFor="cn-writing-note">家长备注（可选，记下哪个字哪个笔画要再练）</label>
            <input
              id="cn-writing-note"
              className="cn-note"
              value={note}
              onChange={(e) => { setNote(e.target.value); setSaved(false); setMsg('') }}
              disabled={saved}
              placeholder="例如：秋的禾字旁太宽；叶的竖没写直"
            />
            <div className="ml-actions">
              <button type="button" className="btn primary" onClick={save} disabled={saved}>记录家长评价</button>
            </div>
          </div>
        ) : null}

        {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
      </div>

      {chars.length > 0 ? (
        <div className="cn-worksheet" aria-label="田字格练习纸">
          <div className="cn-worksheet-head">
            <strong>田字格练习纸</strong>
            <span>姓名：__________　日期：__________</span>
          </div>
          {chars.map((c) => (
            <div className="cn-ws-row" key={c}>
              <span className="cn-ws-char-label">{c}</span>
              <div className="cn-tzg cn-ws-tzg" aria-label={`范字 ${c}`}>
                <span className="cn-tzg-char">{c}</span>
              </div>
              {[0, 1].map((i) => (
                <div key={`t${i}`} className="cn-tzg cn-ws-tzg trace" aria-label={`描红 ${c}`}>
                  <span className="cn-tzg-char">{c}</span>
                </div>
              ))}
              {[0, 1].map((i) => (
                <div key={`b${i}`} className="cn-tzg cn-ws-tzg blank" aria-label="空白田字格" />
              ))}
            </div>
          ))}
          <div className="cn-ws-tip">先在浅灰字上描红，再在空白田字格里独立写，写完请家长对照范字检查。</div>
        </div>
      ) : null}
    </div>
  )
}

// ---------- 扩句 ----------

export type ExpandLevel = PracticeExpandLevel

const EXPAND_LEVELS: { id: ExpandLevel; label: string; prompt: string }[] = [
  { id: 'imitate', label: '① 模仿扩句', prompt: '给句子加上「在哪里」和「怎样地」，照着说一说。' },
  { id: 'expand', label: '② 自己扩句', prompt: '请把这句话说得更具体：在哪里？什么时候？怎样地？怎么唱？' },
  { id: 'sentence', label: '③ 自己造句', prompt: '请孩子自己说一句完整、具体的话，让别人听得更清楚。' },
]

function ParentEval({
  result,
  reviewed,
  note,
  saved,
  onResult,
  onReviewed,
  onNote,
}: {
  result: PracticeDetailedResult | ''
  reviewed: boolean
  note: string
  saved: boolean
  onResult: (v: PracticeDetailedResult) => void
  onReviewed: (v: boolean) => void
  onNote: (v: string) => void
}) {
  return (
    <div className="cn-parent-box">
      <div className="ml-prompt">家长听完孩子说（或看过孩子写下的句子）后，先评价，再勾选确认。</div>
      <div className="ml-actions" role="group" aria-label="家长扩句评价">
        <button type="button" className={`btn ghost cn-choice ${result === 'good' ? 'on' : ''}`} aria-pressed={result === 'good'} disabled={saved} onClick={() => onResult('good')}>说清楚了</button>
        <button type="button" className={`btn ghost cn-choice ${result === 'partial' ? 'on' : ''}`} aria-pressed={result === 'partial'} disabled={saved} onClick={() => onResult('partial')}>基本清楚，还能更具体</button>
        <button type="button" className={`btn ghost cn-choice ${result === 'again' ? 'on' : ''}`} aria-pressed={result === 'again'} disabled={saved} onClick={() => onResult('again')}>还需要练习</button>
      </div>
      <label className="cn-check">
        <input type="checkbox" checked={reviewed} disabled={saved} onChange={(e) => onReviewed(e.target.checked)} />
        家长已听孩子说完（或已检查孩子写的句子）
      </label>
      <label className="cn-note-label" htmlFor="cn-expand-note">家长备注（可选）</label>
      <input id="cn-expand-note" className="cn-note" value={note} disabled={saved} onChange={(e) => onNote(e.target.value)} placeholder="例如：说出了「在树上」，但还不会说「怎样地」" />
    </div>
  )
}

export function Expand({ onSaved, initialLevel }: { onSaved: () => void; initialLevel?: ExpandLevel }) {
  const [level, setLevel] = useState<ExpandLevel>(initialLevel ?? 'imitate')
  const [place, setPlace] = useState(PLACES[0])
  const [manner, setManner] = useState(MANNERS[0])
  const [ownSentence, setOwnSentence] = useState('')
  const [entryMode, setEntryMode] = useState<'child-typed' | 'parent-dictated'>('parent-dictated')
  const [result, setResult] = useState<PracticeDetailedResult | ''>('')
  const [reviewed, setReviewed] = useState(false)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [msg, setMsg] = useState('')
  const sentence = `小明${place}${manner}写作业。`

  const touch = () => {
    setSaved(false)
    setMsg('')
  }
  const switchLevel = (next: ExpandLevel) => {
    setLevel(next)
    setOwnSentence('')
    setEntryMode('parent-dictated')
    setResult('')
    setReviewed(false)
    setNote('')
    setSaved(false)
    setMsg('')
  }
  const save = () => {
    if (level !== 'imitate' && !ownSentence.trim()) {
      setMsg('先请孩子说一句，再把孩子说的句子写或录在下面。')
      return
    }
    if (!result) {
      setMsg('请家长听完后选一个评价。')
      return
    }
    if (!reviewed) {
      setMsg('请先勾选「家长已听孩子说完（或已检查孩子写的句子）」，再保存。')
      return
    }
    const child = level === 'imitate' ? sentence : ownSentence.trim()
    const base = level === 'imitate' ? EXPAND_BASE_IMITATE : level === 'expand' ? EXPAND_BASE_OWN : undefined
    addPractice({
      type: 'expand',
      text: child.slice(0, 500),
      result: result === 'good' ? 'good' : 'again',
      detailedResult: result,
      mode: level === 'imitate' ? 'guided' : 'independent',
      expandLevel: level,
      baseSentence: base,
      childSentence: child.slice(0, 500),
      entryMode: level === 'imitate' ? undefined : entryMode,
      parentReviewed: true,
      parentNote: note.trim() || undefined,
    })
    setSaved(true)
    setMsg(level === 'imitate' ? '已记录这句模仿扩句。可以让孩子再说一句自己的。' : '已保存孩子说的句子。')
    onSaved()
  }
  const again = () => {
    setOwnSentence('')
    setEntryMode('parent-dictated')
    setResult('')
    setReviewed(false)
    setNote('')
    setSaved(false)
    setMsg('')
  }

  const currentLevel = EXPAND_LEVELS.find((l) => l.id === level)!

  return (
    <div className="ml-demo">
      <div className="ml-head">
        <div>
          <div className="ml-title">🧩 扩句：谁 + 在哪里 + 怎样 + 做什么</div>
          <div className="ml-prompt">
            从模仿到独立：先跟着选项说，再自己扩句，最后自己造句。孩子说、家长听，也可以家长代录孩子说的话。
          </div>
        </div>
      </div>
      <div className="ml-tabs" role="group" aria-label="扩句难度">
        {EXPAND_LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`ml-tab ${level === l.id ? 'active' : ''}`}
            aria-pressed={level === l.id}
            onClick={() => switchLevel(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="ml-prompt">{currentLevel.prompt}</div>

      {level === 'imitate' ? (
        <>
          <div className="cn-base">小明写作业。</div>
          <div className="ml-actions">
            <span>在哪里：</span>
            {PLACES.map((p) => (
              <button key={p} type="button" className={`btn ${place === p ? 'primary' : 'ghost'}`} onClick={() => { setPlace(p); touch() }}>{p}</button>
            ))}
          </div>
          <div className="ml-actions">
            <span>怎样地：</span>
            {MANNERS.map((m) => (
              <button key={m} type="button" className={`btn ${manner === m ? 'primary' : 'ghost'}`} onClick={() => { setManner(m); touch() }}>{m}</button>
            ))}
          </div>
          <div className="cn-expanded">→ {sentence}</div>
          <p className="ml-prompt">先让孩子照着这句完整地说一遍，家长听过再记录。</p>
        </>
      ) : null}

      {level === 'expand' ? (
        <>
          <div className="cn-base">小鸟唱歌。</div>
          <div className="ml-prompt">孩子可以口头说、家长代录（不强迫打字），也可以自己写下来：</div>
          <div className="ml-actions" role="group" aria-label="录入方式">
            <button type="button" className={`btn ${entryMode === 'child-typed' ? 'primary' : 'ghost'}`} aria-pressed={entryMode === 'child-typed'} disabled={saved} onClick={() => { setEntryMode('child-typed'); touch() }}>孩子自己写</button>
            <button type="button" className={`btn ${entryMode === 'parent-dictated' ? 'primary' : 'ghost'}`} aria-pressed={entryMode === 'parent-dictated'} disabled={saved} onClick={() => { setEntryMode('parent-dictated'); touch() }}>孩子说，家长代录</button>
          </div>
          <textarea
            className="cn-text"
            value={ownSentence}
            onChange={(e) => { setOwnSentence(e.target.value); touch() }}
            rows={3}
            aria-label="孩子自己扩的句子"
            disabled={saved}
            placeholder={entryMode === 'parent-dictated'
              ? '孩子口头说，家长照着孩子的话录入（不要替孩子润色）。例如：小鸟在树枝上欢快地唱歌。'
              : '孩子自己写（不会写的字可以用拼音）。例如：小鸟在树枝上欢快地唱歌。'}
          />
        </>
      ) : null}

      {level === 'sentence' ? (
        <>
          <div className="cn-expand-prompts" aria-label="造句提示">
            {['谁？', '在哪里？', '什么时候？', '做什么？', '怎样做？'].map((p) => (
              <span key={p} className="v1-badge soft">{p}</span>
            ))}
          </div>
          <div className="ml-actions" role="group" aria-label="录入方式">
            <button type="button" className={`btn ${entryMode === 'child-typed' ? 'primary' : 'ghost'}`} aria-pressed={entryMode === 'child-typed'} disabled={saved} onClick={() => { setEntryMode('child-typed'); touch() }}>孩子自己写</button>
            <button type="button" className={`btn ${entryMode === 'parent-dictated' ? 'primary' : 'ghost'}`} aria-pressed={entryMode === 'parent-dictated'} disabled={saved} onClick={() => { setEntryMode('parent-dictated'); touch() }}>孩子说，家长代录</button>
          </div>
          <textarea
            className="cn-text"
            value={ownSentence}
            onChange={(e) => { setOwnSentence(e.target.value); touch() }}
            rows={3}
            aria-label="孩子自己造的句子"
            disabled={saved}
            placeholder={entryMode === 'parent-dictated'
              ? '孩子口头说，家长照着孩子的话录入（不要替孩子润色）。'
              : '孩子自己写（不会写的字可以用拼音）。'}
          />
        </>
      ) : null}

      <ParentEval
        result={result}
        reviewed={reviewed}
        note={note}
        saved={saved}
        onResult={(v) => { setResult(v); touch() }}
        onReviewed={(v) => { setReviewed(v); touch() }}
        onNote={(v) => { setNote(v); touch() }}
      />

      <div className="ml-actions">
        <button type="button" className="btn primary" onClick={save} disabled={saved}>
          {level === 'imitate' ? '记录这句模仿扩句' : level === 'expand' ? '保存孩子扩的句子' : '保存孩子造的句子'}
        </button>
        <button type="button" className="btn ghost" onClick={again}>再说一句</button>
      </div>
      {msg ? <p className="backup-msg" role="status">{msg}</p> : null}
    </div>
  )
}

// ---------- 练习角外壳 ----------

export function CnPracticeView({ onBack, onChange }: { onBack: () => void; onChange?: () => void }) {
  const [tab, setTab] = useState<Tab>('read-aloud')
  const [, setTick] = useState(0)
  const bump = () => {
    setTick((t) => t + 1)
    onChange?.()
  }
  const v1 = getV1()
  const history = (v1.practice ?? []).slice(-8).reverse()
  return (
    <div className="page mathlab-page">
      <div className="topbar">
        <button className="back" onClick={onBack}>← 返回</button>
        <span className="topbar-title">✍️ 语文练习角</span>
      </div>
      <div className="subject-head chinese">
        <div>
          <h2>✍️ 语文练习角 · 朗读 · 背诵 · 写字 · 扩句</h2>
          <p>每天 10 分钟口头与书面练习。孩子先做、家长再检查，记录只保存在本机；练习记录不直接当作知识点已掌握。</p>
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
        <section className="diag-card cn-history-card">
          <h3>最近练习</h3>
          <ul className="cn-history">
            {history.map((r) => {
              const view = practiceView(r)
              return (
                <li key={r.id}>
                  <span className="v1-badge soft">{view.typeLabel}</span>
                  <span className="cn-history-main">{truncateMain(view.main)}</span>
                  {view.badges.map((b) => (
                    <span key={b} className={`v1-badge ${b.includes('✗') || b.includes('还需要') || b.includes('再练') || b.includes('有遗漏') || b.includes('需要提示') || b.includes('基本') ? 'wc-review' : 'ok'}`}>{b}</span>
                  ))}
                  {view.details.map((d) => (
                    <span key={d} className="cn-history-detail">{d}</span>
                  ))}
                  <small>{r.at.slice(0, 10)}</small>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
