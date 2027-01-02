// Scripted playthrough of the real day205-fujii-review quest (content/quests/day205/fujii-review.yaml) with QuestRunner.
// Day 205, 夕方 at the office (Tue 22 June; all profiles): 部長 asks the player, as 藤井さん's 指導係, for her view of
// 藤井さん's three months (試用期間 ends 30 June); a good point and one thing to grow (not tracked); talking about her
// personality is the slip; the result comes after 30 June (no result this week). Targets g-ni-shite-mo, g-no-deshou-ka,
// g-te-sumu on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day205/fujii-review.yaml', 'utf8')
const TARGETS = ['g-ni-shite-mo', 'g-no-deshou-ka', 'g-te-sumu']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 205,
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

const play = (q: CompiledQuest, good: 0 | 1, grow: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_bye', 'buchou_call', 'buchou_ask', 'n_ask', 'buchou_why'])
  expect(nodeOf(r)).toBe('c_good')
  r.choose(good)
  walk(r, ['buchou_good', 'buchou_mistake', 'buchou_warning', 'buchou_grow'])
  expect(nodeOf(r)).toBe('c_grow')
  if (grow === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_grow'])
    expect(nodeOf(r)).toBe('c_grow_again')
    r.choose(again)
  } else r.choose(grow)
  walk(r, ['buchou_grow_ok', 'n_ask2', 'buchou_result', 'buchou_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day205-fujii-review playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 0],
    [0, 'slip', 0],
    [1, 'slip', 1],
  ] as const)('good %s, grow %s, again %s: all targets taught, no flags', (good, grow, again) => {
    for (const q of quests) {
      const r = play(q, good, grow, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-ni-shite-mo': ['buchou_mistake', 'buchou_result'],
      'g-no-deshou-ka': ['n_ask', 'n_ask2'],
      'g-te-sumu': ['buchou_warning'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('no result this week: the decision comes after 30 June', () => {
    expect(SRC).toContain('三十日が過ぎてから、人事と話して決める。')
    for (const w of ['合格', '不合格', '本配属が決まった', '本配属が決まり']) expect(SRC.split('\nnodes:')[1]!.includes(w), w).toBe(false)
  })

  it('slip: talking about her personality gets a note, then only the two work points', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_grow').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_grow_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_good').options) expect(o.etiquette).toBeUndefined()
  })

  it('day205.yaml: fujii-review is the office 夕方 slot after the train, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day205.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day205-fujii-review', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
