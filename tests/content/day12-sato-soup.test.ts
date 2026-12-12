// Scripted playthrough of the real day12-sato-soup quest (content/quests/day12/sato-soup.yaml) with QuestRunner.
// Carry-over from earlier days: お互い様 (day2-parcel, day5-sato-burglary), 遠慮 (day5-sato-burglary), 隣 (day1-morning),
// 無理 and お大事に (day10-sore-throat, day11) are taught again here, and g-te-ageru (day10-pair) is carried over.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day12/sato-soup.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}, relationships: StoryState['relationships'] = {}): StoryState => ({
  day: 12,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships,
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string, state = fresh()) => new QuestRunner({ ...quest, start: id }, state)

describe('day12-sato-soup playthrough', () => {
  it('main path: thanks for the soup, fever down, no shopping, お互い様, goodbye, 母 hears 佐藤さんがスープをくれた', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('wake', () => r.advance())
    step('chime', () => r.advance())
    step('door', () => r.advance())
    step('sato_hi', () => r.choose(0))
    step('sato_how', () => r.advance())
    step('sato_soup', () => r.advance())
    step('receive', () => r.choose(0))
    step('receive_ok', () => r.advance())
    step('fever', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // skips the 下がる being drilled
      expect(r.submit('はい、少し下がりました')).toEqual({ correct: true })
    })
    step('fever_ok', () => r.advance())
    step('offer', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('今は大丈夫です。ありがとうございます')).toEqual({ correct: true })
    })
    step('sorry', () => r.choose(0))
    step('otagai', () => r.advance()) // fresh state: no sato_keeps_parcels, sato 0 → the plain line
    step('sato_bye', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ありがとうございます')).toEqual({ correct: true })
    })
    step('eat', () => r.advance())
    step('phone', () => r.advance())
    step('mom_msg', () => r.advance())
    step('mom_ask', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('うん、隣の佐藤さんがスープをくれたよ')).toEqual({ correct: true })
    })
    step('mom_end', () => r.advance())
    step('closing', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.relationships.sato).toBe(1)
    expect(r.state.flags.sato_shopping).toBeUndefined()
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:お互い様', // carried over from day2-parcel / day5-sato-burglary
        'word:遠慮', // carried over from day5-sato-burglary
        'word:お大事に', // carried over from day10-sore-throat / day11
        'word:容器',
        'word:具合',
        'grammar:g-kureru',
        'grammar:g-te-ageru', // carried over from day10-pair
      ]),
    )
  })

  it('offering to pay is the etiquette slip, shown once; receive_again offers only the two thank-yous', () => {
    const first = quest.nodes.receive
    const again = quest.nodes.receive_again
    if (first?.type !== 'choice' || again?.type !== 'choice') throw new Error('expected choices')
    expect(first.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    const r = start('receive')
    r.choose(2)
    expect(r.view().kind).not.toBe('choice')
    r.advance()
    expect(nodeOf(r)).toBe('receive_again')
    r.choose(1)
    expect(nodeOf(r)).toBe('receive_ok')
  })

  it('お互い様 callback: 前にも言ったでしょう with sato_keeps_parcels or sato ≥ 3, the plain tatoeba line otherwise', () => {
    const via = (state: StoryState) => {
      const r = start('sorry', state)
      r.choose(1)
      return nodeOf(r)
    }
    expect(via(fresh({ sato_keeps_parcels: true }))).toBe('otagai_again')
    expect(via(fresh({}, { sato: 3 }))).toBe('otagai_again')
    expect(via(fresh({}, { sato: 2 }))).toBe('otagai')
    expect(via(fresh())).toBe('otagai')
  })

  it('a sato-2 player who thanks warmly still hears the plain お互い様 line (the visit +1 comes after the gate)', () => {
    const r = start('receive', fresh({}, { sato: 2 }))
    r.choose(0)
    expect(nodeOf(r)).toBe('receive_ok')
    r.advance()
    expect(r.submit('少し下がりました')).toEqual({ correct: true })
    r.advance()
    expect(r.submit('大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sorry')
    r.choose(0)
    expect(nodeOf(r)).toBe('otagai')
    expect(r.state.relationships.sato).toBe(2)
    r.advance()
    expect(r.submit('ありがとうございます')).toEqual({ correct: true })
    expect(r.state.relationships.sato).toBe(3)
  })

  it('asking for shopping sets sato_shopping and rejoins at sorry', () => {
    const r = start('offer')
    expect(r.submit('スポーツドリンクをお願いできますか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('offer_yes')
    r.advance()
    expect(r.state.flags.sato_shopping).toBe(true)
    expect(nodeOf(r)).toBe('sorry')
  })

  it.each([
    ['fever', 'まだ少しあります', 'fever_still', 'offer'],
    ['fever', 'いえ、まだ微熱があります', 'fever_still', 'offer'],
    ['offer', 'じゃあ、ゼリーとスポーツドリンクをお願いしてもいいですか', 'offer_yes', 'sorry'],
    ['mom_ask', '佐藤さんにスープをもらったよ', 'mom_echo', 'mom_end'],
    ['mom_ask', 'うん、食べてるよ', 'mom_what', 'mom_end'],
  ])('%s: %s goes to %s, then %s', (id, answer, node, after) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    if (node === 'mom_what') expect(r.submit('ううん、隣の佐藤さんがくれたの')).toEqual({ correct: true })
    else r.advance()
    expect(nodeOf(r)).toBe(after)
  })

  it.each([
    ['fever', '３７．４度です'],
    ['fever', 'おかげさまで、だいぶ下がりました'],
    ['fever', '３７．４度に下がりました'],
    ['fever', '少し下がりましたが、まだだるいです'],
    ['offer', 'じゃあ、お言葉に甘えて、スポーツドリンクをお願いできますか'],
    ['offer', 'ヨーグルトとスポーツドリンクとゼリーをお願いします'],
    ['offer', '昨日薬局で買ったので大丈夫です'],
    ['sato_bye', 'ありがとうございました。容器は今度返します'],
    ['mom_ask', 'うん、隣の佐藤さんがスープをくれたから大丈夫'],
    ['mom_what', 'ううん、隣の佐藤さんがスープを持ってきてくれたんだよ'],
    ['offer', '大丈夫です'],
    ['offer', 'ありがとうございます。でも、スープだけで十分です'],
    ['offer', 'お気持ちだけいただきます'],
    ['sato_bye', 'わざわざありがとうございました'],
    ['sato_bye', 'ありがとうございます。山口さんにもよろしくお伝えください'],
    ['mom_ask', '佐藤さんがスープを作ってくれたの'],
    ['mom_ask', 'お隣さんがスープをくれたんだ'],
    ['mom_what', '佐藤さんが持ってきてくれたよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['fever', 'はい'],
    ['fever', 'はい、少し'], // skips the 下がる being drilled
    ['offer', 'はい'],
    ['offer', 'お願いします'], // names nothing to buy
    ['sato_bye', 'はい'],
    ['mom_ask', 'うん'],
    ['mom_what', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day12-sato-soup')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day12.yaml has the soup visit at home (昼) as the first slot, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day12.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day12-sato-soup', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
