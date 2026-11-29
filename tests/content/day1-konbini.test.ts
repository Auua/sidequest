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
  it('pudding path: nod at the door, typed replies, tray, receipt, thanks', () => {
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
    step('shelf', () => r.advance())
    step('dessert', () => r.choose(0)) // buy the pudding
    step('register', () => r.advance())
    step('point_card', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('いいえ、ないです')).toEqual({ correct: true })
    })
    step('warm', () => {
      expect(r.submit('お願いします')).toEqual({ correct: false }) // it's for lunch
      expect(r.submit('大丈夫です')).toEqual({ correct: true })
    })
    step('hashi_spoon', () => expect(r.submit('はい、お願いします')).toEqual({ correct: true }))
    step('bag', () => expect(r.submit('だいじょうぶです、もってます')).toEqual({ correct: true }))
    step('total_pudding', () => r.advance())
    step('pay', () => r.choose(0))
    step('azukari', () => r.advance())
    step('change_pudding', () => r.advance())
    step('receipt', () => r.choose(1))
    step('thanks', () => r.choose(0))
    step('pudding_later', () => r.advance())
    step('outside', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ bought_pudding: true, bought_bento: true })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['word:いらっしゃいませ', 'word:温める', 'word:袋', 'word:預かる', 'word:ご褒美']))
    expect(seen.length).toBeGreaterThanOrEqual(18)
  })

  it('no-pudding path: chopsticks only, plain total and change, handing money over, ごちそうさま mistake', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // enter
    r.choose(1) // welcome: おはようございます
    expect(nodeOf(r)).toBe('shelf')
    r.advance()
    r.choose(1) // dessert: skip
    r.advance() // register
    expect(r.submit('持ってないです')).toEqual({ correct: true })
    expect(r.submit('そのままで')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('hashi')
    expect(r.submit('一膳お願いします')).toEqual({ correct: true })
    expect(r.submit('いりません')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('total_plain')
    r.advance()
    r.choose(1) // hand it over → etiquette, then on to azukari
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('azukari')
    r.advance()
    expect(nodeOf(r)).toBe('change_plain')
    r.advance()
    r.choose(0) // receipt: 大丈夫です
    r.choose(2) // thanks: ごちそうさまでした → etiquette, back to the choice
    r.advance()
    expect(nodeOf(r)).toBe('thanks')
    r.choose(1)
    expect(nodeOf(r)).toBe('outside') // no pudding line
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.bought_pudding).toBeUndefined()
    expect(r.state.flags.bought_bento).toBe(true)
  })

  const acceptOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n.accept
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
  const nextOf: Record<string, string> = { point_card: 'warm', warm: 'hashi', hashi_spoon: 'bag', hashi: 'bag', bag: 'total_plain' }

  for (const id of ['point_card', 'warm', 'hashi_spoon', 'hashi', 'bag']) {
    it(`${id} accepts every listed answer, in kanji and in kana`, () => {
      const answers = acceptOf(id)
      expect(answers.length).toBeGreaterThanOrEqual(10)
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r)).toBe(nextOf[id])
        }
      }
    })
  }

  it.each([
    ['point_card', 'はい、あります'],
    ['warm', 'はい、お願いします'],
    ['hashi', 'いりません'],
    ['hashi_spoon', '大丈夫です'],
    ['bag', 'はい、お願いします'],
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

  it('prices carry their full reading', () => {
    const t = quest.nodes.total_pudding
    if (t?.type !== 'line') throw new Error('total_pudding is not a line')
    expect(t.text.tokens.find((k) => k.surface === '７９８円')?.reading).toBe('ななひゃくきゅうじゅうはちえん')
  })

  it('day1.yaml plays the konbini right after the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day1.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day1-konbini', location: 'konbini', time: '朝' })
  })
})
