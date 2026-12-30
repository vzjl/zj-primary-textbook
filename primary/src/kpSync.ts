import lessonsKpJson from './content/grades/g2-t1/diagnosis/lessons-kp.json' with { type: 'json' }

const mappedKps = new Set<string>([
  ...Object.values((lessonsKpJson as { chinese: Record<string, string[]> }).chinese).flat(),
  ...Object.values((lessonsKpJson as { math: Record<string, string[]> }).math).flat(),
])

/** 该知识点是否映射到当前教材的任一课时；未映射的（补齐/衔接/二下）不进入教材同步掌握度。 */
export function kpInLessons(kpId: string): boolean {
  return mappedKps.has(kpId)
}
