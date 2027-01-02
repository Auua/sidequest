// Scripted playthrough of the real day278-haruto-line quest (content/quests/day278/haruto-line.yaml). Day 278, 夜 at
// home (Fri 3 Sep; profile f-m; phone): ハルト on LINE after the evening shower; 月見町 行けないことはない but too far
// after work, so the 土手 of the 花火; they meet on Sunday at 一時 at the top of the 土手 steps to pick the 十五夜 spot;
// inviting 藤井さん is the slip; 日焼けするといけないから、帽子. Reviews g-nai-koto-wa-nai, g-ba-ii,
// g-te-wa-ikenai-kara. partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day278/haruto-line.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 278,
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, sunday: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_week'])
  r.choose(a)
  walk(r, ['h_place'])
  r.choose(a)
  walk(r, ['h_dote'])
  expect(nodeOf(r)).toBe('c_sunday')
  if (sunday === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_sunday_again')
    r.choose(a)
  } else r.choose(sunday)
  walk(r, ['h_time'])
  r.choose(a)
  walk(r, ['h_hat'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day278-haruto-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, sunday %s: partner +1, reviews taught, no flags', (a, s) => {
    const r = play(a, s)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-nai-koto-wa-nai', 'g-ba-ii', 'g-te-wa-ikenai-kara'])
      expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('reviews sit on the nodes the header names', () => {
    expect(teachIds('h_place')).toContain('grammar:g-nai-koto-wa-nai')
    expect(textOf('h_place')).toContain('行けないことはない')
    expect(teachIds('h_time')).toContain('grammar:g-ba-ii')
    expect(textOf('h_time')).toContain('LINEくれればいい')
    expect(teachIds('h_hat')).toContain('grammar:g-te-wa-ikenai-kara')
    expect(textOf('h_hat')).toContain('日焼けするといけないから')
  })

  it('the facts: the 土手 of the 花火, Sunday 一時 at the top of the steps, twelve days to go', () => {
    expect(textOf('h_dote')).toContain('花火の土手')
    expect(textOf('h_dote')).toContain('日曜日')
    expect(textOf('h_time')).toContain('日曜日の一時')
    expect(textOf('h_time')).toContain('土手の階段の上')
    expect(textOf('close')).toContain('「一時　土手（ハルト）」')
    expect(textOf('close')).toContain('あと十二日')
  })

  it('slip: inviting 藤井さん gets a note, then two plain answers', () => {
    const opts = choiceOf('c_sunday').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf('c_sunday_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profile f-m; phone; unreviewed or ai-checked; authoring minimums; day278.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day278.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toContain('day278-haruto-line')
    expect(day.slots).toContainEqual({ quest: 'day278-haruto-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
