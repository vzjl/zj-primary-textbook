import assert from 'node:assert/strict'
import { createFlow, chooseOption, summarize, buildLessonRecordInputs } from './src/quizFlow.ts'

// 1) 首次答对
{
  const flow = createFlow(2)
  const r1 = chooseOption(flow, 0, 1, 1)
  assert.equal(r1.outcome, 'first')
  assert.equal(r1.justSolved, true)
  assert.equal(r1.complete, false)
  const r2 = chooseOption(r1.flow, 1, 0, 2)
  assert.equal(r2.showHint, true)
  assert.equal(r2.justSolved, false)
  assert.equal(r2.summary.first, 1)
  const r3 = chooseOption(r2.flow, 1, 2, 2)
  assert.equal(r3.outcome, 'hinted')
  assert.equal(r3.complete, true)
  assert.equal(r3.summary.first, 1)
  assert.equal(r3.summary.hinted, 1)
  assert.equal(r3.summary.missed, 0)
}

// 2) 两次都错 → 揭示答案（missed）
{
  const flow = createFlow(1)
  const r1 = chooseOption(flow, 0, 0, 2)
  assert.equal(r1.showHint, true)
  const r2 = chooseOption(r1.flow, 0, 1, 2)
  assert.equal(r2.outcome, 'missed')
  assert.equal(r2.justSolved, true)
  assert.equal(r2.complete, true)
  assert.equal(r2.summary.missed, 1)
}

// 3) 已完成的题不再响应；重复点同一个错误选项不消耗第二次机会
{
  const flow = createFlow(1)
  const r1 = chooseOption(flow, 0, 0, 2)
  const again = chooseOption(r1.flow, 0, 0, 2)
  assert.equal(again.showHint, true)
  assert.equal(again.flow.items[0].wrong.length, 1)
  const r2 = chooseOption(again.flow, 0, 1, 2)
  const locked = chooseOption(r2.flow, 0, 0, 2)
  assert.equal(locked.justSolved, false)
  assert.equal(locked.outcome, undefined)
  assert.equal(summarize(locked.flow).missed, 1)
}

// 4) 提示后答对写入诊断层：correct=true + hinted=true，不按错误扣分；显式 tier 优先
{
  const lesson = {
    id: 'm01',
    subject: 'math',
    quiz: [
      { kpId: 'MA-NUM-001', tier: 'basic' },
      { kpId: 'MA-NUM-002', tier: 'transfer' },
    ],
  }
  const inputs = buildLessonRecordInputs(lesson, ['hinted', 'missed'], 'g2-t1', '2026-12-28')
  assert.equal(inputs.length, 2)
  assert.equal(inputs[0].correct, true)
  assert.equal(inputs[0].tags.hinted, true)
  assert.equal(inputs[0].difficulty, 'basic')
  assert.equal(inputs[1].correct, false)
  assert.equal(inputs[1].tags.hinted, false)
  assert.equal(inputs[1].difficulty, 'transfer')
  assert.equal(inputs[0].questionKey, 'm01-q0')
  // 旧内容未标注 tier 时才回退到位置规则
  const legacy = buildLessonRecordInputs(
    { id: 'c01', subject: 'chinese', quiz: [{ kpId: 'CN-FOU-001' }, { kpId: 'CN-FOU-002' }] },
    ['first', 'first'], 'g2-t1', '2026-12-28',
  )
  assert.equal(legacy[0].difficulty, 'basic')
  assert.equal(legacy[1].difficulty, 'variant')
}

console.log('test-quiz-flow: 全部通过')
