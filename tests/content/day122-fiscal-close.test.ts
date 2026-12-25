// Scripted playthrough of the real day122-fiscal-close quest (content/quests/day122/fiscal-close.yaml).
// Day 122, 夕方 at the office (Wed 31 Mar; all profiles): the last day of the fiscal year, 部長's short talk, the road
// works end. そのため（に） and わけだ taught on every path. Taking the credit alone is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day122/fiscal-close.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 122,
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

describe('day122-fiscal-close playthrough', () => {
  it.each([0, 1] as const)('pick %i everywhere: both targets taught, no flags', (pick) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'gather', 'buchou_numbers', 'buchou_seat', 'nakamura_desk', 'buchou_mori'])
      expect(nodeOf(r)).toBe('react')
      r.choose(pick)
      walk(r, ['buchou_wake'])
      r.choose(pick)
      walk(r, ['buchou_answer', 'buchou_suzuki', 'suzuki_year', 'buchou_end'])
      r.choose(pick)
      walk(r, ['after', 'suzuki_road'])
      r.choose(pick)
      walk(r, ['road_think', 'nakamura_tomorrow', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-sono-tame-ni', 'g-wake-da']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: taking the credit alone gets a note, then only the two team answers', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'react').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('私が作りました')
      const r = start(q, 'react')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['react_slip'])
      expect(nodeOf(r)).toBe('react_again')
      expect(choiceOf(q, 'react_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'react_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('buchou_wake')
      }
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(other, 'buchou_seat').text.raw).toContain('新しい人が二人来る。そのため、席を一つ増やした')
    expect(lineOf(other, 'buchou_mori').text.raw).toContain('そのために、来年度は、大川商事から追加の仕事が来る可能性がある')
    expect(lineOf(other, 'buchou_answer').text.raw).toContain('そのために')
    expect(lineOf(other, 'buchou_wake').text.raw).toContain('評価されるわけだ')
    expect(lineOf(other, 'buchou_suzuki').text.raw).toContain('ちょうど一年になるわけだ')
    expect(lineOf(other, 'road_think').text.raw).toMatch(/八時五分発.*八時十分発.*わけだ/)
    expect(lineOf(other, 'buchou_end').text.raw).toContain('十時から、会議室で入社式')
    expect(lineOf(other, 'suzuki_road').text.raw).toContain('工事も、今日で終わり')
    expect(lineOf(other, 'nakamura_tomorrow').text.raw).toContain('九時にエレベーターの前')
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

  it('day122.yaml: office 夕方, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day122.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day122-fiscal-close', location: 'office', time: '夕方' })
  })
})
