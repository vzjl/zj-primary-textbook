export type Rec = { hands?: boolean; done?: boolean; score?: number }

const KEY = 'zj-primary-v1'
const FORMAT = 'zj-primary-progress'
const VERSION = 1
const MAX_BACKUP_BYTES = 512 * 1024
const MAX_RECORDS = 500
const MAX_SCORE = 9999

function cleanRec(v: unknown): Rec {
  const out: Rec = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  const r = v as Record<string, unknown>
  if (r.hands === true) out.hands = true
  if (r.done === true) out.done = true
  if (typeof r.score === 'number' && Number.isSafeInteger(r.score) && r.score >= 0 && r.score <= MAX_SCORE) out.score = r.score
  return out
}

function cleanAll(v: unknown): Record<string, Rec> {
  const out: Record<string, Rec> = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  for (const [id, rec] of Object.entries(v as Record<string, unknown>)) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) continue
    out[id] = cleanRec(rec)
  }
  return out
}

let memory: Record<string, Rec> = {}
try {
  memory = cleanAll(JSON.parse(localStorage.getItem(KEY) || '{}'))
} catch {
  memory = {}
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch {
    /* 浏览器禁止本地存储时，仅本次会话内有效 */
  }
}

export function getRec(id: string): Rec {
  return memory[id] || {}
}

export function allRecs(): Record<string, Rec> {
  return memory
}

export function saveRec(id: string, patch: Rec) {
  memory = { ...memory, [id]: { ...memory[id], ...patch } }
  persist()
}

/** 不带 ids 清空全部；带 ids 只清这些课时。 */
export function resetRecs(ids?: string[]) {
  if (!ids) {
    memory = {}
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    return
  }
  const next = { ...memory }
  for (const id of ids) delete next[id]
  memory = next
  persist()
}

/** 导出为 JSON 文本，用于换设备或清理浏览器数据前备份。 */
export function exportRecs(): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), records: memory }, null, 1)
}

/** 只校验、不写入。通过则返回可导入的记录数，否则抛出中文错误。 */
export function previewRecs(raw: string): number {
  if (new Blob([raw]).size > MAX_BACKUP_BYTES) throw new Error('备份文件超过 512 KB，不像是本教材的进度备份。')
  let data: unknown
  try {
    data = JSON.parse(raw, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw new Error('备份内容含有不允许的字段。')
      return v
    })
  } catch (e) {
    if (e instanceof Error && e.message.includes('不允许')) throw e
    throw new Error('无法读取 JSON，请检查文件是不是刚才导出的那份。')
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error('备份格式不对。')
  const b = data as Record<string, unknown>
  if (b.format !== FORMAT) throw new Error('这不是拾阶小学的学习进度备份。')
  if (b.version !== VERSION) throw new Error('备份版本与本教材不兼容。')
  for (const k of Object.keys(b)) {
    if (!['format', 'version', 'exportedAt', 'records'].includes(k)) throw new Error('备份里含有无法识别的字段：' + k)
  }
  if (typeof b.records !== 'object' || b.records === null || Array.isArray(b.records)) throw new Error('备份里没有学习进度记录。')
  const entries = Object.entries(b.records as Record<string, unknown>)
  if (entries.length === 0) throw new Error('备份里没有学习进度记录。')
  if (entries.length > MAX_RECORDS) throw new Error('备份里的记录太多，无法导入。')
  for (const [id, rec] of entries) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error('备份里有无法识别的课时编号：' + id.slice(0, 20))
    if (typeof rec !== 'object' || rec === null || Array.isArray(rec)) throw new Error(`记录 ${id} 的格式不对。`)
    for (const [k, v] of Object.entries(rec as Record<string, unknown>)) {
      if (k === 'hands' || k === 'done') {
        if (typeof v !== 'boolean') throw new Error(`记录 ${id} 的 ${k} 只能是 true 或 false。`)
      } else if (k === 'score') {
        if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > MAX_SCORE) throw new Error(`记录 ${id} 的 score 无效。`)
      } else throw new Error(`记录 ${id} 含有无法识别的字段：${k}`)
    }
  }
  return entries.length
}

/** 用备份内容替换本机全部进度。先调用 previewRecs 校验。 */
export function importRecs(raw: string): number {
  const count = previewRecs(raw)
  const data = JSON.parse(raw) as { records: Record<string, unknown> }
  memory = cleanAll(data.records)
  persist()
  return count
}
