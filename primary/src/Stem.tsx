import type { ReactNode } from 'react'

/** 题干中的作答空位：全角括号空（　）、方框 □、比较圈 ○（后接“里/中”时视为说明文字，不编号）。 */
const RE = /(（[ \u3000\t\u00a0]*）|□|○)([里中]?)/g

export function Stem({ text, className }: { text: string; className?: string }) {
  const out: ReactNode[] = []
  let last = 0
  let n = 0
  let m: RegExpExecArray | null
  RE.lastIndex = 0
  while ((m = RE.exec(text))) {
    const [whole, mark, after] = m
    const isParen = mark.startsWith('（')
    if (after) {
      // “（　）里最大能填几”这类是说明语，按原样输出
      continue
    }
    if (isParen && text.slice(m.index + whole.length).startsWith('里')) continue
    if (m.index > last) out.push(text.slice(last, m.index))
    n += 1
    const kind = isParen ? 'paren' : mark === '□' ? 'box' : 'circle'
    out.push(
      <span key={`b${m.index}`} className={`blank-slot blank-${kind}`} aria-label={`第 ${n} 空`}>
        <span className="blank-no">{n}</span>
      </span>,
    )
    last = m.index + whole.length
  }
  if (last < text.length) out.push(text.slice(last))
  return <span className={className}>{out.length ? out : text}</span>
}
