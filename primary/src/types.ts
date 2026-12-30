export type Subject = 'math' | 'chinese'

export interface ExplainBlock {
  kind?: 'why' | 'how' | 'note' | 'poem' | 'table' | 'method'
  title: string
  text?: string
  table?: { head: string[]; rows: string[][] }
}

export type Hands =
  | { type: 'sort'; prompt: string; hint?: string; bins: { id: string; label: string }[]; items: { label: string; emoji?: string; bin: string }[] }
  | { type: 'array'; prompt: string; hint?: string; challenge: { rows: number; cols: number }; rowName?: string; colName?: string }
  | { type: 'groups'; prompt: string; hint?: string; total: number; n: number; emoji?: string; unit?: string }
  | { type: 'match'; prompt: string; hint?: string; pairs: [string, string][] }
  | { type: 'order'; prompt: string; hint?: string; items: string[] }
  | { type: 'pick'; prompt: string; hint?: string; questions: { q: string; options: string[]; answer: number; explain?: string }[] }
  | { type: 'measure'; prompt: string; hint?: string; length: number; start?: number; unit: 'cm' | 'm'; object?: string }
  | { type: 'calc'; prompt: string; hint?: string; questions: { q: string; answer: number; tip?: string }[] }

export interface Quiz {
  q: string
  options: string[]
  answer: number
  explain: string
  /** 第一次答错时给孩子的线索（可选） */
  hint?: string
  /** 本题直接对应的知识点（必须在课时知识点映射中） */
  kpId: string
  /** 题目难度分层：由内容编写时显式标注，不再按题目位置推断 */
  tier?: 'basic' | 'variant' | 'transfer'
}

export interface Lesson {
  id: string
  subject: Subject
  order: number
  unitNo: number
  unit: string
  no: string
  title: string
  page?: number
  intro: string
  story: string[]
  explain: ExplainBlock[]
  hands: Hands
  quiz: Quiz[]
  tip?: string
}

interface PaperQuestionBase {
  q: string
  score: number
  explain: string
  label?: string
  hint?: string
  /** 关联知识点 ID，用于把测评结果接回知识点诊断（可逐步补齐）。 */
  kpId?: string
  /** 难度层次，由内容显式标注，而不是按题目位置推断。 */
  tier?: 'basic' | 'variant' | 'transfer'
  /** 评价方式：自动判分，或家长确认。 */
  assess?: 'auto' | 'parent'
}

export type PaperQuestion =
  | (PaperQuestionBase & { type: 'fill'; answers: string[][]; choices?: string[] })
  | (PaperQuestionBase & { type: 'judge'; answer: boolean })
  | (PaperQuestionBase & { type: 'choice'; options: string[]; answer: number })
  | (PaperQuestionBase & { type: 'sort'; items: string[]; answer: string[] })
  | (PaperQuestionBase & { type: 'draw'; guide?: string })

export interface PaperSection {
  title: string
  questions: PaperQuestion[]
}

export interface Paper {
  id: string
  subject: Subject
  order: number
  title: string
  subtitle?: string
  intro: string
  sections: PaperSection[]
  tip?: string
  /** 课程轨道：sync=当前教材同步测评；supplement=跨版本补充/前置能力练习。 */
  track?: 'sync' | 'supplement'
  /** 教材版本与定位说明，展示在试卷顶部。 */
  textbookNote?: string
}
