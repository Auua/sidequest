// Scripted playthrough of the real day280-dote quest (content/quests/day280/dote.yaml). Day 280, 昼すぎ on the 土手
// (Sun 5 September; f-m only): とんぼ and すすき (出始めていた); ハルト: 月見町 is too far on a weekday (行けないことは
// ないけど…とても行けない); the 十五夜 spot is the 花火 spot, just downstream of the big 桜 by the second 橋; meet at the
// 東口 after work, the time by LINE on the day; the fifteen 団子 (his mother piled fifteen every year). Stopping in
// the middle of the path for a photo is the slip. partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day280/dote.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 280,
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

const play = (a: 0 | 1, tombo: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi', 'n_susuki', 'h_far'])
  expect(nodeOf(r)).toBe('c_far')
  r.choose(a)
  walk(r, ['h_here', 'n_walk'])
  expect(nodeOf(r)).toBe('c_tombo')
  if (tombo === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('slip_bell')
    r.choose(a)
  } else r.choose(tombo)
  walk(r, ['n_spot', 'h_spot', 'h_meet'])
  expect(nodeOf(r)).toBe('c_meet')
  r.choose(a)
  walk(r, ['n_dango'])
  expect(nodeOf(r)).toBe('c_dango')
  r.choose(a)
  walk(r, ['h_dango'])
  expect(nodeOf(r)).toBe('c_share')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day280-dote playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, tombo %s: partner +1, the review points, no flags', (a, tombo) => {
    const r = play(a, tombo)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-fukugou-doushi', 'g-nai-koto-wa-nai', 'g-totemo-nai', 'g-ba-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('review points and their sentences', () => {
    expect(teachIds('n_susuki')).toContain('grammar:g-fukugou-doushi')
    expect(teachIds('h_far')).toEqual(expect.arrayContaining(['grammar:g-nai-koto-wa-nai', 'grammar:g-totemo-nai']))
    expect(teachIds('h_meet')).toContain('grammar:g-ba-ii')
    expect(textOf('n_susuki')).toContain('出始めていた')
    expect(textOf('h_far')).toContain('行けないことはないけど')
    expect(textOf('h_far')).toContain('とても行けない')
    expect(textOf('h_meet')).toContain('待ち合わせればいい')
  })

  it('the facts: 月見町 too far on a weekday; the spot by the second 橋; 東口 after work; no clock time', () => {
    expect(textOf('h_far')).toContain('月見町は、電車で一時間')
    expect(textOf('h_far')).toContain('平日')
    expect(textOf('h_here')).toContain('二つ目の橋')
    expect(textOf('h_here')).toContain('花火の時の場所')
    expect(textOf('h_spot')).toContain('少し下流側')
    expect(textOf('h_meet')).toContain('東口')
    expect(textOf('h_meet')).toContain('時間は、その日にLINEする')
    expect(textOf('open')).toContain('昼すぎ')
    for (const id of Object.keys(q.nodes)) expect(textOf(id)).not.toMatch(/[一二三四五六七八九十]時(?!間)/)
    expect(textOf('close')).toContain('十五夜まで、あと十日')
  })

  it('slip: stopping mid-path gets a note, then two plain answers', () => {
    const opts = choiceOf('c_tombo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('道の真ん中で立ち止まって')
    const again = choiceOf('slip_bell').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only; unreviewed or ai-checked; authoring minimums; day280.yaml slot before the review', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day280.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day280-dote')
    expect(day.slots[i]).toEqual({ quest: 'day280-dote', location: 'station', away: 'riverside', time: '昼' })
    expect(i).toBeLessThan(day.slots.findIndex((s) => 'review' in s))
  })
})
