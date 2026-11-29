// Scripted playthrough of the real day1-konbini quest (content/quests/day1/konbini.yaml) with QuestRunner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })

beforeAll(async () => {
  quest = await compileFixture(readFileSync('content/quests/day1/konbini.yaml', 'utf8'), 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-konbini playthrough', () => {
  it('pudding path: いらっしゃいませ mistake, "yes" to the point card, a bag (+3円), tray, receipt', () => {
    const r = new QuestRunner(quest, fresh())
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('enter', () => r.advance())
    step('welcome', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: '店員' })
      r.choose(2) // いらっしゃいませ back → etiquette, back to the choice
    })
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    step('welcome', () => r.choose(0))
    step('dessert', () => r.choose(0)) // buy the pudding
    step('register', () => r.advance())
    step('point_card', () => {
      expect(r.submit('いらっしゃいませ')).toEqual({ correct: false })
      expect(r.hintLevel()).toBe(1)
      expect(r.submit('はい、あります')).toEqual({ correct: true }) // correct Japanese, other direction → its branch
    })
    step('point_yes', () => r.advance())
    step('warm', () => expect(r.submit('大丈夫です')).toEqual({ correct: true }))
    step('hashi_spoon', () => expect(r.submit('はい、お願いします')).toEqual({ correct: true }))
    step('bag_p', () => expect(r.submit('お願いします')).toEqual({ correct: true }))
    step('fee_p', () => r.advance())
    step('pay_801', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: '店員', text: { raw: 'お会計、８０１円です。' } })
      r.choose(0)
    })
    step('change_199', () => r.advance())
    step('receipt', () => r.choose(1))
    step('thanks', () => r.choose(0))
    step('outside', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ bought_pudding: true, bought_bento: true })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['word:いらっしゃいませ', 'word:温める', 'word:袋', 'word:預かる', 'word:プリン']))
    expect(seen.length).toBeGreaterThanOrEqual(16)
  })

  it('no-pudding path: bento heated, no chopsticks, no bag, money handed over, ごちそうさま mistake', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // enter
    r.choose(1) // welcome: おはようございます
    expect(nodeOf(r)).toBe('dessert')
    r.choose(1) // skip the pudding
    r.advance() // register
    expect(r.submit('持ってないです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('warm')
    expect(r.submit('温めてください')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('warm_yes')
    r.advance()
    expect(nodeOf(r)).toBe('warm_wait')
    r.advance()
    expect(nodeOf(r)).toBe('hashi')
    expect(r.submit('大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('hashi_no_n')
    r.advance()
    expect(nodeOf(r)).toBe('bag_n')
    expect(r.submit('いりません')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_550')
    r.choose(1) // hand it over → etiquette, then on to the change
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('change_450')
    r.advance()
    r.choose(0) // receipt: 大丈夫です
    r.choose(2) // thanks: ごちそうさまでした → etiquette, back to the choice
    r.advance()
    expect(nodeOf(r)).toBe('thanks')
    r.choose(1)
    expect(nodeOf(r)).toBe('outside')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.bought_pudding).toBeUndefined()
    expect(r.state.flags.bought_bento).toBe(true)
  })

  it.each([
    // [bag node, answer, fee line or none, pay node, change node, total, change]
    ['bag_p', '大丈夫です', undefined, 'pay_798', 'change_202', 798, 202],
    ['bag_p', 'はい', 'fee_p', 'pay_801', 'change_199', 801, 199],
    ['bag_n', 'エコバッグあります', undefined, 'pay_550', 'change_450', 550, 450],
    ['bag_n', '袋ください', 'fee_n', 'pay_553', 'change_447', 553, 447],
  ] as const)('%s + %s leads to the right total and change', (bag, answer, fee, pay, change, total, back) => {
    expect(total + back).toBe(1000)
    const r = start(bag)
    expect(r.submit(answer)).toEqual({ correct: true })
    if (fee) {
      expect(nodeOf(r)).toBe(fee)
      r.advance()
    }
    expect(nodeOf(r)).toBe(pay)
    r.choose(0)
    expect(nodeOf(r)).toBe(change)
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
  const inputs = ['point_card', 'warm', 'hashi_spoon', 'hashi', 'bag_p', 'bag_n']

  for (const id of inputs) {
    it(`${id}: every base and branch answer, in kanji and in kana, goes to its own next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      expect(n.branches?.length).toBe(1)
      const lists = [{ accept: n.accept, next: n.next }, ...(n.branches ?? [])]
      for (const { accept, next } of lists) {
        for (const a of accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), `${id}: ${typed}`).toBe(quest.nodes[next]?.type === 'branch' ? nodeOf(start(next)) : next)
          }
        }
      }
    })

    it(`${id}: no answer is listed in both directions`, () => {
      const n = inputOf(id)
      const base = new Set(n.accept.flatMap((a) => [a.norm, a.readingNorm]))
      for (const b of n.branches ?? []) for (const a of b.accept) expect(base.has(a.readingNorm), `${id}: ${a.raw}`).toBe(false)
    })
  }

  it.each([
    ['point_card', 'いらっしゃいませ'],
    ['warm', 'ごちそうさまでした'],
    ['hashi', '温めてください'],
    ['hashi_spoon', 'ポイントカード'],
    ['bag_p', '温めてください'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'input').length).toBeGreaterThanOrEqual(3)
    expect(nodes.length).toBe(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  })

  it('prices carry their full reading', () => {
    const reading = (id: string, amount: string) => {
      const n = quest.nodes[id]
      if (n?.type !== 'line' && n?.type !== 'choice') throw new Error(`${id} has no text`)
      return n.text?.tokens.find((k) => k.surface === amount)?.reading
    }
    expect(reading('pay_798', '７９８円')).toBe('ななひゃくきゅうじゅうはちえん')
    expect(reading('pay_801', '８０１円')).toBe('はっぴゃくいちえん')
    expect(reading('pay_553', '５５３円')).toBe('ごひゃくごじゅうさんえん')
    expect(reading('change_199', '１９９円')).toBe('ひゃくきゅうじゅうきゅうえん')
    expect(reading('change_447', '４４７円')).toBe('よんひゃくよんじゅうななえん')
  })

  it('唐揚げ and 鶏肉 get the right readings', () => {
    const d = quest.nodes.dessert
    if (d?.type !== 'choice') throw new Error('dessert is not a choice')
    expect(d.text?.tokens.find((k) => k.surface === '唐揚げ')?.reading).toBe('からあげ')
    expect(d.hints.note.tokens.find((k) => k.surface === '鶏肉')?.reading).toBe('とりにく')
  })

  it('day1.yaml plays the konbini right after the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day1.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day1-konbini', location: 'konbini', time: '朝' })
  })
})
