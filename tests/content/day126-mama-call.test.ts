// Scripted playthrough of the real day126-mama-call quest (content/quests/day126/mama-call.yaml).
// Day 126, 夜 at home (Sun 4 Apr; all profiles): 母 about next weekend — the 十九時 新幹線 (typed: arriving before 十一時),
// the jacket, the outfit (variants), the message (別れないで is the slip), the お守り. Target だけど on every path;
// V辞書形まで and 場合は review. No flags.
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 126,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day126/mama-call.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
}, 60000)

describe('day126-mama-call playthrough', () => {
  it.each([
    [0, '十一時前に着く'],
    [1, 'うん、夜の十一時ごろ'],
  ] as const)('pick %i, typed %s; no flags; だけど, まで, 場合は taught', (pick, time) => {
    for (const q of [quest, male]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['ring'])
      r.choose(pick)
      walk(r, ['mama_open', 'booked'])
      expect(nodeOf(r)).toBe('time_q')
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('十時')).toEqual({ correct: false })
      expect(r.submit(time)).toEqual({ correct: true })
      walk(r, ['mama_late', 'mama_delay', 'mama_weather', 'mama_dress', 'mama_speech', 'nervous', 'mama_too', 'mama_read'])
      r.choose(pick)
      walk(r, ['mama_good', 'mama_omamori'])
      r.choose(pick)
      walk(r, ['mama_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-dakedo', 'g-made-madeni', 'g-baai-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: 別れないで in the message gets a note, then only the two good lines', () => {
    for (const q of [quest, male]) {
      const opts = choiceOf(q, 'draft').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('別れないで')
      const r = new QuestRunner({ ...q, start: 'draft' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['draft_slip'])
      expect(nodeOf(r)).toBe('draft_again')
      expect(choiceOf(q, 'draft_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = new QuestRunner({ ...q, start: 'draft_again' }, fresh())
        s.choose(i)
        expect(nodeOf(s)).toBe('mama_good')
      }
    }
  })

  it('targets, variants and canon in the text', () => {
    expect(lineOf(quest, 'mama_weather').text.raw).toContain('晴れ。だけど、朝はまだ冷える')
    expect(lineOf(quest, 'nervous').text.raw).toContain('だけど、スピーチがまだ不安')
    expect(lineOf(quest, 'mama_too').text.raw).toContain('だけど、美咲ちゃんは')
    expect(lineOf(quest, 'mama_late').text.raw).toContain('着くまで')
    expect(lineOf(quest, 'mama_delay').text.raw).toContain('遅れる場合は')
    expect(lineOf(quest, 'booked').text.raw).toContain('夜七時の新幹線')
    expect(lineOf(quest, 'mama_dress').text.raw).toContain('ドレス')
    expect(lineOf(male, 'mama_dress').text.raw).toContain('スーツ')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day126.yaml: home 夜 before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day126.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day126-mama-call', location: 'home', time: '夜' })
    expect(day.slots[3]).toMatchObject({ review: true })
  })
})
