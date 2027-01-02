// Scripted playthrough of the real day267-sato-typhoon quest (content/quests/day267/sato-typhoon.yaml). Day 267, 夕方
// on the balcony (Mon 23 August; all profiles): 佐藤さん over the 仕切り and 台風十一号: 別に怖くはないけど; pots in, the
// 物干し竿 down, water and batteries; her late husband did it all (とても下ろせないと思っていた), now she does it herself
// (別に難しくなかった); 三日分なんて、とても一度には運べない; get ready tomorrow evening. 'You can't manage alone' is
// the slip. Targets g-betsuni-nai, g-totemo-nai. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day267/sato-typhoon.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 267,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, help: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_hi'])
  r.choose(a)
  walk(r, ['sato_notafraid', 'sato_list'])
  r.choose(a)
  walk(r, ['sato_pole'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(a)
  } else r.choose(help)
  walk(r, ['sato_husband', 'sato_now', 'sato_water'])
  r.choose(a)
  walk(r, ['sato_tomorrow', 'pots', 'sato_tomato', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day267-sato-typhoon playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, help %s: both targets taught, no flags', (a, help) => {
    for (const q of quests) {
      const r = play(q, a, help)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-betsuni-nai', 'g-totemo-nai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-betsuni-nai': ['sato_notafraid', 'sato_now', 'sato_slip'],
      'g-totemo-nai': ['sato_husband', 'sato_water'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'sato_notafraid')).toContain('別に怖くはない')
    expect(textOf(fm, 'sato_now')).toContain('別に難しくなかった')
    expect(textOf(fm, 'sato_husband')).toContain('とても下ろせない')
    expect(textOf(fm, 'sato_water')).toContain('とても一度には運べない')
  })

  it('canon: the list, the timing, the pots', () => {
    const q = quests[0] as CompiledQuest
    for (const s of ['鉢', '物干し竿', '電池']) expect(textOf(q, 'sato_list')).toContain(s)
    expect(textOf(q, 'sato_tomorrow')).toContain('明日の夜のうちに')
    expect(textOf(q, 'pots')).toContain('ゼラニウムとバジル')
  })

  it('slip: saying she cannot manage alone gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('無理ですよね')
    const again = choiceOf(q, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day267.yaml slot second', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day267.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day267-sato-typhoon', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
