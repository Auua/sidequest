// Scripted playthrough of the real day1-cooking quest (content/quests/day1/cooking.yaml) with QuestRunner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest, RichText } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })

beforeAll(async () => {
  quest = await compileFixture(readFileSync('content/quests/day1/cooking.yaml', 'utf8'), 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-cooking playthrough', () => {
  it('salad path: wrong first step, 大さじ３, a teaspoon more, 立て箸 mistake, いただきます／ごちそうさまでした', () => {
    const r = new QuestRunner(quest, fresh({ bought_half_price_salad: true }))
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('hungry', () => r.advance())
    step('start', () => r.advance())
    step('recipe', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('cut', () => r.choose(1)) // skins and all → self-correction, back to the choice
    step('cut_oops', () => r.advance())
    step('cut', () => r.choose(0))
    step('onion', () => r.advance())
    step('fry', () => r.advance())
    step('season', () => {
      expect(r.submit('大さじ２')).toEqual({ correct: false }) // that's the sugar
      expect(r.hintLevel()).toBe(1)
      expect(r.submit('大さじ３')).toEqual({ correct: true })
    })
    step('season_done', () => r.advance())
    step('taste', () => r.choose(0))
    step('taste_good', () => r.advance())
    step('serve', () => r.advance())
    step('salad', () => r.advance())
    step('itadaki', () => {
      expect(r.submit('ごちそうさまでした')).toEqual({ correct: false }) // that's for after the meal
      expect(r.submit('いただきます')).toEqual({ correct: true })
    })
    step('eat_good', () => r.advance())
    step('phone', () => {
      r.choose(1) // chopsticks stood in the rice → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('phone', () => r.choose(0))
    step('phone_check', () => r.advance())
    step('gochiso', () => expect(r.submit('ごちそうさまでした')).toEqual({ correct: true }))
    step('leftover', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ made_nikujaga: true })
    expect(r.state.flags.nikujaga_salty).toBeUndefined()
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-te-sequence', 'word:炒める', 'word:煮る', 'word:大さじ', 'word:小さじ', 'word:箸置き']))
    expect(seen.length).toBeGreaterThanOrEqual(20)
  })

  it('salty path without the salad: too much soy sauce, 渡し箸 (feedback, then on), short ごちそうさま', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // hungry
    r.advance() // start
    r.advance() // recipe
    r.choose(0) // cut
    r.advance() // onion
    r.advance() // fry
    expect(r.submit('おおさじさんばい')).toEqual({ correct: true })
    r.advance() // season_done
    expect(nodeOf(r)).toBe('taste')
    r.choose(1) // another 大さじ３
    expect(nodeOf(r)).toBe('taste_salty')
    r.advance()
    expect(r.state.flags.nikujaga_salty).toBe(true)
    r.advance() // serve
    expect(nodeOf(r)).toBe('itadaki') // no salad bought
    expect(r.submit('いただきまーす')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('eat_salty')
    r.advance()
    r.choose(2) // 渡し箸 → etiquette, then on to the phone
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('phone_check')
    r.advance()
    expect(r.submit('ごちそうさま')).toEqual({ correct: true })
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toMatchObject({ nikujaga_salty: true, made_nikujaga: true })
  })

  it('leaving it as it is goes straight to serving', () => {
    const r = new QuestRunner({ ...quest, start: 'taste' }, fresh())
    r.choose(2)
    expect(nodeOf(r)).toBe('serve')
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

  for (const id of ['season', 'itadaki', 'gochiso']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.branches ?? []).toEqual([])
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          const next = quest.nodes[n.next]?.type === 'branch' ? nodeOf(start(n.next)) : n.next
          expect(nodeOf(r), `${id}: ${typed}`).toBe(next)
        }
      }
    })
  }

  it.each([
    ['season', '大さじ２'],
    ['season', '小さじ３'],
    ['itadaki', 'ごちそうさまでした'],
    ['gochiso', 'いただきます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it.each([
    ['season', '大さじ3'],
    ['season', '45ml'],
    ['season', 'おおさじさん'],
    ['season', '大さじ３杯入れる'],
    ['itadaki', '頂きます'],
    ['itadaki', '頂きまーす'],
    ['itadaki', '頂きます、おいしそう'],
    ['gochiso', 'ご馳走様でした'],
    ['gochiso', 'ご馳走様'],
    ['gochiso', 'ご馳走さま'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(nodes.filter((n) => n.type === 'input').length).toBeGreaterThanOrEqual(3)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    expect(nodes.some((n) => n.type === 'line' && n.style === 'document')).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  })

  const reading = (rt: RichText | undefined, surface: string) => rt?.tokens.find((k) => k.surface === surface)?.reading
  const node = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
    return n
  }

  it('the recipe counters and amounts carry their full reading', () => {
    const t = node('recipe').text
    expect(reading(t, '２人分')).toBe('ふたりぶん')
    expect(reading(t, '１本')).toBe('いっぽん')
    expect(reading(t, '１個')).toBe('いっこ')
    expect(reading(t, '２００グラム')).toBe('にひゃくぐらむ')
    expect(reading(t, '２００ｍｌ')).toBe('にひゃくみりりっとる')
    expect(reading(t, '１５分')).toBe('じゅうごふん')
    expect(reading(t, '大さじ')).toBe('おおさじ')
    expect(reading(t, '調味料')).toBe('ちょうみりょう')
    expect(reading(t, '一口大')).toBe('ひとくちだい')
    expect(reading(t, 'くし形')).toBe('くしがた')
    expect(reading(node('recipe').hints.note, '熱する')).toBe('ねっする')
    expect(reading(node('recipe').hints.note, '１５ｍｌ')).toBe('じゅうごみりりっとる')
    expect(inputOf('season').accept.find((a) => a.raw === '大さじ三杯')?.readingNorm).toBe('おおさじさんばい')
    expect(inputOf('season').accept.find((a) => a.raw === '４５ｍｌ')?.readingNorm).toBe('よんじゅうごみりりっとる')
  })

  it('other kuromoji misreadings are fixed', () => {
    expect(reading(node('hungry').text, '空い')).toBe('すい') // お腹が空いた, not あいた
    expect(reading(node('taste').text, '竹串')).toBe('たけぐし')
    expect(reading(node('leftover').text, '一晩')).toBe('ひとばん')
    expect(reading(node('itadaki').hints.note, '一人')).toBe('ひとり')
    expect(reading(node('cut').hints.note, '二人')).toBe('ふたり')
    const phone = quest.nodes.phone
    if (phone?.type !== 'choice') throw new Error('phone is not a choice')
    expect(reading(phone.options[1]?.etiquette?.ja, '立て箸')).toBe('たてばし')
    expect(reading(phone.options[2]?.etiquette?.ja, '渡し箸')).toBe('わたしばし')
  })

  it('cut_oops says to peel and cut first', () => {
    expect(node('cut_oops').text?.raw).toContain('先に皮をむいて、切らないと。')
  })
})
