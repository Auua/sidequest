// Scripted playthrough of the real day210-half-year quest (content/quests/day210/half-year.yaml) with QuestRunner.
// Day 210, 昼 at home (Sun 27 June; all profiles): the half-year diary (January–June, plain written form) and three
// goals for the second half. Taking the 古紙 down on a Sunday is the slip (資源ゴミ: first and third Wednesday).
// Targets g-to-iu-koto-da and g-no-dewa-nai-darou on all-profile nodes with no variants; the only variants are the
// f-m ハルト lines (page_feb, page_june). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day210/half-year.yaml', 'utf8')
const TARGETS = ['g-to-iu-koto-da', 'g-no-dewa-nai-darou']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 210,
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && typeof n.text === 'string' ? n.text : JSON.stringify(n)
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, papers: 0 | 1 | 'slip', goal: 0 | 1 | 2) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_desk'])
  if (papers === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('papers_again')
    r.choose(0)
  } else r.choose(papers)
  walk(r, ['tea', 'page_jan', 'page_feb', 'page_spring', 'page_half', 'n_techo', 'page_techo', 'page_june', 'page_week', 'page_hope'])
  r.choose(goal)
  walk(r, ['page_goal', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day210-half-year playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 2],
  ] as const)('papers %s, goal %s: both targets taught, no flags', (papers, goal) => {
    for (const q of quests) {
      const r = play(q, papers, goal)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-to-iu-koto-da': ['page_half', 'page_techo'],
      'g-no-dewa-nai-darou': ['page_techo', 'page_hope'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('ハルト appears only in f-m; others went to 月見寺 with 藤井さん', () => {
    quests.forEach((q, i) => {
      const all = Object.keys(q.nodes).map((id) => textOf(q, id)).join('\n')
      expect(all.includes('ハルト'), PROFILES[i]).toBe(PROFILES[i] === 'f-m')
      expect(textOf(q, 'page_june').includes('藤井さんと'), PROFILES[i]).toBe(PROFILES[i] !== 'f-m')
    })
  })

  it('slip: taking the paper down on a Sunday gets a note, then only the two kind options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_papers').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'papers_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day210.yaml: half-year is the first slot, home 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day210.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day210-half-year', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
