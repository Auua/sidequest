// Scripted playthrough of the real day104-cafe-date quest (content/quests/day104/cafe-date.yaml) with QuestRunner.
// Day 104, 昼 at 駅前のカフェ (Sat 13 Mar, f-m only): the new timetable makes ハルト late; 別に〜ない (別に怒ってない,
// 別に期待してない, 別に何も隠してない); 田中先輩 moves to 横浜 today; leaving the cups on the table is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day104/cafe-date.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 104,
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

const play = (late: number, relief: string, drink: number, drinkLine: string, answer: string, after: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'h_late'])
  r.choose(late)
  walk(r, [relief])
  r.choose(drink)
  walk(r, [drinkLine, 'h_tanaka'])
  r.choose(late)
  walk(r, ['h_moving', 'movers', 'h_april'])
  r.choose(late)
  walk(r, ['h_cheer', 'buchou', 'h_remember'])
  expect(nodeOf(r)).toBe('expect_q')
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [after])
  r.choose(drink)
  walk(r, ['h_hide', 'h_tomorrow'])
  r.choose(drink)
  r.choose(drink)
  walk(r, ['outside', 'h_bye'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day104-cafe-date playthrough', () => {
  it('main path: 別に怒ってない, he buys, the tease; partner +1; 別に〜ない taught', () => {
    const r = play(0, 'h_relief_betsu', 0, 'h_cups', '別に期待していない', 'h_smile')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-betsuni-nai')
    expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
  })

  it('other path: not at all, she buys, the honest answer; 別に〜ない still taught (h_hide)', () => {
    const r = play(1, 'h_relief_ok', 1, 'h_thanks', '楽しみにしている', 'h_honest')
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-betsuni-nai')
  })

  it('the tease without 別に goes to h_smile_plain', () => {
    const r = start('expect_q')
    expect(r.submit('期待していない')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_smile_plain')
    r.advance()
    expect(nodeOf(r)).toBe('ask')
  })

  it('slip: leaving the cups gets a note, then only the two ways of taking them back', () => {
    expect(choiceOf('cups').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('cups')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('cups_again')
    const again = choiceOf('cups_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('このまま'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('cups_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('outside')
    }
  })

  it('canon: the new timetable, 田中先輩 moves today and starts in 横浜 on Monday, White Day tomorrow', () => {
    expect(lineOf('open').text.raw).toContain('ダイヤが変わった')
    expect(lineOf('h_moving').text.raw).toContain('横浜')
    expect(lineOf('movers').text.raw).toContain('月曜日からは、横浜の支社')
    expect(lineOf('h_remember').text.raw).toContain('明日はホワイトデー')
    expect(lineOf('h_hide').text.raw).toContain('別に、何も隠してない')
  })

  it('is f-m only, its slot is the cafe at 昼, and it meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const day = parseDayYaml(readFileSync('content/days/day104.yaml', 'utf8'))
    expect(day.slots).toContainEqual(expect.objectContaining({ quest: 'day104-cafe-date', location: 'station', away: 'cafe', time: '昼' }))
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
