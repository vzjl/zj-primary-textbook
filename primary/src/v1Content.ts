import type { Subject } from './types'
import type { V1ErrorCode } from './v1Model'
import { ONLY } from './content'
import cnJson from './content/grades/g2-t1/diagnosis/v1-chinese.json'
import maJson from './content/grades/g2-t1/diagnosis/v1-math.json'
import mapJson from './content/grades/g2-t1/diagnosis/v1-map.json'

export type V1ItemType = 'fill' | 'choice' | 'open'

export interface V1Level {
  label: string
  points: number
}

export interface V1ObservationDef {
  id: string
  label: string
  hint: string
  levels: string[]
}

export interface V1Passage {
  id: string
  title: string
  text: string
}

export interface V1Item {
  id: string
  no: string
  module: string
  type: V1ItemType
  passage?: string
  kpId: string
  ability?: string
  points: number
  estSec: number
  errorCode?: V1ErrorCode
  errorTags?: string[]
  stem: string
  tag?: string
  answers?: string[][]
  choices?: string[][]
  options?: string[]
  answer?: number
  answerText?: string
  rubric?: string
  levels?: V1Level[]
  commonError?: string
  remedy?: string
  explain?: string
  probe?: string[]
  evidence?: boolean
  oral?: boolean
  bLayer?: boolean
}

export interface V1ModuleDef {
  id: string
  name: string
  points: number
  desc: string
}

export interface V1Paper {
  id: string
  subject: Subject
  gradeId: string
  title: string
  version: string
  estMin: number
  intro: string
  modules: V1ModuleDef[]
  observations?: V1ObservationDef[]
  passages?: V1Passage[]
  items: V1Item[]
}

export interface V1Point {
  kpId: string
  subject: Subject
  name: string
  domain: string
  textbook: string
  track?: 'sync' | 'supplement'
  status?: string
  ability: string
  levelNow?: number
  prerequisites: string[]
  chapters: { id: string; title: string }[]
  importance: string
  commonError: string
  remedy: string
}

export interface V1Domain {
  no: string
  name: string
  desc: string
  priority: string
}

export interface V1Map {
  version: string
  gradeId: string
  source: string
  note: string
  domains: Record<Subject, V1Domain[]>
  points: V1Point[]
}

const papersRaw: Record<Subject, V1Paper> = {
  chinese: cnJson as unknown as V1Paper,
  math: maJson as unknown as V1Paper,
}

export const v1PaperSubjects: Subject[] = (['chinese', 'math'] as Subject[]).filter((s) => ONLY === 'all' || ONLY === s)

export function v1PaperOf(subject: Subject): V1Paper {
  return papersRaw[subject]
}

export const v1Map: V1Map = mapJson as unknown as V1Map

export const v1Points: V1Point[] = ONLY === 'all' ? v1Map.points : v1Map.points.filter((p) => p.subject === ONLY)

export const v1Kp = new Map<string, V1Point>(v1Map.points.map((p) => [p.kpId, p]))

export function v1KpName(kpId: string): string {
  return v1Kp.get(kpId)?.name ?? kpId
}

export const V1_DOMAIN_NAME: Record<Subject, Record<string, string>> = {
  chinese: Object.fromEntries(v1Map.domains.chinese.map((d) => [d.name, `${d.no} ${d.name}`])),
  math: Object.fromEntries(v1Map.domains.math.map((d) => [d.name, `${d.no} ${d.name}`])),
}
