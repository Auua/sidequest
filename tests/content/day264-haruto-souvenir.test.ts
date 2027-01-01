// Scripted playthrough of the real day264-haruto-souvenir quest (content/quests/day264/haruto-souvenir.yaml). Day 264,
// 夜 at home (Fri 20 August; f-m only; a LINE call): ハルト after his late week (上司に、土曜日は会社に来ないように言われた);
// his mother's homemade 梅干し in a jar (おふくろに、絶対{player}に渡すように言われてて); しょっぱいだけじゃなくて、
// ちょっと甘い; her message 「海では、ちゃんと帽子をかぶるように言っといて」; tomorrow 八時半 at いつもの改札.
// Turning the gift down flatly is the slip. Review of g-you-ni-iu, g-dake-de-naku (the all-profile home is
// day264-sea-plan). partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day264/haruto-souvenir.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 264,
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

const play = (a: 0 | 1, ume: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_week', 'h_ume'])
  expect(nodeOf(r)).toBe('c_ume')
  if (ume === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_ume_again')
    r.choose(a)
  } else r.choose(ume)
  walk(r, ['h_glad', 'h_taste', 'h_eat'])
  r.choose(a)
  walk(r, ['h_hat'])
  r.choose(a)
  walk(r, ['h_meet'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day264-haruto-souvenir playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, gift %s: partner +1, both review points, no flags', (a, ume) => {
    const r = play(a, ume)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-you-ni-iu', 'g-dake-de-naku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('review points on their nodes', () => {
    for (const id of ['h_week', 'h_ume', 'h_hat']) expect(teachIds(id), id).toContain('grammar:g-you-ni-iu')
    for (const id of ['h_taste', 'h_eat']) expect(teachIds(id), id).toContain('grammar:g-dake-de-naku')
    expect(textOf('h_week')).toContain('来ないように言われた')
    expect(textOf('h_ume')).toContain('渡すように言われてて')
    expect(textOf('h_hat')).toContain('帽子をかぶるように言っといて')
    expect(textOf('h_taste')).toContain('しょっぱいだけじゃなくて')
    expect(textOf('h_eat')).toContain('入れるだけじゃなくて')
  })

  it('the facts: his mother\'s 梅干し in a jar, handed over tomorrow at 八時半 at いつもの改札', () => {
    expect(textOf('h_ume')).toContain('梅干し')
    expect(textOf('h_ume')).toContain('瓶')
    expect(textOf('h_meet')).toContain('八時半に、いつもの改札')
    expect(textOf('h_meet')).toContain('梅干し、忘れずに持っていく')
  })

  it('slip: declining the gift flatly gets a note, then two plain answers', () => {
    const opts = choiceOf('c_ume').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('いらない')
    const again = choiceOf('c_ume_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only; unreviewed or ai-checked; authoring minimums; day264.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day264.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day264-haruto-souvenir', location: 'home', time: '夜' })
  })
})
