// Scripted playthrough of the real day264-miwa-line quest (content/quests/day264/miwa-line.yaml). Day 264, 夜 at home
// (Fri 20 August; profiles f-f, m-f, m-m; phone): 美和さん's LINE the night before the sea: what to bring (水着だけでなく、
// 着替えも); her mother told her to wear a hat (帽子をかぶるように言われたんです) and to take plenty of water and pass it
// on (帽子だけでなく、水も多めに持っていくように); 藤井さん's past paper first; 八時半 at the station. Agreeing that
// 佐藤さん fusses is the slip. Review of g-you-ni-iu, g-dake-de-naku (the all-profile home is day264-sea-plan). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day264/miwa-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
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
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, mother: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'm_hi', 'm_bring'])
  r.choose(a)
  walk(r, ['m_mother'])
  expect(nodeOf(r)).toBe('c_mother')
  if (mother === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['m_slip'])
    expect(nodeOf(r)).toBe('c_mother_again')
    r.choose(a)
  } else r.choose(mother)
  walk(r, ['m_water'])
  r.choose(a)
  walk(r, ['m_fujii', 'm_meet'])
  r.choose(a)
  walk(r, ['m_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day264-miwa-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, mother %s: both review points, no flags', (a, mother) => {
    for (const q of quests) {
      const r = play(q, a, mother)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-you-ni-iu', 'g-dake-de-naku']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('review points on their nodes, the same in every profile', () => {
    const [ff] = quests as [CompiledQuest]
    for (const q of quests) {
      for (const id of ['m_mother', 'm_water']) expect(teachIds(q, id), id).toContain('grammar:g-you-ni-iu')
      for (const id of ['m_bring', 'm_water']) expect(teachIds(q, id), id).toContain('grammar:g-dake-de-naku')
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(ff, id))
    }
    expect(textOf(ff, 'm_mother')).toContain('帽子をかぶるように言われたんです')
    expect(textOf(ff, 'm_water')).toContain('帽子だけでなく、水も多めに持っていくように言っていました')
    expect(textOf(ff, 'm_bring')).toContain('水着だけでなく、着替えも')
  })

  it('the facts: 八時半 at the station, about an hour by train; 藤井さん does her past paper first; no ハルト', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'm_meet')).toContain('八時半に駅で')
    expect(textOf(q, 'm_meet')).toContain('一時間くらい')
    expect(textOf(q, 'm_fujii')).toContain('過去問の前半をやってから来る')
    for (const p of quests) for (const id of Object.keys(p.nodes)) expect(textOf(p, id)).not.toContain('ハルト')
  })

  it('slip: agreeing that 佐藤さん fusses gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_mother').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('うるさい')
    const again = choiceOf(q, 'c_mother_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('others only, phone; unreviewed or ai-checked; authoring minimums; day264.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day264.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day264-miwa-line', location: 'home', time: '夜' })
  })
})
