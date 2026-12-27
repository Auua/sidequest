// Scripted playthrough of the real day227-tourists quest (content/quests/day227/tourists.yaml) with QuestRunner.
// Day 227, 夕方 六時 at the town station (Wed 14 July; all profiles): a mother and daughter from バンクーバー ask where
// the 花火大会 venue is (河川敷), which exit (typed: 東口) and the way back to 中央駅 (二番線). Taking the mother's phone
// is the slip. Targets g-doko-desuka, g-basho-desu and g-okuni-wa-dochira on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day227/tourists.yaml', 'utf8')
const TARGETS = ['g-doko-desuka', 'g-basho-desu', 'g-okuni-wa-dochira']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 227,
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

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, help: 0 | 1 | 'slip', typed: string, a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'tourist_ask'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_help'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(a)
  } else r.choose(help)
  walk(r, ['poster', 'p_venue', 'tourist_kasen', 'tourist_read'])
  expect(nodeOf(r)).toBe('q_exit')
  for (const w of ['北口です', '南口', '河川敷です', 'はい']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['p_east', 'tourist_day'])
  r.choose(a)
  walk(r, ['tourist_crowd', 'okuni_line', 'tourist_country', 'tourist_shusshin'])
  r.choose(a)
  walk(r, ['tourist_hotel', 'p_platform', 'tourist_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day227-tourists playthrough', () => {
  it.each([
    [0, '東口', 0],
    [1, '東口から出てください', 1],
    ['slip', 'ひがしぐちです', 0],
    ['slip', '東口から歩いて十分ぐらいです', 1],
  ] as const)('help %s, typed %s: all targets taught; no flags', (help, typed, a) => {
    for (const q of quests) {
      const r = play(q, help, typed, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the slip: taking her phone; c_help_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('貸してください')
    const again = choiceOf(q, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the poster agrees with the news (24 July, 七時半, 八千発, 河川敷, 東口) and 中央駅 is 二番線', () => {
    const q = quests[0]!
    const poster = textOf(q, 'poster')
    for (const w of ['七月二十四日（土）', '七時半', '八千発', '河川敷', '東口', '五時から夜十時']) expect(poster).toContain(w)
    expect(textOf(q, 'p_platform')).toContain('中央駅方面は、二番線です')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-doko-desuka': ['tourist_ask', 'tourist_read', 'tourist_hotel'],
      'g-basho-desu': ['p_venue', 'p_east', 'p_platform'],
      'g-okuni-wa-dochira': ['okuni_line', 'tourist_shusshin'],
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
    expect(SRC).not.toContain('variants:')
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day227.yaml: the station slot at 夕方, after the proposal, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day227.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day227-tourists', location: 'station', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
