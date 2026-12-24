// Scripted playthrough of the real day100-haruto-line quest (content/quests/day100/haruto-line.yaml) with QuestRunner.
// Day 100, 夜 at home (Tue 9 Mar; f-m only; LINE): ハルト and the 開花予想, the team 花見 and the spot; he suggests their
// own 花見, a weekend in early April, no date (咲き具合によって); inviting the coworkers to his two-person plan is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day100/haruto-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 100,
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const node = (id: string) => {
  const n = quest.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (id: string): string => {
  const n = node(id)
  return 'text' in n && n.text ? n.text.raw : ''
}

function play(reply: number, ask: number, again: number, reply2: number) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['home', 'h_news'])
  r.choose(reply)
  walk(r, ['h_team', 'told', 'h_kind', 'h_ask'])
  expect(nodeOf(r)).toBe('ask')
  r.choose(ask)
  let pick = ask
  if (ask === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('ask_again')
    r.choose(again)
    pick = again
  }
  walk(r, [pick === 0 ? 'h_bento' : 'h_where', 'h_date'])
  r.choose(reply2)
  walk(r, ['h_tanaka', 'h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ partner: 1 })
  return r
}

describe('day100-haruto-line playthrough', () => {
  it('every path reaches the end, partner +1, によって review', () => {
    for (const r of [play(0, 0, 0, 0), play(1, 1, 0, 1), play(0, 2, 0, 1), play(1, 2, 1, 0)]) {
      expect(r.state.taughtToday).toContain('grammar:g-ni-yotte-chigau')
      expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(12)
    }
  })

  it('slip: inviting the coworkers gets a note, then only the two remaining options', () => {
    const ask = node('ask')
    if (ask.type !== 'choice') throw new Error('ask')
    expect(ask.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node('ask_again')
    if (again.type !== 'choice') throw new Error('ask_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('誘'))).toBe(false)
  })

  it('no date is fixed: early April, by the blossoms', () => {
    expect(text('h_ask')).toContain('四月の初めの週末とか')
    expect(text('h_date')).toContain('咲き具合によって決めよう')
  })

  it('is f-m only, phone, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day100.yaml: the 花見 plan at 昼, the LINE at 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day100.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day100-haruto-line', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
