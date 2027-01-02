// Scripted playthrough of the real day272-haruto-autumn quest (content/quests/day272/haruto-autumn.yaml). Day 272,
// 夜 at home (Sat 28 August; f-m only; a LINE call): ハルト: 台風のあとから、夜、ちょっと涼しくなったような気がしない？;
// 来月の十五日、十五夜なんだって (Wed 15 Sep); 月見なんて、子どものころ以来; he asks her to watch the moon together, the
// place not fixed (the 土手 or 月見町); 晴れるような気がする; 十五日の夜、空けといて. "Just send a photo" is the slip.
// Review of g-you-na-ki-ga-suru, g-n-datte, g-nanka-nante (the all-profile homes are day272-sale and day273).
// partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day272/haruto-autumn.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 272,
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

const play = (a: 0 | 1, moon: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_aki', 'h_tsukimi'])
  expect(nodeOf(r)).toBe('c_tsukimi')
  if (moon === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_tsukimi_again')
    r.choose(a)
  } else r.choose(moon)
  walk(r, ['h_glad', 'h_where'])
  r.choose(a)
  walk(r, ['h_moon'])
  r.choose(a)
  walk(r, ['h_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day272-haruto-autumn playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, invitation %s: partner +1, all three review points, no flags', (a, moon) => {
    const r = play(a, moon)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-you-na-ki-ga-suru', 'g-n-datte', 'g-nanka-nante']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('review points on their nodes', () => {
    for (const id of ['h_hi', 'h_moon']) expect(teachIds(id), id).toContain('grammar:g-you-na-ki-ga-suru')
    expect(teachIds('h_aki')).toContain('grammar:g-n-datte')
    expect(teachIds('h_tsukimi')).toContain('grammar:g-nanka-nante')
    expect(textOf('h_hi')).toContain('涼しくなったような気がしない？')
    expect(textOf('h_moon')).toContain('晴れるような気がする')
    expect(textOf('h_aki')).toContain('十五夜なんだって')
    expect(textOf('h_tsukimi')).toContain('月見なんて')
  })

  it('the facts: 十五夜 on Wednesday the 15th, after work, no place fixed; eighteen days to go', () => {
    expect(textOf('h_aki')).toContain('来月の十五日')
    expect(textOf('h_aki')).toContain('水曜日')
    expect(textOf('h_where')).toContain('まだ決めてない')
    expect(textOf('h_where')).toContain('土手')
    expect(textOf('h_where')).toContain('月見町')
    expect(textOf('h_bye')).toContain('十五日の夜、空けといて')
    expect(textOf('close')).toContain('九月十五日に「十五夜　ハルト」')
    expect(textOf('close')).toContain('あと十八日')
  })

  it('slip: "just send a photo" gets a note, then two plain answers', () => {
    const opts = choiceOf('c_tsukimi').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('写真だけ')
    const again = choiceOf('c_tsukimi_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only; unreviewed or ai-checked; authoring minimums; day272.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day272.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day272-haruto-autumn', location: 'home', time: '夜' })
  })
})
