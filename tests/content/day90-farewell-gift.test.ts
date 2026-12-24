// Scripted playthrough of the real day90-farewell-gift quest (content/quests/day90/farewell-gift.yaml) with QuestRunner.
// Day 90, 昼 at 駅前のデパート (Sat 27 Feb, all profiles): choosing 田中先輩's farewell gift with 中村さん from the
// ¥12,000; ほど〜はない・いない; deciding alone is the slip; flag farewell_gift = meishi | pen; typed: プレゼント用 and
// the 花束 pickup (三月五日の六時).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day90/farewell-gift.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 90,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer of an input, as written and in kana, reaches its target (`via`: where a branch node leads with no flags). */
const allAccepted = (id: string, via: Record<string, string> = {}) => {
  const n = inputOf(id)
  for (const [list, next] of [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as const)] as const) {
    for (const a of list) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(via[next] ?? next)
      }
    }
  }
}

const play = (decidePick: number, gift: 0 | 1, wrap: string, pickup: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['arrive', 'n_hello', 'n_ideas', 'n_hodo'])
  r.choose(0)
  walk(r, ['my_hodo', 'floor', 'n_ask', 'staff_popular', 'n_pen'])
  r.choose(decidePick)
  walk(r, ['n_opinion'])
  r.choose(gift)
  walk(r, [gift === 0 ? 'pick_meishi' : 'pick_pen'])
  expect(r.submit(wrap)).toEqual({ correct: true })
  walk(r, [gift === 0 ? 'rest_meishi' : 'rest_pen', 'florist', 'n_pickup'])
  expect(r.submit(pickup)).toEqual({ correct: true })
  walk(r, ['florist_ok', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day90-farewell-gift playthrough', () => {
  it('the card holder: farewell_gift = meishi, ¥9,000 + ¥3,000 bouquet; ほど〜はない taught', () => {
    const r = play(0, 0, 'プレゼント用です', '三月五日の六時にお願いします')
    expect(r.state.flags).toEqual({ farewell_gift: 'meishi' })
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-hodo-wa-nai')
    expect(r.state.taughtToday).toContain('grammar:g-ichiban')
    expect(lineOf('rest_meishi').text.raw).toContain('九千円')
    expect(lineOf('rest_meishi').text.raw).toContain('残りは三千円')
  })

  it('the pen: farewell_gift = pen, ¥8,000 + ¥4,000 bouquet', () => {
    const r = play(1, 1, '贈答用でお願いします', '来週の金曜日の六時ごろ')
    expect(r.state.flags).toEqual({ farewell_gift: 'pen' })
    expect(lineOf('rest_pen').text.raw).toContain('八千円')
    expect(lineOf('rest_pen').text.raw).toContain('残りは四千円')
  })

  it('the money adds up to the ¥12,000 collected', () => {
    expect(lineOf('arrive').text.raw).toContain('一万二千円')
  })

  it('slip: deciding alone gets a note, then only the two ways to ask 中村さん', () => {
    expect(choiceOf('decide').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('decide')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('decide_again')
    const again = choiceOf('decide_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('私が決めます'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('decide_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('n_opinion')
    }
  })

  it('both replies lead on the same way', () => {
    for (const i of [0, 1]) {
      const r = start('reply')
      r.choose(i)
      expect(nodeOf(r)).toBe('my_hodo')
    }
  })

  it('every accepted answer goes on (wrap_q, pickup_q)', () => {
    allAccepted('wrap_q', { paid: 'rest_meishi' })
    allAccepted('pickup_q')
  })

  it.each(['自宅用です', 'はい', 'お願いします', 'プレゼント'])('wrap_q rejects %s', (a) => {
    expect(start('wrap_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['三月五日の七時', '三月五日', '六時', '金曜日', '三月六日の六時'])('pickup_q rejects %s', (a) => {
    expect(start('pickup_q').submit(a)).toEqual({ correct: false })
  })

  it('the paid branch: unset farewell_gift falls back to the card holder', () => {
    const r = start('paid')
    expect(nodeOf(r)).toBe('rest_meishi')
    expect(nodeOf(start('paid', { farewell_gift: 'pen' }))).toBe('rest_pen')
  })

  it('ほど〜はない・いない on the target lines', () => {
    expect(lineOf('n_hodo').text.raw).toContain('田中さんほど優しい先輩は、いません')
    expect(lineOf('my_hodo').text.raw).toContain('ほど面倒見のいい人は、ほかにいない')
    expect(lineOf('staff_popular').text.raw).toContain('これほど喜ばれる物はございません')
    expect(lineOf('close').text.raw).toContain('プレゼントほど、うれしいものはない')
    expect(lineOf('n_ask').text.raw).toContain('この中で、どれがいちばん人気ですか')
    expect(lineOf('n_pickup').text.raw).toContain('三月五日の七時')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day90-farewell-gift')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day90.yaml: the デパート slot comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day90.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day90-farewell-gift', location: 'station', away: 'depato', time: '昼' })
  })
})
