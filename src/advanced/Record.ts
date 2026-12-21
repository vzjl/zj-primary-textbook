import type { State } from '../course'
import type { View } from './Linked'
export type Result = 'right' | 'wrong' | 'invalid'
export type Entry = {
  input?: string
  hints?: number
  result?: Result
  note?: string
  checks?: number[]
  attempts?: { at: number; answer: string; notes: string; hints: number; correct: boolean }[]
}
export type Progress = {
  page: number
  diag: number[]
  foundation: number
  basics: Record<string, State>
  ratio?: number
  predict?: number
  view: View
  explain: string
  compared: boolean
  model: number
  step: number[]
  entries: Record<string, Entry>
  exam: number
  due?: number
  back?: number
}
export type Patch = (p: Partial<Progress>) => void
export type Props = { p: Progress; set: Patch; go: (page: number, patch?: Partial<Progress>) => void }
export const empty: Progress = {
  page: 0,
  diag: [],
  foundation: 0,
  basics: {},
  view: { x: 0, mode: 2, moved: false, show: false },
  explain: '',
  compared: false,
  model: 0,
  step: [0, 0],
  entries: {},
  exam: 0,
}
export const wait = 24 * 3600 * 1000
