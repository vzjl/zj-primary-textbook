import type { Lesson, Paper, Subject } from './types'
import gradeIndex from './content/grades/index.json'

export interface GradeInfo {
  id: string
  name: string
  short: string
  grade: number
  term: number
  subjects: Subject[]
}

export const grades: GradeInfo[] = gradeIndex.grades as GradeInfo[]
export const DEFAULT_GRADE = gradeIndex.defaultGrade
export interface PlannedGrade {
  id: string
  name: string
  short: string
  grade: number
  term: number
  status: string
}

export const plannedGrades: PlannedGrade[] = (gradeIndex.planned || []) as PlannedGrade[]

// 每个年级一个目录：grades/<年级学期>/{math,chinese,papers}/*.json
// 新增年级/学期只需在 grades/index.json 登记，并复制目录结构放入课程 JSON。
const lessonMods = import.meta.glob('./content/grades/*/{math,chinese}/*.json', { eager: true }) as Record<string, { default: Lesson }>
const paperMods = import.meta.glob('./content/grades/*/papers/*.json', { eager: true }) as Record<string, { default: Paper }>

function gradeOfPath(p: string): string {
  const m = p.match(/\/grades\/([^/]+)\//)
  return m ? m[1] : DEFAULT_GRADE
}

function withGrade<T extends { gradeId?: string; subject: Subject }>(obj: T, path: string): T {
  return { ...obj, gradeId: gradeOfPath(path) }
}

export const papers: (Paper & { gradeId: string })[] = Object.entries(paperMods)
  .map(([p, m]) => withGrade(m.default, p) as Paper & { gradeId: string })
  .sort((a, b) => (a.gradeId === b.gradeId ? (a.subject === b.subject ? a.order - b.order : a.subject.localeCompare(b.subject)) : a.gradeId.localeCompare(b.gradeId)))

export function papersOf(s: Subject, gradeId: string = DEFAULT_GRADE): Paper[] {
  return papers.filter((p) => (ONLY === 'all' || ONLY === s) && p.subject === s && p.gradeId === gradeId)
}

export function findPaper(id: string, gradeId?: string): Paper | undefined {
  return papers.find((p) => p.id === id && (gradeId === undefined || p.gradeId === gradeId))
}

const all: (Lesson & { gradeId: string })[] = Object.entries(lessonMods)
  .map(([p, m]) => withGrade(m.default, p) as Lesson & { gradeId: string })
  .sort((a, b) => (a.gradeId === b.gradeId ? (a.subject === b.subject ? a.order - b.order : a.subject.localeCompare(b.subject)) : a.gradeId.localeCompare(b.gradeId)))

export const ONLY = typeof __ONLY__ !== 'undefined' ? __ONLY__ : 'all'

export const SUBJECT_NAME: Record<Subject, string> = { math: '数学', chinese: '语文' }

export const SUBJECT_TAGLINE: Record<Subject, string> = {
  math: '人教版 · 二年级上册 · 会算更会想',
  chinese: '人教版 · 二年级上册 · 读课文 · 识汉字 · 会表达',
}

export const subjects: Subject[] = (['math', 'chinese'] as Subject[]).filter((s) => ONLY === 'all' || ONLY === s)

export const lessons: (Lesson & { gradeId: string })[] = all.filter((l) => ONLY === 'all' || l.subject === ONLY)

export function forSubject(s: Subject, gradeId: string = DEFAULT_GRADE): Lesson[] {
  return lessons.filter((l) => l.subject === s && l.gradeId === gradeId)
}

export interface UnitGroup {
  unitNo: number
  unit: string
  lessons: Lesson[]
}

export function unitsOf(s: Subject, gradeId: string = DEFAULT_GRADE): UnitGroup[] {
  const map = new Map<number, UnitGroup>()
  for (const l of forSubject(s, gradeId)) {
    if (!map.has(l.unitNo)) map.set(l.unitNo, { unitNo: l.unitNo, unit: l.unit, lessons: [] })
    map.get(l.unitNo)!.lessons.push(l)
  }
  return [...map.values()].sort((a, b) => a.unitNo - b.unitNo)
}

export function findLesson(id: string, gradeId?: string): Lesson | undefined {
  return lessons.find((l) => l.id === id && (gradeId === undefined || l.gradeId === gradeId))
}

export function neighbours(id: string): { prev?: Lesson; next?: Lesson } {
  const i = lessons.findIndex((l) => l.id === id)
  return { prev: i > 0 ? lessons[i - 1] : undefined, next: i >= 0 && i < lessons.length - 1 ? lessons[i + 1] : undefined }
}
