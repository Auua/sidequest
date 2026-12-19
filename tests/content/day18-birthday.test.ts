// Scripted playthrough of the real day18-birthday quest (content/quests/day18/birthday.yaml) with QuestRunner.
// Day 18 at lunch: 中村さん's birthday; the team's scarf and 寄せ書き card, 部長's flowers
// (N（人）にあげる／もらう, N（行事）に).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day18/birthday.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 18,
  completedToday: [],
  taughtToday: [],
  flags,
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
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day18-birthday playthrough', () => {
  it('good path: the plan, the card, the present, the flowers, あげる／もらう answers, cake', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['lunch_cold', 'tanaka_secret', 'tanaka_omou', 'tanaka_card'])
    expect(nodeOf(r)).toBe('write_card')
    r.choose(0)
    walk(r, ['card_done', 'nakamura_back', 'tanaka_give', 'nakamura_scarf', 'nakamura_flowers', 'suzuki_back'])
    expect(nodeOf(r)).toBe('ask_flowers')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('部長にもらったんです')).toEqual({ correct: true })
    walk(r, ['flowers_ok'])
    expect(nodeOf(r)).toBe('ask_gift')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('誕生日プレゼントにマフラーをあげました')).toEqual({ correct: true })
    walk(r, ['gift_ok', 'suzuki_sorry'])
    expect(nodeOf(r)).toBe('tell_suzuki')
    r.choose(1)
    walk(r, ['nakamura_kind', 'cake', 'nakamura_okaeshi', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(21)
    expect(taught).toEqual(
      expect.arrayContaining(['word:寄せ書き', 'word:花束', 'word:お返し', 'grammar:g-ageru-morau', 'grammar:g-gyouji-ni', 'grammar:g-to-omou']),
    )
    expect(taught).not.toContain('word:年')
  })

  it('the grammar lines show Nにもらう／Nにあげる and the occasion with に', () => {
    expect(lineText('tanaka_secret')).toContain('誕生日プレゼントにマフラーを買った')
    expect(lineText('nakamura_flowers')).toContain('部長にもお花をもらった')
    expect(lineText('flowers_ok')).toContain('部長にお花をいただいた')
    expect(lineText('side_nakamura')).toContain('部長にもらった')
    expect(lineText('gift_ok')).toContain('誕生日プレゼントにマフラーをあげた')
    expect(lineText('gift_side')).toContain('中村さんにマフラーをあげた')
    expect(lineText('nakamura_okaeshi')).toContain('お返しに')
  })

  it('slip: only the age joke gets a note, then only the two kind lines', () => {
    const r = start('write_card')
    const card = choiceOf('write_card')
    const slip = card.options.findIndex((o) => o.etiquette)
    expect(card.options[slip]?.text.raw).toContain('年を取りました')
    expect(card.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('card_again')
    const again = choiceOf('card_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('card_done')
      expect(o.text.raw).not.toContain('年を取')
    }
  })

  it('both replies to 鈴木さん go on to 中村さん', () => {
    for (const o of choiceOf('tell_suzuki').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('nakamura_kind')
    }
  })

  it.each([
    ['ask_flowers', '中村さんの誕生日なんです', ['flowers_side', 'side_nakamura'], 'ask_gift'],
    ['ask_flowers', '今日は中村さんの誕生日です', ['flowers_side', 'side_nakamura'], 'ask_gift'],
    ['ask_flowers', '誕生日プレゼントです', ['flowers_side', 'side_nakamura'], 'ask_gift'],
    ['ask_gift', 'マフラーです', ['gift_side'], 'suzuki_sorry'],
    ['ask_gift', 'プレゼントはマフラーです', ['gift_side'], 'suzuki_sorry'],
    ['ask_gift', 'マフラーとカードです', ['gift_side'], 'suzuki_sorry'],
  ])('%s: %s branches, then rejoins', (id, answer, path, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, path)
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_flowers', 'flowers_ok'],
      ['ask_gift', 'gift_ok'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['ask_flowers', '部長があげたんですよ'],
    ['ask_flowers', '今朝、部長にもらったんですよ'],
    ['ask_flowers', '中村さんが部長にもらいました'],
    ['ask_flowers', '部長からのプレゼントです'],
    ['ask_gift', 'みんなでマフラーをあげたんです'],
    ['ask_gift', 'みんなでお金を出して、マフラーを買いました'],
    ['ask_gift', 'マフラーをプレゼントしました'],
    ['ask_flowers', '部長にもらったそうです'],
    ['ask_flowers', '中村さんのお誕生日なので、部長からいただいたんです'],
    ['ask_flowers', '部長にもらったお花です'],
    ['ask_gift', '私たちはお誕生日プレゼントにマフラーを贈りました'],
    ['ask_gift', 'プレゼントはマフラーにしました'],
    ['ask_gift', '田中先輩がマフラーを買ってくれました'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_flowers', 'はい'],
    ['ask_flowers', '部長にあげました'],
    ['ask_gift', 'はい'],
    ['ask_gift', 'マフラーをもらいました'],
    ['ask_flowers', '中村さんは部長に花をあげました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot before the review on day 18', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day18-birthday')
    const day = parseDayYaml(readFileSync('content/days/day18.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day18-birthday')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day18-birthday')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day18-birthday')).toMatchObject({ location: 'office', time: '昼' })
  })
})
