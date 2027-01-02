// Scripted playthrough of the real day268-typhoon-prep quest (content/quests/day268/typhoon-prep.yaml). Day 268, 夕方 at
// the supermarket (Tue 24 August; all profiles): 部長's work-from-home decision; the empty shelves (パンは、もう残って
// いないんじゃないかな); 藤井さん's last 食パン split in half; 電車も止まるんじゃないですか; water just inside the entrance
// (入り口を入ったところに); typed: お一人様二本まで; batteries at the counter past the registers. Asking her to buy extra
// is the slip. Targets g-n-ja-nai, g-ta-tokoro-ni. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day268/typhoon-prep.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 268,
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

const play = (q: CompiledQuest, a: 0 | 1, carry: 0 | 1 | 'slip', typed = '二本までです') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_buchou', 'store', 'thought', 'bread', 'fujii_bread'])
  r.choose(a)
  walk(r, ['fujii_train'])
  r.choose(a)
  walk(r, ['tenin_water', 'water_sign', 'fujii_ask'])
  expect(nodeOf(r)).toBe('limit')
  expect(r.submit('三本までです')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_limit'])
  expect(nodeOf(r)).toBe('c_carry')
  if (carry === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_carry_again')
    r.choose(a)
  } else r.choose(carry)
  walk(r, ['battery', 'tenin_battery', 'register', 'fujii_home', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day268-typhoon-prep playthrough', () => {
  it.each([
    [0, 0, '二本までです'],
    [1, 1, '一人二本まで'],
    [0, 'slip', 'お一人様二本までって書いてあります'],
    [1, 'slip', '2本まで'],
  ] as const)('choices %s, carry %s, typed %s: both targets taught, no flags', (a, carry, typed) => {
    for (const q of quests) {
      const r = play(q, a, carry, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-n-ja-nai', 'g-ta-tokoro-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-n-ja-nai': ['thought', 'fujii_train', 'fujii_slip'],
      'g-ta-tokoro-ni': ['tenin_water', 'water_sign', 'tenin_battery'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'thought')).toContain('残っていないんじゃないかな')
    expect(textOf(fm, 'fujii_train')).toContain('止まるんじゃないですか')
    expect(textOf(fm, 'tenin_water')).toContain('入り口を入ったところに')
    expect(textOf(fm, 'tenin_battery')).toContain('レジを出たところの')
  })

  it('canon: work from home tomorrow; the notice says two per person', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'n_buchou')).toContain('在宅勤務')
    expect(textOf(q, 'water_sign')).toContain('お一人様　二本まで')
  })

  it('typed: other numbers and non-answers are rejected', () => {
    for (const wrong of ['三本まで', '一本までです', '四本', '二リットル', 'わかりません']) {
      const r = new QuestRunner(quests[0] as CompiledQuest, fresh())
      walk(r, ['open', 'n_buchou', 'store', 'thought', 'bread', 'fujii_bread'])
      r.choose(0)
      walk(r, ['fujii_train'])
      r.choose(0)
      walk(r, ['tenin_water', 'water_sign', 'fujii_ask'])
      expect(r.submit(wrong), wrong).toEqual({ correct: false })
    }
  })

  it('slip: asking her to buy extra gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_carry').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('私に回して')
    const again = choiceOf(q, 'c_carry_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day268.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day268.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day268-typhoon-prep', location: 'super', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
