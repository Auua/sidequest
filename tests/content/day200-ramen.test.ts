// Scripted playthrough of the real day200-ramen quest (content/quests/day200/ramen.yaml) with QuestRunner.
// Day 200, 夜 at the ramen shop near the office (Thu 17 June; all profiles): the day after the blame; the player treats
// 藤井さん; brushing yesterday off is the slip. Typed: the order (any item on the machine). 藤井さん's father in 仙台 and
// 醤油. g-chuu-juu (target) on two all-profile nodes without variants; g-particle-no repeats. fujii +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day200/ramen.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-chuu-juu': ['n_suzuki', 'n_day'],
  'g-particle-no': ['f_dad', 'f_gift'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 200,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, pay: 0 | 1 | 'slip', typed: string, listen: 0 | 1, dad: 0 | 1, gift: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_meet', 'n_suzuki', 'machine'])
  expect(nodeOf(r)).toBe('c_pay')
  if (pay === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_pay'])
    expect(nodeOf(r)).toBe('c_pay_again')
    r.choose(1)
  } else r.choose(pay)
  walk(r, ['f_accept'])
  expect(nodeOf(r)).toBe('order')
  for (const wrong of ['塩ラーメン', '辛味噌ラーメン', 'はい']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['f_order', 'n_day', 'f_sad'])
  r.choose(listen)
  walk(r, ['f_better', 'n_bowls', 'f_dad'])
  r.choose(dad)
  walk(r, ['f_salt', 'f_gift'])
  r.choose(gift)
  walk(r, ['f_fine', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day200-ramen playthrough', () => {
  it.each([
    [0, '醤油ラーメンにする', 0, 0, 0],
    [1, '冷やし中華にしようかな', 1, 1, 1],
    ['slip', 'みそらーめんのおおもり', 0, 1, 0],
    ['slip', '餃子とつけ麺', 1, 0, 1],
  ] as const)('pay %s, typed %s: targets taught, fujii +1, no flags', (pay, typed, listen, dad, gift) => {
    for (const q of quests) {
      const r = play(q, pay, typed, listen, dad, gift)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes without variants', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${g} on ${id}`).toContain(`grammar:${g}`)
    const raw = SRC.split('\n')
    for (const id of Object.values(TARGETS).flat()) {
      const start = raw.findIndex((l) => l === `  ${id}:`)
      const end = raw.findIndex((l, i) => i > start && /^ {2}\S/.test(l))
      expect(raw.slice(start, end).some((l) => l.includes('variants:')), id).toBe(false)
    }
  })

  it('male players say 僕 in the plain options; female players 私', () => {
    PROFILES.forEach((p, i) => {
      const texts = ['c_pay', 'c_pay_again', 'c_gift'].flatMap((id) => choiceOf(quests[i]!, id).options.map((o) => o.text.raw))
      const male = p.startsWith('m')
      expect(texts.some((t) => t.includes('僕'))).toBe(male)
      expect(texts.some((t) => t.includes('私'))).toBe(!male)
    })
  })

  it('the slip gets a note, then only the two apologies', () => {
    for (const q of quests) {
      const opts = choiceOf(q, 'c_pay').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.etiquette).toBeDefined()
      const again = choiceOf(q, 'c_pay_again').options
      expect(again).toHaveLength(2)
      for (const o of again) expect(o.etiquette).toBeUndefined()
    }
  })
})
