import type { Challenge } from './data'
export const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .replace(/\s+/gu, '')
    .replace(/[−–—]/g, '-')
    .replace(/\\(?:cup|bigcup)|[uU∪]/g, '∪')
    .replace(/\\infty|infinity|inf/gi, '∞')
    .replace(/([,(])∞/g, '$1+∞')
type Span = { l: number; r: number; lc: boolean; rc: boolean }
function num(s: string) {
  if (!/^[+-]?\d{1,6}(\.\d{1,6})?$/.test(s)) return NaN
  return Number(s)
}
function intervals(input: string) {
  const spans: Span[] = []
  for (const s of normalize(input).split('∪')) {
    const parts = s.slice(1, -1).split(',')
    if (parts.length !== 2 || !['(', '['].includes(s[0]) || ![')', ']'].includes(s.slice(-1))) return
    const l = parts[0] === '-∞' ? -Infinity : num(parts[0]),
      r = parts[1] === '+∞' ? Infinity : num(parts[1])
    const lc = s.startsWith('['),
      rc = s.endsWith(']')
    if (!(l < r) || (!isFinite(l) && lc) || (!isFinite(r) && rc)) return
    spans.push({ l, r, lc, rc })
  }
  const merged: Span[] = []
  for (const a of spans.sort((a, b) => a.l - b.l || Number(b.lc) - Number(a.lc))) {
    const b = merged.at(-1)
    if (!b || b.r < a.l || (b.r === a.l && !b.rc && !a.lc)) {
      merged.push(a)
      continue
    }
    if (a.r > b.r) {
      b.r = a.r
      b.rc = a.rc
    } else if (a.r === b.r) b.rc ||= a.rc
  }
  return merged
}
export function grade(kind: Challenge['kind'], input: string, answer: string) {
  const v = normalize(input)
  if (!v || v.length > 120) return 'invalid'
  if (kind === 'set') {
    const a = intervals(v),
      b = intervals(answer)
    if (!a || !b) return 'invalid'
    return a.length === b.length &&
      a.every(({ l, r, lc, rc }, i) => l === b[i].l && r === b[i].r && lc === b[i].lc && rc === b[i].rc)
      ? 'right'
      : 'wrong'
  }
  const a = v.split(',').map(num),
    b = answer.split(',').map(Number)
  if (a.length !== b.length || a.some(isNaN)) return 'invalid'
  return a.every((n, i) => n === b[i]) ? 'right' : 'wrong'
}
export function tip(q: Challenge, v: string) {
  const s = normalize(v)
  if (q.errors?.[s]) return q.errors[s]
  if (q.kind === 'pair' && s.split(',').reverse().join(',') === q.answer)
    return '两个根都找到了，请按从小到大填写。'
  if (q.kind === 'set' && !s.includes('∪'))
    return '先分别检查两根的左侧、中间和右侧，可能要留下不相连的几段。'
  if (q.kind === 'set' && s.replace(/[\[\]()]/g, '') === q.answer.replace(/[\[\]()]/g, ''))
    return '端点数字一致。检查哪些端点能取等号，哪些不能。'
  return [
    '比较两边的平方项与一次项。',
    '把写下的根逐一代回边界方程。',
    '观察底数与 1 的关系，检查回代顺序。',
    '用两根之间的一个数检验不等式方向。',
  ][q.skill]
}
