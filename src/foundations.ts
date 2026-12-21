import type {Lesson} from './foundations/types'
import {beginner} from './foundations/beginner.ts'
import {foundation} from './foundations/foundation.ts'
import {intermediate} from './foundations/intermediate.ts'
import {advanced} from './foundations/advanced.ts'
import {challenge} from './foundations/challenge.ts'

// 各阶段数据共用原有课程 ID，进度和备份仍按这些 ID 读取。
export const foundations: Record<string, Lesson> = {
 ...beginner,
 ...foundation,
 ...intermediate,
 ...advanced,
 ...challenge,
}
