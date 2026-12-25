// Scripted playthrough of the real day134-health-results quest (content/quests/day134/health-results.yaml) with QuestRunner.
// Day 134, 昼 at the office (Mon 12 Apr, all profiles): the health-check 速報 (視力 C), 鈴木さん's breakfast note (grabbing
// his sheet is the slip), 藤井さん's vegetables, the typed plan (目を休めるようにします; branches: 眼科／眼鏡, 再検査).
// Targets g-ni-shitagatte and g-nai-to-end on every path. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day134/health-results.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 134,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, slip: boolean, plan: string, after: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'hand', 'sheet', 'comment', 'think', 'suzuki_sigh'])
  expect(nodeOf(r)).toBe('ask')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ask_slip'])
    expect(nodeOf(r)).toBe('ask_again')
    r.choose(1)
  } else r.choose(0)
  walk(r, ['s_result', 'n_breakfast', 's_resolve', 'n_stairs', 's_stairs', 'fujii', 's_you'])
  expect(nodeOf(r)).toBe('tell')
  r.choose(slip ? 1 : 0)
  walk(r, ['n_age'])
  expect(nodeOf(r)).toBe('plan')
  expect(r.submit('わかりました')).toEqual({ correct: false })
  expect(r.submit(plan)).toEqual({ correct: true })
  walk(r, [after, 'bucho', 'suzuki_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day134-health-results playthrough', () => {
  it.each([
    [false, '一時間に一回、目を休めるようにします', 'n_ok'],
    [true, '遠くを見るようにします', 'n_ok'],
    [false, '眼科に行ってみます', 'b_eye'],
    [true, '半年後に再検査を受けます', 'b_recheck'],
  ])('slip %s, plan %s → %s; targets taught, no flags', (slip, plan, after) => {
    for (const q of [fm, mm]) {
      const r = play(q, slip, plan, after)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-ni-shitagatte', 'g-nai-to-end', 'g-hazu-desu', 'g-you-ni-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: reaching for his sheet gets a note, then only the two kind questions', () => {
    const opts = choiceOf(fm, 'ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('見せて')
    const again = choiceOf(fm, 'ask_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('見せて')
  })

  it('targets on lines every profile sees; male variant in the casual reply', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 'sheet').text.raw).toContain('医師の指示にしたがって')
      expect(lineOf(q, 'n_age').text.raw).toContain('年をとるにしたがって')
      expect(lineOf(q, 'n_breakfast').text.raw).toContain('食べないと')
    }
    expect(choiceOf(fm, 'tell').options[0]?.text.raw).toContain('私')
    expect(choiceOf(mm, 'tell').options[0]?.text.raw).toContain('僕')
  })
})
