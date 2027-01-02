// Scripted playthrough of the real day123-april-fool quest (content/quests/day123/april-fool.yaml).
// Day 123, 昼 at the office (Thu 1 Apr; all profiles): April Fool's jokes on the team chat; 藤井さん takes them seriously
// and the player explains. わけがない／わけはない and ふりをする taught on every path. Laughing at her is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day123/april-fool.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 123,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day123-april-fool playthrough', () => {
  it.each([0, 1] as const)('pick %i everywhere: both targets taught, no flags', (pick) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'chat_nakamura', 'look', 'think_buchou', 'suzuki_fake', 'chat_takahashi', 'taka_furi', 'chat_suzuki', 'think_suzuki', 'fujii_worry'])
      expect(nodeOf(r)).toBe('explain')
      r.choose(pick)
      walk(r, ['fujii_relief', 'buchou_furi', 'nakamura_gozen'])
      r.choose(pick)
      walk(r, ['chat_fujii', 'suzuki_walk', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-wake-ga-nai', 'g-furi-wo-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: laughing at her gets a note, then only the two kind explanations', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'explain').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('本気にしたの')
      const r = start(q, 'explain')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['explain_slip'])
      expect(nodeOf(r)).toBe('explain_again')
      expect(choiceOf(q, 'explain_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'explain_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('fujii_relief')
      }
    }
  })

  it('targets in the text', () => {
    expect(lineOf(other, 'think_buchou').text.raw).toContain('部長が、一か月も海外に行くわけがない')
    expect(lineOf(other, 'think_suzuki').text.raw).toContain('鈴木さんが宝くじに当たるわけはない')
    expect(lineOf(other, 'suzuki_walk').text.raw).toContain('来られるわけがない')
    expect(lineOf(other, 'suzuki_fake').text.raw).toContain('驚いたふりをした')
    expect(lineOf(other, 'taka_furi').text.raw).toContain('知らないふりをして乗ってくれた')
    expect(lineOf(other, 'buchou_furi').text.raw).toContain('見ていないふりをしておこう')
    expect(lineOf(other, 'chat_nakamura').style).toBe('document')
    expect(lineOf(other, 'chat_fujii').text.raw).toContain('仙台から、歩いて来ました')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day123.yaml: office 昼, second slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day123.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day123-april-fool', location: 'office', time: '昼' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
