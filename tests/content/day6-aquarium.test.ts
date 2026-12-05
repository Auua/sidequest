// Scripted playthrough of the real day6-aquarium quest (content/quests/day6/aquarium.yaml) with QuestRunner.
// day6_plan (day5-aquarium-plan) picks the aquarium date or the zoo with the panda cub (content/news/day6.yaml).
// Carry-over from earlier days: 水族館 (day1-line, day5-aquarium-plan), 動物園 and 赤ちゃん (day5-aquarium-plan) and
// 並ぶ (day1-konbini, day1-super, day4-konbini-oden) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day6/aquarium.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean | string> = {}): StoryState => ({
  day: 6,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Record<string, boolean | string> = { day6_plan: 'aquarium' }) =>
  new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day6-aquarium playthrough', () => {
  it('aquarium path: 招待券 at the window, 何が見える, the jellyfish, 何が聞こえる, いちばん, dinner plan', () => {
    const r = new QuestRunner(quest, fresh({ day6_plan: 'aquarium' }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('aq_arrive', () => r.advance())
    step('aq_ticket', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('招待券で大人2枚お願いします')).toEqual({ correct: true })
    })
    step('aq_ticket_ok', () => r.advance())
    step('aq_tank', () => r.advance())
    step('aq_see', () => {
      expect(r.submit('見える')).toEqual({ correct: false })
      expect(r.submit('サメが見える')).toEqual({ correct: true })
    })
    step('aq_fish', () => r.advance())
    step('aq_jelly', () => r.advance())
    step('aq_photo', () => r.choose(0))
    step('aq_penguin', () => r.advance())
    step('aq_hear', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('波の音が聞こえる')).toEqual({ correct: true })
    })
    step('aq_fav', () => {
      expect(r.submit('いちばん')).toEqual({ correct: false })
      expect(r.submit('クラゲがいちばんよかった')).toEqual({ correct: true })
    })
    step('aq_fav_same', () => r.advance())
    step('out', () => r.choose(0))
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:水族館', // carried over from day1-line
        'word:窓口',
        'word:招待券',
        'word:入場券',
        'word:水槽',
        'word:クラゲ',
        'word:波',
        'grammar:g-mieru-kikoeru',
        'grammar:g-ichiban',
        'grammar:g-kankeisetsu',
      ]),
    )
  })

  it('zoo path: the first line switches the backdrop; tickets, the queue, キリンが見える, the panda cub', () => {
    const r = new QuestRunner(quest, fresh({ day6_plan: 'zoo' }))
    expect(nodeOf(r)).toBe('zoo_arrive')
    expect(lineOf('zoo_arrive').backdrop).toBe('zoo')
    r.advance()
    expect(nodeOf(r)).toBe('zoo_ticket')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('大人2人です')).toEqual({ correct: true })
    r.advance() // zoo_ticket_ok
    expect(nodeOf(r)).toBe('zoo_queue')
    expect(lineOf('zoo_queue').text.raw).toContain('立ち止まらずに')
    r.advance()
    r.advance() // zoo_line
    expect(nodeOf(r)).toBe('zoo_see')
    expect(r.submit('ゾウが見える')).toEqual({ correct: false })
    expect(r.submit('キリンが見えるよ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('zoo_panda')
    expect(lineOf('zoo_panda').text.raw).toContain('パンダの赤ちゃん')
    r.advance()
    r.choose(0) // zoo_stop: walk and shoot
    expect(nodeOf(r)).toBe('zoo_more')
    expect(lineOf('zoo_more').text.raw).toContain('ライオン')
    r.advance()
    expect(nodeOf(r)).toBe('zoo_fav')
    expect(r.submit('キリンかな')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('zoo_fav_other')
    expect(lineOf('zoo_fav_other').text.raw).toContain('木に登ってた赤ちゃん')
    r.advance()
    r.choose(1)
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining(['word:動物園', 'word:赤ちゃん', 'word:並ぶ', 'word:最後尾', 'word:立ち止まる', 'grammar:g-mieru-kikoeru', 'grammar:g-ichiban', 'grammar:g-kankeisetsu']),
    )
  })

  it('いちばん: クラゲ (his favourite too) and the others both count, and branch', () => {
    for (const a of ['クラゲかな', 'やっぱりクラゲ', 'さっき見たクラゲが一番好き', 'くらげ']) {
      const r = start('aq_fav')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('aq_fav_same')
    }
    for (const a of ['ペンギンがいちばんかわいかった', 'イワシの群れがよかった', 'サメ']) {
      const r = start('aq_fav')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('aq_fav_other')
    }
    const z = start('zoo_fav', { day6_plan: 'zoo' })
    expect(z.submit('パンダの赤ちゃんがいちばんかわいかった')).toEqual({ correct: true })
    expect(nodeOf(z)).toBe('zoo_fav_same')
    for (const id of ['aq_fav_same', 'aq_fav_other']) expect(lineOf(id).text.raw).toContain('さっき見たクラゲ')
    expect(lineOf('aq_fish').text.raw).toContain('あそこで泳いでる')
  })

  it('flash photography by the jellyfish is the aquarium slip; stopping in the panda line is the zoo slip', () => {
    const r = start('aq_photo')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('aq_flash')
    r.advance()
    expect(nodeOf(r)).toBe('aq_penguin')
    const z = start('zoo_stop', { day6_plan: 'zoo' })
    z.choose(1)
    expect(z.view()).toMatchObject({ kind: 'feedback' })
    z.advance()
    expect(nodeOf(z)).toBe('zoo_stop_note')
    z.advance()
    expect(nodeOf(z)).toBe('zoo_more')
    for (const id of ['aq_photo', 'zoo_stop']) {
      const c = quest.nodes[id]
      if (c?.type !== 'choice') throw new Error(`${id} is not a choice`)
      expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, true, false])
    }
  })

  for (const id of ['aq_ticket', 'aq_see', 'aq_hear', 'aq_fav', 'zoo_ticket', 'zoo_see', 'zoo_fav']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(5)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['aq_ticket', '大人2枚お願いします'],
    ['aq_ticket', 'この招待券で、大人二人です'],
    ['aq_ticket', 'すみません、招待券の引き換えをお願いします'],
    ['aq_see', '大きなエイが見える'],
    ['aq_see', '魚の群れが泳いでる'],
    ['aq_see', 'あ、サメがいる'],
    ['aq_hear', 'えっと、波の音'],
    ['aq_hear', 'ペンギンの声が聞こえる'],
    ['zoo_ticket', '大人二枚お願いします'],
    ['zoo_ticket', '2人です'],
    ['zoo_ticket', 'おとなふたりです'],
    ['zoo_see', 'キリンが2頭見える'],
    ['zoo_see', '向こうにキリンがいる'],
    ['zoo_fav', 'やっぱりパンダの赤ちゃん'],
    ['zoo_fav', '子パンダ'],
    ['aq_fav', 'サメがかっこよかった'],
    ['aq_ticket', '大人２枚'],
  ])('%s accepts %s', (id, answer) => {
    const flags = id.startsWith('zoo') ? { day6_plan: 'zoo' } : { day6_plan: 'aquarium' }
    expect(start(id, flags).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['aq_ticket', 'はい'],
    ['aq_see', 'うん'],
    ['aq_hear', '聞こえる'],
    ['aq_fav', 'うん'],
    ['zoo_ticket', 'はい'],
    ['zoo_see', 'うん'],
    ['zoo_fav', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day6-aquarium')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day6.yaml plays the date away at the aquarium at noon, after the train and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day6.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day6-aquarium')
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day6-train' })
    expect(day.slots[i]).toEqual({ quest: 'day6-aquarium', location: 'station', time: '昼', away: 'aquarium' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
