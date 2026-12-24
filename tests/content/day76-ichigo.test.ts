// Scripted playthrough of the real day76-ichigo quest (content/quests/day76/ichigo.yaml) with QuestRunner.
// Day 76, 昼 at the 商店街's Saturday market (Sat 13 Feb, profiles f-f, m-f, m-m): local strawberries for 佐藤さん and
// the 中島 family; day 76's three targets (ruling 8): てくださいます, いくら〜ても, お〜です; three packs typed; the bag
// typed (own bag, or the branch that buys one); taking several samples is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day76/ichigo.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 76,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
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
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const day = () => parseDayYaml(readFileSync('content/days/day76.yaml', 'utf8'))
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const allAccepts = (id: string, want: string, branch?: number) => {
  const n = inputOf(id)
  const list = branch === undefined ? n.accept : n.branches![branch]!.accept
  for (const a of list) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(want)
    }
  }
}

describe('day76-ichigo playthrough', () => {
  it('main path: one sample, three packs, own bag; no flags, no relationships', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'staff_hi', 'board', 'staff_taste'])
    r.choose(0)
    walk(r, ['sweet', 'staff_ikura', 'staff_cold', 'decide'])
    expect(r.submit('二パックください')).toEqual({ correct: false })
    expect(r.submit('三パックください')).toEqual({ correct: true })
    walk(r, ['staff_price', 'staff_hurry'])
    r.choose(0)
    walk(r, ['staff_box'])
    expect(r.submit('はい、持っています')).toEqual({ correct: true })
    walk(r, ['staff_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-te-kudasaimasu', 'grammar:g-ikura-temo', 'grammar:g-o-desu']))
    expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
  })

  it('no bag: the branch buys one for 三円 and rejoins', () => {
    const r = start('bag')
    expect(r.submit('いいえ、持っていません')).toEqual({ correct: true })
    walk(r, ['bag_buy', 'staff_bye'])
  })

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['taste', 1, 'sweet'],
      ['taste_again', 0, 'sweet'],
      ['taste_again', 1, 'sweet'],
      ['hurry', 1, 'staff_box'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: three samples at once gets a note, then only the two one-piece options', () => {
    expect(choiceOf('taste').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('taste')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('taste_again')
    const again = choiceOf('taste_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('一つ') || t.includes('いただきます'))).toBe(true)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    allAccepts('buy', 'staff_price')
    allAccepts('bag', 'staff_bye')
    allAccepts('bag', 'bag_buy', 0)
  })

  it.each(['3パックください', '３パックください', '三つください', 'じゃあ、三パックお願いします', '三パックにします'])('buy accepts %s', (a) => {
    const r = start('buy')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('staff_price')
  })

  it.each(['二パックください', '四パックください', '大粒を三パックください', 'ください', 'はい'])('buy rejects %s', (a) => {
    expect(start('buy').submit(a)).toEqual({ correct: false })
  })

  it.each(['持ってます', 'エコバッグがあります', '袋は大丈夫です', '結構です'])('bag accepts %s', (a) => {
    const r = start('bag')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('staff_bye')
  })

  it.each(['はい', 'ありがとうございます'])('bag rejects %s', (a) => {
    expect(start('bag').submit(a)).toEqual({ correct: false })
  })

  it('the grammar lines: 摘んでくださった, いくら食べても, いくら外が寒くても, お急ぎですか (tatoeba), お持ちですか; the maths', () => {
    expect(lineOf('staff_hi').text.raw).toContain('摘んでくださった')
    expect(lineOf('staff_ikura').text.raw).toContain('いくら食べても')
    expect(lineOf('staff_cold').text.raw).toContain('いくら外が寒くても')
    expect(lineOf('staff_hurry').text.raw).toBe('お急ぎですか？')
    expect(lineOf('staff_hurry').source).toBe('tatoeba:3454115')
    expect(lineOf('staff_box').text.raw).toContain('お持ちですか')
    expect(lineOf('board').text.raw).toContain('二パックで　九百円')
    expect(lineOf('board').text.raw).toContain('四百八十円')
    expect(lineOf('staff_price').text.raw).toContain('千三百八十円')
    expect(900 + 480).toBe(1380)
  })

  it('is for the three non-f-m profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-f', 'm-f', 'm-m'])
    minimums()
  })

  it('day76.yaml: the market slot is fourth, away station-shops 昼, before the review', () => {
    const slots = day().slots
    expect(slots[3]).toEqual({ quest: 'day76-ichigo', location: 'station', away: 'station-shops', time: '昼' })
    expect(slots[4]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
