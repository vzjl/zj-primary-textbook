import type { Lesson, Subject } from './types'

const mathMods = import.meta.glob('./content/math/*.json', { eager: true }) as Record<string, { default: Lesson }>
const chinaMods = import.meta.glob('./content/chinese/*.json', { eager: true }) as Record<string, { default: Lesson }>

const all: Lesson[] = [...Object.values(mathMods), ...Object.values(chinaMods)]
  .map((m) => m.default)
  .sort((a, b) => (a.subject === b.subject ? a.order - b.order : a.subject.localeCompare(b.subject)))

export const ONLY = typeof __ONLY__ !== 'undefined' ? __ONLY__ : 'all'

export const SUBJECT_NAME: Record<Subject, string> = { math: '数学', chinese: '语文' }

export const SUBJECT_TAGLINE: Record<Subject, string> = {
  math: '人教版 · 二年级上册 · 会算更会想',
  chinese: '人教版 · 二年级上册 · 读课文 · 识汉字 · 会表达',
}

export const subjects: Subject[] = (['math', 'chinese'] as Subject[]).filter((s) => ONLY === 'all' || ONLY === s)

export const lessons: Lesson[] = all.filter((l) => ONLY === 'all' || l.subject === ONLY)

export function forSubject(s: Subject): Lesson[] {
  return lessons.filter((l) => l.subject === s)
}

export interface UnitGroup {
  unitNo: number
  unit: string
  lessons: Lesson[]
}

export function unitsOf(s: Subject): UnitGroup[] {
  const map = new Map<number, UnitGroup>()
  for (const l of forSubject(s)) {
    if (!map.has(l.unitNo)) map.set(l.unitNo, { unitNo: l.unitNo, unit: l.unit, lessons: [] })
    map.get(l.unitNo)!.lessons.push(l)
  }
  return [...map.values()].sort((a, b) => a.unitNo - b.unitNo)
}

export function findLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}

export function neighbours(id: string): { prev?: Lesson; next?: Lesson } {
  const i = lessons.findIndex((l) => l.id === id)
  return { prev: i > 0 ? lessons[i - 1] : undefined, next: i >= 0 && i < lessons.length - 1 ? lessons[i + 1] : undefined }
}
