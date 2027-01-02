// Scripted playthrough of the real day172-celebrate quest (content/quests/day172/celebrate.yaml) with QuestRunner.
// Day 172, 夜 at home (Thu 20 May; all profiles): the umbrella collected at the station, two cakes from the 駅前のパン屋,
// barley tea with 藤井さん after the demo. The slip: agreeing with her self-criticism. f-m: ハルト's LINE replaces
// 鈴木さん's on the phone node. Day 172's targets repeated on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day172/celebrate.yaml', 'utf8')
const TARGETS = ['g-to-sureba', 'g-tsumari-to-iu-koto', 'g-ta-ue-de']
const quests = {} as Record<Profile, CompiledQuest>
const fresh = (): StoryState => ({
  day: 172,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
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

const play = (q: CompiledQuest, a: 0 | 1, modest: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'kasa', 'bakery'])
  r.choose(a)
  walk(r, ['baker'])
  r.choose(a)
  walk(r, ['home'])
  r.choose(a)
  walk(r, ['fujii_relief', 'fujii_sureba'])
  r.choose(a)
  walk(r, ['fujii_tsumari', 'fujii_modest'])
  expect(nodeOf(r)).toBe('c_modest')
  if (modest === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_modest_again')
    r.choose(a)
  } else r.choose(modest)
  walk(r, ['fujii_mori', 'fujii_ue', 'phone', 'tape', 'fujii_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day172-celebrate playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, modest %s: all targets taught in every profile, no flags', (a, modest) => {
    for (const p of ALL_PROFILES) {
      const r = play(quests[p], a, modest)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday, p).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines with no variants; only the phone node has an f-m variant', () => {
    const where: Record<string, string> = { 'g-to-sureba': 'fujii_sureba', 'g-tsumari-to-iu-koto': 'fujii_tsumari', 'g-ta-ue-de': 'fujii_ue' }
    for (const [g, id] of Object.entries(where))
      for (const p of ALL_PROFILES) expect(teachIds(quests[p], id), `${p} ${id}`).toContain(`grammar:${g}`)
    expect(SRC.match(/^ +variants:/gm)).toHaveLength(1)
    expect(teachIds(quests['f-m'], 'phone')).toEqual([])
  })

  it('f-m gets ハルト on the phone; other profiles get 鈴木さん and no partner anywhere', () => {
    for (const p of ALL_PROFILES) {
      const text = lineOf(quests[p], 'phone').text.raw
      if (p === 'f-m') expect(text).toContain('ハルト')
      else {
        expect(text).toContain('鈴木さん')
        for (const n of Object.values(quests[p].nodes)) {
          if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
          if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, p).not.toMatch(/ハルト|ユイ/)
        }
      }
    }
  })

  it('slip: agreeing with her gets a note, then only the two reassurances', () => {
    const opts = choiceOf(quests['f-m'], 'c_modest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(quests['f-m'], 'c_modest_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
