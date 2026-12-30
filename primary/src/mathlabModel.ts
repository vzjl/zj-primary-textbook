/**
 * 数学实验室状态模型：已体验（操作完成）→ 已检测（独立答对）→ 已迁移（换情境仍能解释）。
 * 迁移状态先预留数据结构，本轮实验只产生 practiced / checked，后续实验可调用 markLabUnit(..., 'migrated')。
 */
export type LabLevel = 'practiced' | 'checked' | 'migrated'

export interface LabMeasures {
  zha: number
  bu: number
  jiao: number
}

export interface MathLabState {
  units: Record<string, LabLevel>
  measures: LabMeasures
}

const RANK: Record<LabLevel, number> = { practiced: 1, checked: 2, migrated: 3 }

export const LAB_LEVEL_NAME: Record<LabLevel, string> = {
  practiced: '已体验',
  checked: '已检测',
  migrated: '已迁移',
}

/** 只升不降：状态只会从 practiced → checked → migrated 推进。 */
export function mergeLabLevel(cur: LabLevel | undefined, next: LabLevel): LabLevel | null {
  if ((cur ? RANK[cur] : 0) >= RANK[next]) return null
  return next
}

/** 返回新状态；没有变化时返回 null（调用方可跳过写盘）。 */
export function markLabUnit(lab: MathLabState, unitId: string, next: LabLevel): MathLabState | null {
  const merged = mergeLabLevel(lab.units[unitId], next)
  if (!merged) return null
  return { ...lab, units: { ...lab.units, [unitId]: merged } }
}

export function labSummary(lab: MathLabState): { practiced: number; checked: number; migrated: number; completed: number; total: number } {
  let practiced = 0
  let checked = 0
  let migrated = 0
  for (const lv of Object.values(lab.units)) {
    if (lv === 'practiced') practiced++
    else if (lv === 'checked') checked++
    else if (lv === 'migrated') migrated++
  }
  // completed 指达到已检测及以上；已迁移也属于已检测后的更高状态
  return { practiced, checked, migrated, completed: checked + migrated, total: 8 }
}

/**
 * 独立检测的判定口径：只有第一次尝试就答对才算独立检测通过；
 * 第一次答错、看到提示后再答对，只算练习完成，不提升到 checked。
 */
export function isIndependentCorrect(attemptsBefore: number, correct: boolean): boolean {
  return attemptsBefore === 0 && correct
}

/**
 * 复习实验的独立检测：4 道题都做过首答，且每道题的首答选项都正确。
 * 首答错误后循环回来再选对，不改变首答记录，不能补成独立检测通过。
 */
export function isReviewIndependentPass(firstPicks: Record<number, number>, answers: number[], total: number): boolean {
  if (Object.keys(firstPicks).length < total) return false
  return answers.every((ans, i) => firstPicks[i] === ans)
}
