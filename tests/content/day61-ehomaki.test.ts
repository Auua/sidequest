// Scripted playthrough of the real day61-ehomaki quest (content/quests/day61/ehomaki.yaml) with QuestRunner.
// Day 61, 昼: reserving an 恵方巻 for 節分 at the town konbini; ますように, てくださいませんか.
// Sets ehomaki_size (half | whole), ehomaki_kind (classic | seafood), ehomaki_wish (work | family | year | haruto). Reads none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day61/ehomaki.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 61,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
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
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day61-ehomaki playthrough', () => {
  it('good path: half size, classic, a wish, the polite request; flags set', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'poster', 'think'])
    expect(nodeOf(r)).toBe('size')
    r.choose(0)
    expect(nodeOf(r)).toBe('till')
    r.choose(0)
    walk(r, ['clerk_form'])
    expect(nodeOf(r)).toBe('order')
    expect(r.submit('ハーフでお願いします')).toEqual({ correct: false })
    expect(r.submit('定番でお願いします')).toEqual({ correct: true })
    walk(r, ['kind_classic', 'custom', 'clerk_wish'])
    expect(nodeOf(r)).toBe('wish')
    r.choose(1)
    walk(r, ['wish_line', 'clerk_time', 'worry'])
    expect(nodeOf(r)).toBe('request')
    expect(r.submit('取っておきます')).toEqual({ correct: false })
    expect(r.submit('遅くなるかもしれないので、夜まで取っておいてくださいませんか')).toEqual({ correct: true })
    walk(r, ['clerk_ok', 'pay', 'back'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ ehomaki_size: 'half', ehomaki_kind: 'classic', ehomaki_wish: 'family' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:恵方巻', 'word:恵方', 'word:願い事', 'word:叶う', 'word:控え', 'word:祈る', 'grammar:g-masu-you-ni', 'grammar:g-te-kudasaimasen-ka']),
    )
  })

  it('seafood branches to kind_seafood and sets ehomaki_kind = seafood', () => {
    const r = start('order')
    expect(r.submit('海鮮のハーフでお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('kind_seafood')
    r.advance()
    expect(nodeOf(r)).toBe('custom')
    expect(r.state.flags).toEqual({ ehomaki_kind: 'seafood' })
  })

  it('a whole roll sets ehomaki_size = whole', () => {
    const r = start('size')
    r.choose(1)
    expect(nodeOf(r)).toBe('till')
    expect(r.state.flags).toEqual({ ehomaki_size: 'whole' })
  })

  it('slip: only having the roll cut gets a note, then only the two good options', () => {
    const size = choiceOf('size')
    const slip = size.options.findIndex((o) => o.etiquette)
    expect(size.options[slip]?.text.raw).toContain('半分に切ってもらおう')
    expect(size.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('size')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('size_again')
    const again = choiceOf('size_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette, o.effects])).toEqual(
      size.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'till', undefined, o.effects]),
    )
  })

  it('asking whether coming late is OK branches to clerk_late, then clerk_ok', () => {
    const r = start('request')
    expect(r.submit('十九時を過ぎても大丈夫ですか')).toEqual({ correct: true })
    walk(r, ['clerk_late'])
    expect(nodeOf(r)).toBe('clerk_ok')
  })

  it('the wish: three options for every profile, a fourth about ハルト only in f-m', () => {
    const wishes = (q: CompiledQuest) => choiceOf('wish', q).options.map((o) => o.effects?.flags?.ehomaki_wish)
    expect(wishes(quest)).toEqual(['work', 'family', 'year', 'haruto'])
    expect(wishes(alone)).toEqual(['work', 'family', 'year'])
    expect(choiceOf('wish', alone).options.some((o) => o.text.raw.includes('ハルト'))).toBe(false)
    for (const o of choiceOf('wish').options) expect(o.text.raw).toContain('ますように')
  })

  it('the other choices are all fine', () => {
    for (const id of ['till', 'wish']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('till').options.map((o) => o.next)).toEqual(['clerk_form', 'clerk_form'])
  })

  it('the grammar lines show ますように, ように祈る and てくださいませんか; the poster shows the 恵方 and every kind × size', () => {
    expect(lineText('clerk_wish')).toContain('いい一年になりますように')
    expect(lineText('back')).toContain('叶うように祈りながら')
    expect(lineText('worry')).toContain('取っておいてくださいませんか')
    const poster = lineText('poster')
    for (const s of ['北北西', '二月三日（水）', '十一時〜十九時', '定番恵方巻', '海鮮恵方巻', 'ハーフ']) expect(poster).toContain(s)
  })

  it.each([
    ['order', 'kind_classic'],
    ['request', 'clerk_ok'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
    for (const b of n.branches ?? []) for (const a of b.accept) {
      const r = start(id)
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe(b.next)
    }
  })

  it.each(['はい', '一本', 'ハーフ', '恵方巻', 'お願いします'])('order rejects %s', (answer) => {
    expect(start('order').submit(answer)).toEqual({ correct: false })
  })

  it.each(['はい', '大丈夫です', '十九時まで', '取っておきます', '遅くなります'])('request rejects %s', (answer) => {
    expect(start('request').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 61 at the konbini 昼, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day61-ehomaki')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day61.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day61-ehomaki')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day61-ehomaki')).toMatchObject({ location: 'konbini', time: '昼' })
  })
})
