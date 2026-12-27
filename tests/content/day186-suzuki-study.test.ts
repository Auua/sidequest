// Scripted playthrough of the real day186-suzuki-study quest (content/quests/day186/suzuki-study.yaml).
// Day 186, 昼 at the office (Thu 3 June; all profiles): 鈴木さん's last sixteen days to the exam (typed: 十六日; 十五日／
// 十七日 branch to the counting line); a chapter a day from security, cards on the train, no new questions the day
// before. Offering 高橋さん's time is the slip. Targets g-tara-ii-desuka and g-you-ni-mokuteki on all-profile nodes with
// no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day186/suzuki-study.yaml', 'utf8')
const TARGETS = ['g-tara-ii-desuka', 'g-you-ni-mokuteki']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 186,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, typed: string, counted: boolean, advice: 0 | 1 | 'slip', cheer: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_hi'])
  expect(nodeOf(r)).toBe('days_q')
  expect(r.submit('十四日')).toEqual({ correct: false })
  expect(r.submit('十九日')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (counted) walk(r, ['suzuki_count'])
  walk(r, ['suzuki_16'])
  expect(nodeOf(r)).toBe('c_advice')
  if (advice === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_advice_again')
    r.choose(cheer)
  } else r.choose(advice)
  walk(r, ['takahashi_join', 'suzuki_where', 'takahashi_first', 'plan', 'suzuki_cards', 'takahashi_eve', 'suzuki_eve'])
  r.choose(cheer)
  walk(r, ['suzuki_close', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day186-suzuki-study playthrough', () => {
  it.each([
    ['十六日', false, 0, 0],
    ['あと16日です', false, 1, 1],
    ['じゅうごにち', true, 'slip', 0],
    ['二週間と二日', false, 'slip', 1],
    ['十七日です', true, 0, 1],
  ] as const)('typed %s (branch %s), advice %s, cheer %s: targets taught, no flags', (typed, counted, advice, cheer) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, typed, counted, advice, cheer)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-tara-ii-desuka': ['suzuki_16', 'suzuki_where', 'suzuki_eve'],
      'g-you-ni-mokuteki': ['suzuki_cards', 'takahashi_eve', 'suzuki_eve', 'close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: offering 高橋さん\'s time gets a note, then only the two ideas of her own', () => {
    const opts = choiceOf(fm, 'c_advice').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_advice_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
