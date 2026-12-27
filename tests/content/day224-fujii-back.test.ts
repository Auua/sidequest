// Scripted playthrough of the real day224-fujii-back quest (content/quests/day224/fujii-back.yaml) with QuestRunner.
// Day 224, 夕方 (Sun 11 July; all profiles): 藤井さん back from 仙台 a little after 五時, earlier than she said, with
// 笹かまぼこ; refusing the お土産 flatly is the slip; the first tomato turning red. Targets g-hazu-ga-nai, g-nazenara
// and g-no-darou-ka on nodes with no variant. fujii +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day224/fujii-back.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 224,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-hazu-ga-nai', 'grammar:g-nazenara', 'grammar:g-no-darou-ka']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, gift: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_red', 'n_knock', 'f_back'])
  r.choose(a)
  walk(r, ['f_why', 'f_why2', 'f_birthday'])
  r.choose(a)
  walk(r, ['f_gift'])
  expect(nodeOf(r)).toBe('c_gift')
  if (gift === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_gift_slip'])
    expect(nodeOf(r)).toBe('c_gift_again')
    r.choose(a)
  } else r.choose(gift)
  walk(r, ['f_thanks', 'n_pots', 'f_red'])
  r.choose(a)
  walk(r, ['f_count'])
  r.choose(a)
  walk(r, ['f_promise', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day224-fujii-back playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, gift %s: all targets taught; fujii +1; no flags', (a, gift) => {
    for (const q of quests) {
      const r = play(q, a, gift)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('she is back around five, earlier than the Sunday night she said; 笹かまぼこ; one tomato red', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_knock')).toContain('五時')
    expect(textOf(q, 'f_back')).toContain('日曜の夜に帰るはずだった')
    expect(textOf(q, 'f_gift')).toContain('笹かまぼこ')
    expect(textOf(q, 'f_red')).toContain('赤く')
    expect(textOf(q, 'open')).toContain('たっぷり')
  })

  it('the slip: turning the お土産 down flatly; c_gift_again offers only accepting it', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_gift').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('持って帰って')
    const again = choiceOf(q, 'c_gift_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('ありがとう')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-hazu-ga-nai': ['f_back', 'f_red'],
      'g-nazenara': ['f_why'],
      'g-no-darou-ka': ['close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day224.yaml: the fujii-back slot is the first, at home at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day224.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day224-fujii-back', location: 'home', time: '夕方' })
  })
})
