// Scripted playthrough of the real day1-super quest (content/quests/day1/super.yaml) with QuestRunner.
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
  quest = await compileFixture(readFileSync('content/quests/day1/super.yaml', 'utf8'), 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-super playthrough', () => {
  it('pudding path: asks for eggs, goes alone, 215 g is fine, waits for the 半額 sticker, staffed register', () => {
    const r = new QuestRunner(quest, fresh({ bought_pudding: true }))
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('enter', () => r.advance())
    step('memo', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('veg', () => r.choose(0))
    step('eggs_where', () => {
      expect(r.submit('いらっしゃいませ')).toEqual({ correct: false })
      expect(r.hintLevel()).toBe(1)
      expect(r.submit('すみません、卵はどこにありますか')).toEqual({ correct: true })
    })
    step('aisle', () => {
      expect(r.view()).toMatchObject({ kind: 'input', speaker: '店員' })
      expect(r.submit('大丈夫です、ありがとうございます')).toEqual({ correct: true })
    })
    step('self_find', () => r.advance())
    step('eggs', () => r.advance())
    step('meat_order', () => expect(r.submit('豚肉の薄切りを２００グラムください')).toEqual({ correct: true }))
    step('meat_weigh', () => expect(r.submit('はい、大丈夫です')).toEqual({ correct: true }))
    step('meat_done', () => r.advance())
    step('sozai', () => {
      r.choose(1) // reach in while the clerk is stickering → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('sozai', () => {
      r.choose(2) // ask for a discount → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('sozai', () => r.choose(0))
    step('sozai_wait', () => r.advance())
    step('pudding_have', () => r.advance())
    step('checkout', () => r.choose(0))
    step('staffed', () => r.choose(0))
    step('pack', () => {
      r.choose(1) // bagging at the register → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('pack', () => r.choose(0))
    step('outside', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ bought_pudding: true, bought_half_price_salad: true, bought_ingredients: true })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-counters', 'word:通路', 'word:半額', 'word:値引き', 'word:袋詰め']))
    expect(seen.length).toBeGreaterThanOrEqual(18)
  })

  it('no-pudding path: shown the way, asks for less meat, skips the salad, self-checkout', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // enter
    r.advance() // memo
    r.choose(1) // the bag of three carrots
    expect(r.submit('卵はどこですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('aisle')
    expect(r.submit('お願いします')).toEqual({ correct: true }) // correct Japanese, other direction → its branch
    expect(nodeOf(r)).toBe('guided')
    r.advance()
    expect(nodeOf(r)).toBe('eggs')
    r.advance()
    expect(r.submit('豚肉を２００グラムお願いします')).toEqual({ correct: true })
    expect(r.submit('少し減らしてもらえますか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('meat_less')
    r.advance()
    expect(nodeOf(r)).toBe('meat_done')
    r.advance()
    r.choose(3) // walk on by
    expect(nodeOf(r)).toBe('pudding_none')
    r.advance()
    r.choose(1) // self-checkout
    expect(nodeOf(r)).toBe('self_scan')
    expect(r.view()).toMatchObject({ kind: 'line', speaker: 'セルフレジ' })
    r.advance()
    expect(nodeOf(r)).toBe('self_bag')
    r.choose(0)
    expect(nodeOf(r)).toBe('pack')
    r.choose(0)
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.bought_half_price_salad).toBeUndefined()
    expect(r.state.flags.bought_ingredients).toBe(true)
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
  const inputs: [string, number][] = [['eggs_where', 0], ['aisle', 1], ['meat_order', 0], ['meat_weigh', 1]]

  for (const [id, branchCount] of inputs) {
    it(`${id}: every base and branch answer, in kanji and in kana, goes to its own next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      expect(n.branches?.length ?? 0).toBe(branchCount)
      const lists = [{ accept: n.accept, next: n.next }, ...(n.branches ?? [])]
      for (const { accept, next } of lists) {
        for (const a of accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), `${id}: ${typed}`).toBe(next)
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
    ['meat_order', '豚肉を２００グラム', 'meat_weigh'],
    ['meat_order', '豚肉を200グラムください', 'meat_weigh'], // half-width digits match through NFKC
    ['meat_order', 'ぶたにくをにひゃくぐらむください', 'meat_weigh'],
    ['meat_order', '豚肉を二百グラムください', 'meat_weigh'],
    ['meat_weigh', '200グラムでお願いします', 'meat_less'],
    // fix round 1 additions
    ...['卵どこにありますか', 'すみません、卵どこにありますか', '卵はどこでしょうか', 'すみません、卵はどこでしょうか', '卵売り場はどこにありますか', '卵はどこで売っていますか', '玉子はどこですか', '玉子はどこにありますか'].map((a) => ['eggs_where', a, 'aisle']),
    ...['もう少し減らしてください', 'すみません、２００グラムにしてください', '２００グラムにしてもらえませんか', '少なめにしてください'].map((a) => ['meat_weigh', a, 'meat_less']),
    ['meat_weigh', 'はい、結構です', 'meat_done'],
    ...['豚肉の薄切りを２００グラム', '豚肉２００グラム', '２００グラムの豚肉をください', '豚肉２００ｇください', '豚肉の薄切りを２００ｇください'].map((a) => ['meat_order', a, 'meat_weigh']),
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['eggs_where', 'いただきます'],
    ['aisle', 'ありがとうございます'], // ambiguous after an offer to show the way: in neither list
    ['meat_order', '２００グラムください'], // doesn't say which meat
    ['meat_order', '豚肉を３００グラムください'],
    ['meat_weigh', 'いいです'], // ambiguous: in neither list
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'input').length).toBeGreaterThanOrEqual(3)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  })

  const textReading = (id: string, surface: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
    return n.text?.tokens.find((k) => k.surface === surface)?.reading
  }

  it('counters carry their full reading', () => {
    expect(textReading('memo', '１本')).toBe('いっぽん')
    expect(textReading('memo', '１個')).toBe('いっこ')
    expect(textReading('memo', '２００グラム')).toBe('にひゃくぐらむ')
    expect(textReading('memo', '１パック')).toBe('ひとぱっく')
    expect(textReading('veg', '３本')).toBe('さんぼん')
    expect(textReading('meat_weigh', '２１５グラム')).toBe('にひゃくじゅうごぐらむ')
    expect(textReading('meat_less', '２０２グラム')).toBe('にひゃくにぐらむ')
    expect(inputOf('meat_order').accept.find((a) => a.raw === '豚肉を２００ｇください')?.readingNorm).toBe('ぶたにくをにひゃくぐらむください')
  })

  it('other kuromoji misreadings are fixed', () => {
    expect(textReading('self_bag', '方')).toBe('かた') // ご購入の方 = customers, not ほう
    expect(textReading('eggs_where', '品出し')).toBe('しなだし')
    expect(textReading('enter', '晩ご飯')).toBe('ばんごはん')
    const eggs = quest.nodes.eggs
    if (eggs?.type !== 'line') throw new Error('eggs is not a line')
    expect(eggs.hints.note.tokens.find((k) => k.surface === '鶏')?.reading).toBe('とり')
    expect(eggs.hints.note.tokens.find((k) => k.surface === '牛')?.reading).toBe('ぎゅう')
    const enter = quest.nodes.enter
    if (enter?.type !== 'line') throw new Error('enter is not a line')
    expect(enter.hints.note.tokens.find((k) => k.surface === '日本')?.reading).toBe('にほん')
  })

  it('the pudding was kept in the office fridge (consistent with the konbini and office quests)', () => {
    const n = quest.nodes.pudding_have
    if (n?.type !== 'line') throw new Error('pudding_have is not a line')
    expect(n.text.raw).toContain('会社の冷蔵庫')
  })

  it('day1.yaml plays the supermarket after the office, then cooking', () => {
    const day = parseDayYaml(readFileSync('content/days/day1.yaml', 'utf8'))
    expect(day.slots[3]).toEqual({ quest: 'day1-super', location: 'super', time: '夕方' })
    expect(day.slots[4]).toEqual({ quest: 'day1-cooking', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
