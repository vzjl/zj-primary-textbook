import {openDB,type IDBPDatabase} from 'idb'
import {database} from './storage'
import {courses} from './content'
import type {State} from './course'

export type Progress = { course: string; steps: Record<string, string>; work: Record<string, State> }
const fresh: Progress = { course: courses[0].id, steps: {}, work: {} }
const persistent = () => openDB(database, 1, {
  upgrade(d) {
    d.createObjectStore('progress')
  },
})
// 文件网址可能拒绝 IndexedDB。仍允许课堂浏览，并醒目标出临时记录。
const memory = new Map<string, unknown>()
export type CourseStore = Pick<IDBPDatabase,'get'|'put'>
export const db: Promise<CourseStore> = import.meta.env.MODE === 'portable' ? Promise.resolve().then(persistent).catch(() => {
 const notice = document.getElementById('notice')
 if (notice) notice.hidden = false
 return {
   get: async (_: string, key: string) => memory.get(key),
   put: async (_: string, value: unknown, key: string) => { memory.set(key,value); return key },
 }
}) : persistent()
export const read = async () => {
  try {
    return ((await (await db).get('progress', 'v1')) as Progress) || fresh
  } catch {
    return fresh
  }
}
