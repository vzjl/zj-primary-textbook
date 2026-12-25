import { useState } from 'react'

/**
 * 回忆模式：把讲解（情境、故事、讲解块、小贴士）全部收起，
 * 只留下口头提示和可选的关键词记录。这里不读取、也不写入任何掌握记录。
 */
export function RecallPanel({ subject, onReopen, onNext }: {
  subject: 'math' | 'chinese'
  onReopen: () => void
  onNext: () => void
}) {
  const [note, setNote] = useState('')
  return (
    <div className="panel recall-panel">
      <div className="recall-head">
        <span className="mascot">🙈</span>
        <div>
          <h3>讲解先收起来啦</h3>
          <p className="recall-lead">
            {subject === 'math'
              ? '不看书，试着把刚才的方法说给自己听：先做什么？为什么这样做？'
              : '不看书，试着用自己的话说说：讲了什么？你是从哪句话知道的？'}
          </p>
        </div>
      </div>
      <ul className="recall-tips">
        {subject === 'math'
          ? (
              <>
                <li>先说一说，这道题在问什么。</li>
                <li>再讲一讲，第一步做什么、第二步做什么。</li>
                <li>最后想一想，怎么能检查自己算得对不对。</li>
              </>
            )
          : (
              <>
                <li>先说清楚，这段话或这件事讲了什么。</li>
                <li>再说一说，你是从哪句话知道的。</li>
                <li>最后试着用上一个新学的词。</li>
              </>
            )}
      </ul>
      <details className="recall-note">
        <summary>写几个关键词（可选）</summary>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="只写几个关键词，帮助自己记住思路（不会写的字可以用拼音）"
        />
      </details>
      <p className="recall-hint">这一步只用来自己回忆，不计入掌握度，也不会被评分。</p>
      <div className="actions">
        <button className="btn ghost" type="button" onClick={onReopen}>← 重新打开讲解</button>
        <button className="btn primary" type="button" onClick={onNext}>我试着讲过了，去动手 →</button>
      </div>
    </div>
  )
}
