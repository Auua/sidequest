// Scripted playthrough of the real day266-laundry quest (content/quests/day266/laundry.yaml). Day 266, 昼 at the coin
// laundry by the station (Sun 22 August; all profiles): yesterday's sandy beach towels; the owner: 十人は来たわよ; the
// notice (乾く時間は、量によって違います); shaking them out took 五分は; 料金も時間も、洗う物の量によって違う; 六十分は
// かかる; 厚さによって、乾き方が違う; 時間によって、込み方が違う. Putting sandy towels straight in is the slip.
// Targets g-ni-yotte-chigau, g-ryou-wa. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day266/laundry.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 266,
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

const play = (q: CompiledQuest, a: 0 | 1, sand: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'owner_hi'])
  r.choose(a)
  walk(r, ['owner_beach', 'sign'])
  expect(nodeOf(r)).toBe('c_sand')
  if (sand === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['owner_slip'])
    expect(nodeOf(r)).toBe('c_sand_again')
    r.choose(a)
  } else r.choose(sand)
  walk(r, ['shake', 'owner_course', 'load', 'owner_thick', 'owner_sunday'])
  expect(nodeOf(r)).toBe('c_wait')
  r.choose(a)
  walk(r, ['back', 'owner_done', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day266-laundry playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, sand %s: both targets taught, no flags', (a, sand) => {
    for (const q of quests) {
      const r = play(q, a, sand)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ni-yotte-chigau', 'g-ryou-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-ni-yotte-chigau': ['sign', 'owner_course', 'owner_thick', 'owner_sunday'],
      'g-ryou-wa': ['owner_hi', 'shake', 'owner_course'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'sign')).toContain('量によって違います')
    expect(textOf(fm, 'owner_course')).toContain('洗う物の量によって違う')
    expect(textOf(fm, 'owner_thick')).toContain('厚さによって、乾き方が全然違う')
    expect(textOf(fm, 'owner_sunday')).toContain('時間によって、込み方が違う')
    expect(textOf(fm, 'owner_hi')).toContain('十人は来た')
    expect(textOf(fm, 'shake')).toContain('五分はかかった')
    expect(textOf(fm, 'owner_course')).toContain('六十分はかかる')
  })

  it('the prices as canon 41/104/126/168', () => {
    const sign = textOf(quests[0] as CompiledQuest, 'sign')
    for (const s of ['標準コース　八百円（約六十分）', '毛布コース　千円（約七十分）', '布団コース　千四百円（約八十分）', '乾燥機　十分　百円'])
      expect(sign).toContain(s)
    expect(textOf(quests[0] as CompiledQuest, 'load')).toContain('百円玉を八枚')
  })

  it('slip: sandy towels straight into the machine get a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_sand').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('そのまま入れる')
    const again = choiceOf(q, 'c_sand_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day266.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day266.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day266-laundry', location: 'station', away: 'coin-laundry', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
