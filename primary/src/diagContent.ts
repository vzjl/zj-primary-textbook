import type { Subject } from './types'
import catalogJson from './content/grades/g2-t1/diagnosis/kp-catalog.json'
import lessonsKpJson from './content/grades/g2-t1/diagnosis/lessons-kp.json'
import d0Chinese from './content/grades/g2-t1/diagnosis/d0-chinese.json'
import d0Math from './content/grades/g2-t1/diagnosis/d0-math.json'
import type { Difficulty, ErrorTag, KnowledgePointId } from './diagnosis'

export interface KpPoint {
  kpId: KnowledgePointId
  subject: Subject
  name: string
}

export const kpCatalog: KpPoint[] = (catalogJson.points as KpPoint[])

const kpMap = new Map(kpCatalog.map((p) => [p.kpId, p]))

export function kpName(kpId: string): string {
  return kpMap.get(kpId)?.name || kpId
}

export function kpSubject(kpId: string): Subject {
  return kpMap.get(kpId)?.subject || (kpId.startsWith('CN') ? 'chinese' : 'math')
}

export const lessonKp: Record<Subject, Record<string, string[]>> = {
  chinese: (lessonsKpJson as Record<string, unknown>).chinese as Record<string, string[]>,
  math: (lessonsKpJson as Record<string, unknown>).math as Record<string, string[]>,
}

export function kpsOfLesson(lessonId: string): string[] {
  const s: Subject = lessonId.startsWith('c') ? 'chinese' : 'math'
  return lessonKp[s][lessonId] || []
}

export { kpInLessons } from './kpSync'

export interface D0Passage {
  id: string
  title: string
  text: string
}

export type D0Item =
  | {
      id: string
      no: string
      tier: Difficulty
      kpId: KnowledgePointId
      errorTags: ErrorTag[]
      estSec: number
      type: 'fill'
      stem: string
      answers: string[][]
      choices?: string[]
      explain: string
      passage?: string
      oral?: boolean
    }
  | {
      id: string
      no: string
      tier: Difficulty
      kpId: KnowledgePointId
      errorTags: ErrorTag[]
      estSec: number
      type: 'choice'
      stem: string
      options: string[]
      answer: number
      explain: string
      passage?: string
      oral?: boolean
    }
  | {
      id: string
      no: string
      tier: Difficulty
      kpId: KnowledgePointId
      errorTags: ErrorTag[]
      estSec: number
      type: 'open'
      stem: string
      answer: string
      rubric: string
      passage?: string
      oral?: boolean
    }

export interface D0Paper {
  id: string
  subject: Subject
  gradeId: string
  title: string
  intro: string
  estMin: number
  passages: D0Passage[]
  items: D0Item[]
}

export const d0Papers: Record<Subject, D0Paper> = {
  chinese: d0Chinese as unknown as D0Paper,
  math: d0Math as unknown as D0Paper,
}

export function findD0(id: string): D0Paper | undefined {
  return (Object.values(d0Papers) as D0Paper[]).find((p) => p.id === id)
}
