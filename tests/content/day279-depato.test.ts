// Scripted playthrough of the real day279-depato quest (content/quests/day279/depato.yaml). Day 279, 夕方 at the
// 駅前のデパート's 地下一階 和菓子屋 (Sat 4 September; all profiles): the 月見団子 poster (十五個入り 千二百円, pickup
// 14th or 15th, 作りたて); fifteen to share (f-m: ハルト; others: 佐藤さん and 藤井さん, 五個ずつ); the shape differs by
// region; typed: the pickup day 十五日 (十四日 → the 店員 recommends the day itself → 十五日); 午後; pay at pickup;
// asking for a discount is the slip. Review day: g-tate, g-nai-uchi-ni, g-ni-yotte-chigau, g-ba-ii. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day279/depato.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 279,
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
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, typed: string, fourteen: boolean, price: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'poster', 'n_think', 'staff_hello'])
  expect(nodeOf(r)).toBe('c_order')
  r.choose(a)
  walk(r, ['staff_fifteen', 'staff_shape'])
  expect(nodeOf(r)).toBe('c_shape')
  r.choose(a)
  expect(nodeOf(r)).toBe('q_date')
  expect(r.submit('十二日でお願いします')).toEqual({ correct: false })
  expect(r.submit('今日でお願いします')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (fourteen) walk(r, ['staff_fourteen', 'n_change'])
  walk(r, ['staff_time'])
  expect(nodeOf(r)).toBe('c_time')
  r.choose(a)
  walk(r, ['staff_pay'])
  expect(nodeOf(r)).toBe('c_price')
  if (price === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('slip_reply')
    r.choose(a)
  } else r.choose(price)
  walk(r, ['staff_slip', 'slip_doc', 'n_slip', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day279-depato playthrough', () => {
  it.each([
    [0, '十五日でお願いします', false, 0],
    [1, '15日の午後でお願いします', false, 'slip'],
    [0, '十五夜の日でお願いします', false, 1],
    [1, '十四日でお願いします', true, 0],
    [0, '火曜日でお願いします', true, 'slip'],
  ] as const)('choices %s, typed %s (fourteen %s), price %s: the review points, no flags', (a, typed, fourteen, price) => {
    for (const q of quests) {
      const r = play(q, a, typed, fourteen, price)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-tate', 'g-nai-uchi-ni', 'g-ni-yotte-chigau', 'g-ba-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('review points sit on nodes every profile sees', () => {
    const where: Record<string, string[]> = {
      'g-tate': ['poster', 'staff_fourteen'],
      'g-nai-uchi-ni': ['n_think'],
      'g-ni-yotte-chigau': ['staff_shape'],
      'g-ba-ii': ['n_slip'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) {
      expect(textOf(q, 'poster')).toContain('作りたて')
      expect(textOf(q, 'n_think')).toContain('売り切れないうちに')
      expect(textOf(q, 'staff_shape')).toContain('地方によって、形も違う')
      expect(textOf(q, 'n_slip')).toContain('持ってくればいい')
    }
  })

  it('the facts: fifteen, ¥1,200, pickup Wed 15 Sep afternoon; sharing by profile', () => {
    const [fm, ff, mf, mm] = quests as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'poster')).toContain('十五個入り　千二百円（税込）')
    expect(textOf(fm, 'poster')).toContain('九月十四日（火）・九月十五日（水）')
    expect(textOf(fm, 'slip_doc')).toContain('お渡し　九月十五日（水）午後　千二百円（税込）')
    expect(textOf(fm, 'staff_pay')).toContain('千二百円')
    expect(textOf(fm, 'n_think')).toContain('ハルトと二人')
    expect(textOf(fm, 'close')).toContain('ハルト')
    expect(textOf(fm, 'close')).toContain('十五夜まで、あと十一日')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'n_think')).toContain('佐藤さんと藤井さんと、三人で分ければ、五個ずつ')
      expect(textOf(q, 'close')).toContain('佐藤さんと藤井さんに、五個ずつ')
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
    }
  })

  it('slip: asking for a discount gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_price').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('まけてもらえませんか')
    const again = choiceOf(q, 'slip_reply').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day279.yaml slot before the review', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? [...PROFILES]).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day279.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day279-depato')
    expect(day.slots[i]).toEqual({ quest: 'day279-depato', location: 'station', away: 'depato', time: '夕方' })
    expect(i).toBeLessThan(day.slots.findIndex((s) => 'review' in s))
  })
})
