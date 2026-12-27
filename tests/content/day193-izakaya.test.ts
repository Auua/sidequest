// Scripted playthrough of the real day193-izakaya quest (content/quests/day193/izakaya.yaml) with QuestRunner.
// Day 193, 夜 at まるや (Thu 10 June; away izakaya; all profiles): 高橋さん's pep evening for 鈴木さん nine days before
// his exam; 鈴木さん drinks ウーロン茶; typed: the player's drink; 高橋さん's wrong-venue story and the 下見 advice.
// "If you fail, sit it again" is the slip. Targets g-gochuumon-wa and g-renyoukei-meishi on all-profile nodes with
// no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day193/izakaya.yaml', 'utf8')
const TARGETS = ['g-gochuumon-wa', 'g-renyoukei-meishi']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 193,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, cheer: 0 | 1 | 'slip', food: 0 | 1 | 2, a: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'seat', 'menu', 't_call', 'staff_order', 'suzuki_oolong', 't_order'])
  expect(nodeOf(r)).toBe('drink_q')
  for (const wrong of ['日本酒をお願いします', 'お願いします']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  expect(nodeOf(r)).toBe('c_food')
  r.choose(food)
  walk(r, ['staff_confirm', 'kanpai', 'suzuki_progress'])
  expect(nodeOf(r)).toBe('c_cheer')
  if (cheer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_cheer_again')
    r.choose(a)
  } else r.choose(cheer)
  walk(r, ['t_story', 't_advice', 'suzuki_venue', 't_sunday', 'staff_refill', 'suzuki_home', 't_bill'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day193-izakaya playthrough', () => {
  it.each([
    [0, 0, 0, 'ウーロン茶をお願いします'],
    [1, 1, 1, '生ビールで'],
    ['slip', 2, 0, 'ハイボールをお願いします'],
    ['slip', 0, 1, '鈴木さんと同じもので'],
  ] as const)('cheer %s, food %s, choices %s, typed %s: both targets taught, no flags', (cheer, food, a, typed) => {
    for (const q of quests) {
      const r = play(q, cheer, food, a, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-gochuumon-wa': ['seat', 'staff_order', 'staff_confirm'],
      'g-renyoukei-meishi': ['suzuki_oolong', 't_story', 'staff_refill', 'suzuki_home'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('slip: talking about failing gets a note, then only the two apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_cheer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_cheer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
