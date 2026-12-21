export type Lab = 'venn' | 'union' | 'square' | 'quadratic' | 'recognize' | 'slope' | 'secant'
export type Check = { prompt: string; options: string[]; right: number; explain: string; review: string }
export type Quiz = {
  kind: 'single' | 'multi' | 'number' | 'math'
  prompt: string
  options?: string[]
  answer: number[] | number | string
  hints?: string[]
  why: string
  check: Check
}
export type Step = {
  id: string
  title: string
  body: string
  lab?: Lab
  initial?: number[]
  task?: string
  placements?: Record<number, number>
  success?: string
  derivation?: [string, string][]
  quiz?: Quiz
  independent?: boolean
}
export type Course = { id: string; title: string; steps: Step[] }
export type State = {
  values?: number[]
  revealed?: number
  choice?: number[]
  input?: string
  result?: 'wrong' | 'right' | 'invalid'
  hint?: number
  diagnosis?: number
  done?: boolean
}
export type Update = (patch: Partial<State>) => void
