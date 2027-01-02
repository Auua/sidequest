// Scripted playthrough of the real day105-white-day quest (content/quests/day105/white-day.yaml) with QuestRunner.
// Day 105, 昼 at 中央公園 (Sun 14 Mar, White Day; f-m only): ハルト's handmade cookies, the 三倍返し joke is the slip,
// the typed taste answer (a "slightly burnt" reply branches), their own 花見 by day (no date fixed). さえ〜ば taught.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day105/white-day.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 105,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (taste: string, middle: string, pick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['arrive', 'h_news'])
  r.choose(pick)
  walk(r, ['h_bench', 'bag', 'h_gift', 'open', 'h_made', 'h_mom', 'h_sae'])
  r.choose(pick)
  walk(r, ['eat'])
  expect(nodeOf(r)).toBe('h_eat')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(taste)).toEqual({ correct: true })
  walk(r, [middle, 'h_hanami'])
  r.choose(pick)
  walk(r, ['h_bento'])
  r.choose(pick)
  walk(r, ['h_promise', 'walk', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day105-white-day playthrough', () => {
  it.each([
    ['おいしい', 'h_relief', 0],
    ['さくさくしておいしい', 'h_relief', 1],
    ['ちょっと焦げてるけどおいしい', 'h_relief', 0],
    ['ちょっと苦い', 'h_honest', 1],
  ])('taste %s → %s; partner +1, no flags, さえ〜ば and たら taught', (taste, middle, pick) => {
    const r = play(taste, middle, pick)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-sae-ba', 'g-tara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: the 三倍返し joke gets a note, then only the two thanks', () => {
    const opts = choiceOf('react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('三倍返し')
    const r = start('react')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    expect(choiceOf('react_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start('react_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('eat')
    }
  })

  it('typed taste: wrong or empty answers are rejected', () => {
    for (const bad of ['うん', 'まずい', 'まあまあ', 'ありがとう']) expect(start('h_eat').submit(bad), bad).toEqual({ correct: false })
  })

  it('canon: the cookies are handmade, his mother helped, the 花見 has no fixed date', () => {
    expect(lineOf('h_made').text.raw).toContain('手作り')
    expect(lineOf('h_mom').text.raw).toContain('母さん')
    expect(lineOf('h_sae').text.raw).toContain('作りさえすれば')
    expect(lineOf('h_hanami').text.raw).toContain('天気さえよければ')
    expect(choiceOf('company').text?.raw).toContain('まだ決まりではない')
    expect(lineOf('h_promise').text.raw).toContain('天気を見て決めよう')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day105.yaml: the park scene is the first slot, away from the station at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day105.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day105-white-day', location: 'station', away: 'park', time: '昼' })
  })
})
