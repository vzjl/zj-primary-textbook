import type { Lesson } from './types'
import { LessonScene } from './visuals'
import { RecallPanel } from './RecallPanel'

export function blockLabel(kind?: string) {
  switch (kind) {
    case 'why': return '🤔 为什么'
    case 'how': return '🧭 怎么做'
    case 'note': return '📌 记一记'
    case 'poem': return '🖋'
    case 'table': return '📊'
    case 'method': return '🔑 好方法'
    default: return '💬'
  }
}

/**
 * 第 1 步「讲解」的全部内容。
 * recallMode=true 时只渲染 RecallPanel：情境、故事、讲解块、小贴士和场景全部不渲染。
 */
export function ExplainPanel({ lesson, recallMode, onStartRecall, onReopen, onNext, onOpenLab }: {
  lesson: Lesson
  recallMode: boolean
  onStartRecall: () => void
  onReopen: () => void
  onNext: () => void
  onOpenLab: (unit?: number) => void
}) {
  if (recallMode) {
    return <RecallPanel subject={lesson.subject} onReopen={onReopen} onNext={onNext} />
  }
  return (
    <>
      <LessonScene lesson={lesson} />
      <div className="panel explain">
        <div className="intro-card"><span className="mascot">🦉</span><p>{lesson.intro}</p></div>
        {lesson.story.map((s, i) => <p key={i} className="story">{s}</p>)}
        {lesson.explain.map((b, i) => (
          <div key={i} className={`eblock kind-${b.kind || 'why'}`}>
            <div className="eb-title">{blockLabel(b.kind)} {b.title}</div>
            {b.text ? <p>{b.text}</p> : null}
            {b.table ? (
              <div className="table-wrap">
                <table>
                  <thead><tr>{b.table.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
                  <tbody>{b.table.rows.map((row, j) => <tr key={j}>{row.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
                </table>
              </div>
            ) : null}
          </div>
        ))}
        {lesson.tip ? <div className="tip">💡 {lesson.tip}</div> : null}
        <div className="self-explain">
          <button className="btn ghost" type="button" onClick={onStartRecall}>
            🤔 合上讲解，试着说给自己听
          </button>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={onNext}>我会了，去动手 →</button>
          {lesson.subject === 'math' ? (
            <button className="btn ghost" onClick={() => onOpenLab(lesson.unitNo)}>🧪 打开本单元数学实验室</button>
          ) : null}
        </div>
      </div>
    </>
  )
}
