// Scripted playthrough of the real day168-laundry quest (content/quests/day168/laundry.yaml).
// Day 168, 昼, the coin laundry (Sun 16 May, a perfect washing day; all profiles): the winter 掛け布団 in the big machine's
// 布団コース (約八十分, 千四百円); asking whether it can be washed (typed); shopping at leisure and coming back whenever
// is the slip. Targets 連用中止形, 数量＋も, Nでも on nodes every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 168,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day168/laundry.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

const TARGETS = ['g-renyou-chuushi', 'g-ryou-mo', 'g-demo-rei']

const play = (p: Profile, ask: string, wait: number, again = 0) => {
  const r = new QuestRunner(quests[p], fresh())
  walk(r, ['open', 'futon', 'arrive', 'owner_hi'])
  expect(nodeOf(r)).toBe('ask_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('洗います')).toEqual({ correct: false })
  expect(r.submit(ask)).toEqual({ correct: true })
  walk(r, ['owner_tag', 'label', 'coins', 'owner_price', 'load', 'notice', 'owner_wait'])
  r.choose(wait)
  if (wait === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['back', 'next_person', 'mother', 'fluffy', 'owner_tip', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day168-laundry playthrough', () => {
  const asks = ['この掛け布団は洗えますか', 'ここで布団は洗えますか', '布団を洗いたいんですが、大丈夫ですか']
  for (const p of ALL_PROFILES)
    for (const wait of [0, 1])
      it(`${p}: wait ${wait}; typed ${asks[wait]}; all three targets, no flags`, () => {
        play(p, asks[wait] ?? asks[0]!, wait)
      })

  for (const again of [0, 1])
    it(`slip: coming back whenever gets a note, then two fixes (again ${again})`, () => {
      const opts = choiceOf(quests['f-m'], 'wait').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('気が向いたら')
      expect(choiceOf(quests['f-m'], 'again').options).toHaveLength(2)
      play('f-f', asks[2]!, 2, again)
    })

  it('targets on nodes every profile sees, with no variants', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string, string][] = [
      ['label', 'g-renyou-chuushi', '布団を丸め、'],
      ['load', 'g-renyou-chuushi', 'ひもで縛り、'],
      ['notice', 'g-renyou-chuushi', 'すぐに取り出し、'],
      ['coins', 'g-ryou-mo', '十四枚も要る'],
      ['owner_price', 'g-ryou-mo', '四千円もする'],
      ['owner_wait', 'g-ryou-mo', '八十分もある'],
      ['owner_wait', 'g-demo-rei', 'お茶でも'],
      ['close', 'g-demo-rei', 'パンでも'],
    ]
    for (const [id, g, phrase] of at) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        const l = lineOf(quests[p], id)
        expect(l.teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(l.text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
  })

  it('canon: the 布団コース price and time; the one big machine; no partner', () => {
    const q = quests['m-f']
    expect(lineOf(q, 'label').text.raw).toContain('約八十分　千四百円')
    expect(lineOf(q, 'arrive').text.raw).toContain('一台だけ')
    for (const p of ALL_PROFILES) for (const n of Object.values(quests[p].nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day168.yaml: station away coin-laundry 昼, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day168.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day168-laundry', location: 'station', away: 'coin-laundry', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
