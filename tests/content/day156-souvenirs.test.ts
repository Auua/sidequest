// Scripted playthrough of the real day156-souvenirs quest (content/quests/day156/souvenirs.yaml).
// Day 156, 昼 at グリーンハイツ (Tue 4 May, みどりの日; all profiles): 母's お饅頭 for 佐藤さん (美和さん there), the watering,
// 母の日, tomorrow's 柏餅; rice crackers for 藤井さん (slip: asking to come in), her mother's ずんだ餅.
// Targets: g-gyouji-ni, g-okage-de, g-hodo-wa-nai on variant-free nodes.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'input' && n?.type !== 'choice') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const teachOf = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 156,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day156/souvenirs.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const play = (q: CompiledQuest, c: number, give2: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'miwa_door', 'sato_hello'])
  r.choose(c)
  walk(r, ['sato_thanks'])
  r.choose(c)
  walk(r, ['sato_water', 'miwa_home'])
  r.choose(c)
  walk(r, ['sato_home'])
  expect(nodeOf(r)).toBe('sato_mother')
  r.choose(c)
  walk(r, ['miwa_flowers', 'sato_tomorrow', 'fujii_go', 'fujii_door'])
  expect(nodeOf(r)).toBe('give2')
  r.choose(give2)
  if (give2 === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('fujii_again')
    r.choose(c)
  }
  walk(r, ['fujii_gift', 'fujii_okage', 'fujii_home'])
  r.choose(c)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day156-souvenirs playthrough', () => {
  it('every profile, every option: the end; no flags; all three targets taught', () => {
    for (const p of ALL_PROFILES) {
      for (const c of [0, 1]) {
        for (const g of [0, 1, 2]) {
          const r = play(profiles[p]!, c, g)
          expect(r.state.flags).toEqual({})
          for (const t of ['g-gyouji-ni', 'g-okage-de', 'g-hodo-wa-nai']) expect(r.state.taughtToday).toContain(`grammar:${t}`)
        }
      }
    }
  })

  it('slip: asking to come in; afterwards only the two short visits', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'give2').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('上がってもいい')
      const again = choiceOf(q, 'fujii_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'fujii_gift' && !o.etiquette && !o.text.raw.includes('上がって'))).toBe(true)
    }
  })

  it('targets on nodes every profile sees, with the same text; no variants; no ハルト', () => {
    const targets: [string, string, RegExp][] = [
      ['sato_thanks', 'g-gyouji-ni', /お土産にお饅頭をいただいて/],
      ['sato_mother', 'g-gyouji-ni', /母の日に、お母様に何かあげるの/],
      ['miwa_flowers', 'g-gyouji-ni', /母の日に、あそこで母に鉢植えを買う/],
      ['fujii_gift', 'g-gyouji-ni', /お礼にって/],
      ['sato_water', 'g-okage-de', /聞いてくれたおかげで/],
      ['fujii_okage', 'g-okage-de', /さんのおかげで/],
      ['sato_home', 'g-hodo-wa-nai', /自分の家ほど落ち着く所はない/],
      ['fujii_home', 'g-hodo-wa-nai', /ずんだ餅ほどおいしいものはない/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, g, re] of targets) {
        expect(teachOf(q, id), `${p} ${id}`).toContain(`grammar:${g}`)
        expect(textOf(q, id), `${p} ${id}`).toMatch(re)
        expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
      }
      expect(JSON.stringify(q.nodes)).not.toContain('ハルト')
    }
    expect(SRC).not.toContain('variants:')
  })

  it('tomorrow: 佐藤さん will LINE the time (the 十時 LINE is day 157); no time given here', () => {
    const t = textOf(profiles['f-m']!, 'sato_tomorrow')
    expect(t).toContain('あとでLINEする')
    expect(t).not.toMatch(/三時|十時/)
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(profiles['f-m']!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day156.yaml: home 昼, the first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day156.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day156-souvenirs', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
