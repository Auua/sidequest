// Scripted playthrough of the real day65-mama-birthday quest (content/quests/day65/mama-birthday.yaml) with QuestRunner.
// Day 65, home 夜 (Tue 2 Feb, all profiles; voice call): 母's birthday; reads mama_gift_color (pink | navy, unset → no
// colour named); 普通形 typed in where_q (駅前の雑貨屋で買った); そうです (伝聞) and てあげる review; the slip is telling
// 母 the price.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day65/mama-birthday.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 65,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const everyAccept = (pairs: [string, string][]) => {
  for (const [id, next] of pairs) {
    for (const a of inputOf(id).accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
  }
}

describe('day65-mama-birthday playthrough', () => {
  it('main path (pink): 駅前の雑貨屋で買った, every target taught', () => {
    const r = new QuestRunner(quest, fresh({ mama_gift_color: 'pink' }))
    walk(r, ['open'])
    r.choose(0)
    walk(r, ['mama_thanks', 'mama_pink', 'teary'])
    expect(r.submit('デパートで買った')).toEqual({ correct: false })
    expect(r.submit('駅前の雑貨屋で買った')).toEqual({ correct: true })
    walk(r, ['shop_ok', 'price'])
    r.choose(0)
    walk(r, ['wear', 'sushi', 'chichi'])
    r.choose(1)
    walk(r, ['chichi_reply', 'mama_back'])
    r.choose(0)
    walk(r, ['bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ mama_gift_color: 'pink' })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-futsuukei', 'grammar:g-sou-desu-denbun', 'grammar:g-te-ageru']),
    )
  })

  it('mama_gift_color: pink → mama_pink, navy → mama_navy, unset → mama_plain with no colour', () => {
    for (const [flags, node] of [
      [{ mama_gift_color: 'pink' }, 'mama_pink'],
      [{ mama_gift_color: 'navy' }, 'mama_navy'],
      [{}, 'mama_plain'],
    ] as const) {
      const r = start('mama_thanks', flags)
      r.advance()
      expect(nodeOf(r)).toBe(node)
      r.advance()
      expect(nodeOf(r)).toBe('teary')
    }
    expect(lineOf('mama_pink').text.raw).toContain('ピンク')
    expect(lineOf('mama_navy').text.raw).toContain('紺')
    expect(lineOf('mama_plain').text.raw).not.toMatch(/ピンク|紺/)
  })

  it('a polite 買いました → where_polite, where 母 asks for plain speech', () => {
    const r = start('where_q')
    expect(r.submit('駅前の雑貨屋で買いました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('where_polite')
    expect(lineOf('where_polite').text.raw).toContain('普通に話して')
    r.advance()
    expect(nodeOf(r)).toBe('price')
  })

  it('slip: telling the price gets a note, then only the two good options', () => {
    expect(choiceOf('price_choice').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('price_choice')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('price_again')
    const again = choiceOf('price_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('円'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('wear')
  })

  it('the grammar lines: 雪がちらつくそうよ, 買ってあげたかった', () => {
    expect(lineOf('mama_back').text.raw).toContain('雪がちらつくそうよ')
    expect(lineOf('chichi_reply').text.raw).toContain('買ってあげたかった')
    expect(SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')).not.toContain('恵方巻')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept([['where_q', 'shop_ok']])
  })

  it.each([
    ['商店街の雑貨屋で買った', 'shop_ok'],
    ['駅前の雑貨屋で買ったよ', 'shop_ok'],
    ['駅前の雑貨屋で買ったんだ', 'shop_ok'],
    ['駅前で買った', 'shop_ok'],
    ['商店街で買いました', 'where_polite'],
  ])('where_q accepts %s', (answer, next) => {
    const r = start('where_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['雑貨屋'], ['ネットで買った'], ['駅前の雑貨屋で買います']])('where_q rejects %s', (answer) => {
    expect(start('where_q').submit(answer)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums()
  })

  it('day65.yaml: the birthday call follows the fridge, home 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day65.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day65-mama-birthday', location: 'home', time: '夜' })
  })
})
