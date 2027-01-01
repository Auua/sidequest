// Scripted playthrough of the real day258-haruto-line quest (content/quests/day258/haruto-line.yaml) with QuestRunner.
// Day 258, 夜 at the 実家 (Sat 14 August; f-m only, phone): the 田んぼ photos she promised (父: forty years), ハルト's
// photos of the 若葉台 墓参り (「両手で持ってごらん」; his father has cleaned the grave for twenty years), the aunts'
// question (needling him is the slip), her noon 墓参り and 父's 「ほら、見てごらん」. Review of g-te-goran and
// g-te-iru-keireki (their all-profile homes are the other day 258 quests).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day258/haruto-line.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 258,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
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
const teachIds = (id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('c_send')
  r.choose(a)
  walk(r, ['h_wow', 'n_photo', 'h_cousin'])
  expect(nodeOf(r)).toBe('c_cousin')
  r.choose(a)
  walk(r, ['h_father', 'h_aunt'])
  expect(nodeOf(r)).toBe('c_aunt')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_aunt_again')
  }
  r.choose(a)
  walk(r, ['h_answer', 'h_today'])
  expect(nodeOf(r)).toBe('c_today')
  r.choose(a)
  walk(r, ['n_morning', 'h_yota'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day258-haruto-line playthrough', () => {
  it.each([
    [0, false],
    [1, true],
    [0, true],
    [1, false],
  ] as const)('choice %s, slip %s: both points taught, partner +1, no flags', (a, slip) => {
    const r = play(a, slip)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-te-goran')
    expect(r.state.taughtToday).toContain('grammar:g-te-iru-keireki')
  })

  it('the points sit on the lines that say them', () => {
    expect(teachIds('h_wow')).toContain('grammar:g-te-iru-keireki')
    expect(teachIds('h_father')).toContain('grammar:g-te-iru-keireki')
    expect(teachIds('h_cousin')).toContain('grammar:g-te-goran')
    expect(teachIds('n_morning')).toContain('grammar:g-te-goran')
    expect(textOf('h_wow')).toContain('六年勤めてる')
    expect(textOf('h_father')).toContain('二十年やってる')
    expect(textOf('h_cousin')).toContain('持ってごらん')
    expect(textOf('n_morning')).toContain('見てごらん')
  })

  it('canon: forty years of 田んぼ in both captions; the 墓参り at noon; ハルト only by LINE', () => {
    for (const o of choiceOf('c_send').options) expect(o.text.raw).toContain('四十年')
    expect(textOf('h_today')).toContain('昼')
    expect(textOf('n_photo')).toContain('昨日の墓参り')
    expect(textOf('n_morning')).not.toMatch(/田んぼ|川/)
  })

  it('slip: needling him gets a note, then only the two good options', () => {
    const opts = choiceOf('c_aunt').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('まさか')
    expect(choiceOf('c_aunt_again').options.map((o) => o.next)).toEqual(['h_answer', 'h_answer'])
  })

  it('f-m only, phone, unreviewed or ai-checked, authoring minimums; day258.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day258.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day258-haruto-line', location: 'away', away: 'jikka', time: '夜' })
  })
})
