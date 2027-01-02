// Scripted playthrough of the real day16-family-tickets quest (content/quests/day16/family-tickets.yaml) with QuestRunner.
// Day 16 night: the family group LINE. 父 (stiff 敬語) thanks her for the 地酒 and asks whether she has bought the
// shinkansen ticket (まだ〜ていない); 母 teases him about his 年賀状; 父 offers to pick her up at the station.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day16/family-tickets.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 16,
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
const lineText = (id: string): string => {
  const n = quest.nodes[id]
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

describe('day16-family-tickets playthrough', () => {
  it('not yet: まだ買ってない, she books a seat tonight, 父 picks her up (return_day 29)', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29 }))
    walk(r, ['photo', 'dad_thanks'])
    expect(nodeOf(r)).toBe('mama_tease')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('もう一本はお正月まで残しといてね')).toEqual({ correct: true })
    walk(r, ['dad_keep'])
    expect(nodeOf(r)).toBe('ask_ticket')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('まだ買ってない')).toEqual({ correct: true })
    walk(r, ['mama_rush'])
    expect(nodeOf(r)).toBe('buy_now')
    expect(r.submit('わかった')).toEqual({ correct: false })
    expect(r.submit('今夜取っとく')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('bought_q')
    r.choose(1)
    walk(r, ['relief_aisle', 'tease'])
    expect(r.state.flags.tickets_bought).toBe(true)
    expect(nodeOf(r)).toBe('dad_write')
    expect(r.submit('お父さんも早めにね')).toEqual({ correct: true })
    walk(r, ['offer'])
    expect(nodeOf(r)).toBe('pickup')
    r.choose(0)
    expect(r.state.flags.dad_pickup).toBe(true)
    walk(r, ['pickup_yes', 'stamp_out', 'mama_last'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-mada-te-inai', 'grammar:g-mou-mada', 'grammar:g-te-oku']))
  })

  it('already bought: the branch skips the booking and rejoins at the tease', () => {
    const r = start('ask_ticket')
    expect(r.submit('うん、行きも帰りももう買ったよ')).toEqual({ correct: true })
    walk(r, ['all_bought', 'tease'])
    expect(r.state.flags.tickets_bought).toBe(true)
    expect(nodeOf(r)).toBe('dad_write')
  })

  it('return_day 28 names the late arrival; any other value or unset gets the day-neutral offer', () => {
    for (const [flags, want] of [
      [{ return_day: 28 }, 'offer_28'],
      [{ return_day: 29 }, 'offer'],
      [{ return_day: 31 }, 'offer'],
      [{}, 'offer'],
    ] as const) {
      const r = start('dad_write', flags)
      expect(r.submit('頑張ってね')).toEqual({ correct: true })
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
    }
    expect(lineText('offer_28')).toContain('２８日')
    expect(lineText('offer')).not.toMatch(/[0-9０-９]+日/)
  })

  it('slip: 迎えはいらない gets a note, then only the two kind replies; declining sets dad_pickup false', () => {
    const r = start('pickup')
    expect(choiceOf('pickup').options[2]?.etiquette?.ja.raw).toContain('いらない')
    expect(choiceOf('pickup').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('pickup_again')
    const again = choiceOf('pickup_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('いらない'))).toBe(false)
    r.choose(1)
    expect(r.state.flags.dad_pickup).toBe(false)
    walk(r, ['pickup_no', 'stamp_out', 'mama_last'])
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['mama_tease', 'dad_keep'],
      ['ask_ticket', 'mama_rush'],
      ['buy_now', 'bought_q'],
      ['dad_write', 'offer'], // through the rd_28 branch, return_day unset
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
    ['ask_ticket', 'まだ買ってないよ', 'mama_rush'],
    ['ask_ticket', '帰りはまだ', 'mama_rush'],
    ['ask_ticket', '行きは取ったけど、帰りはまだ買ってない', 'mama_rush'],
    ['ask_ticket', 'まだ買っていません', 'mama_rush'],
    ['ask_ticket', 'もう買ったよ', 'all_bought'],
    ['ask_ticket', '全部取った', 'all_bought'],
    ['mama_tease', 'よかった', 'dad_keep'],
    ['mama_tease', 'お父さん、飲みすぎないでね', 'dad_keep'],
    ['buy_now', '今から取るね', 'bought_q'],
    ['buy_now', 'わかった、今夜取っとく', 'bought_q'],
    ['mama_tease', '喜んでくれてよかった', 'dad_keep'],
    ['mama_tease', 'どういたしまして', 'dad_keep'],
    ['mama_tease', 'よかった。お正月まで残しといてね', 'dad_keep'],
    ['ask_ticket', 'まだ取れてない', 'mama_rush'],
    ['ask_ticket', '行きは買ってあるけど、帰りはまだ', 'mama_rush'],
    ['ask_ticket', '行きも帰りも、もう取ってある', 'all_bought'],
    ['buy_now', '今日中に取っとく', 'bought_q'],
    ['buy_now', 'わかりました、今から取ります', 'bought_q'],
    ['dad_write', 'お父さんこそ早めにね', 'offer'],
    ['dad_write', '早めに書いたほうがいいです（笑）', 'offer'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['mama_tease', 'うん'],
    ['ask_ticket', 'うん'],
    ['ask_ticket', 'まだ買わなかった'],
    ['buy_now', 'わかった'],
    ['buy_now', 'はーい'],
    ['buy_now', 'うん、そうする'], // answers 〜たほうがいい but skips the drilled 〜ておく
    ['dad_write', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day16-family-tickets')
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day16.yaml has the quest at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day16.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day16-family-tickets')
    expect(day.slots[i]).toEqual({ quest: 'day16-family-tickets', location: 'home', time: '夜' })
    expect(i).toBe(day.slots.length - 2)
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
