// Scripted playthrough of the real day42-oshiruko quest (content/quests/day42/oshiruko.yaml) with QuestRunner.
// Day 42, 昼 at home (Sun 10 Jan): 鏡開き. 佐藤さん invites her for お汁粉; she may bring the day-27 お餅 from the freezer
// (brought_mochi); 山口さん's New Year greeting (良いお年を is the slip); the 鏡餅's 固さ, the 甘さ (typed; "a little sweet"
// → sweet_salt), the typed thanks, sato +1 and yamaguchi +1; the leftover comes at 夕方.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day42/oshiruko.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 42,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day42-oshiruko playthrough', () => {
  it('main path: brings the お餅, greets 山口さん, ちょうどいいです, thanks; sato and yamaguchi +1', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['bell', 'sato_invite', 'sato_why'])
    r.choose(0)
    expect(nodeOf(r)).toBe('freezer')
    r.choose(0)
    expect(r.state.flags.brought_mochi).toBe(true)
    walk(r, ['sato_mochi_ok', 'room', 'yamaguchi_hi'])
    r.choose(0)
    walk(r, ['kagami', 'engi', 'katasa', 'mochi_grill', 'serve', 'eat'])
    expect(r.submit('甘さがちょうどいいです')).toEqual({ correct: true })
    walk(r, ['sato_glad', 'yamaguchi_talk', 'size'])
    expect(r.submit('ごちそうさまでした。おいしかったです')).toEqual({ correct: true })
    walk(r, ['leftover', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships).toEqual({ sato: 1, yamaguchi: 1 })
    const taught = r.state.taughtToday
    for (const w of ['鏡開き', '鏡餅', 'お汁粉', 'お餅', '冷凍庫', '固い', '包丁', '木槌', '割る', '縁起', '開く', '固さ', '小豆', '甘さ', '広がる', '寒さ', '温かさ', '迷う', '楽しみ', '飾る', '大きさ', '残り']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-sa-meishi'))).toBe(true)
  })

  it('side path: no お餅, the slip, a little too sweet (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['bell', 'sato_invite', 'sato_why'])
    r.choose(1)
    r.choose(1)
    expect(r.state.flags.brought_mochi).toBeUndefined()
    walk(r, ['room', 'yamaguchi_hi'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    r.choose(1)
    walk(r, ['kagami', 'engi', 'katasa', 'serve', 'eat'])
    expect(r.submit('ちょっと甘いです')).toEqual({ correct: true })
    walk(r, ['sweet_salt', 'yamaguchi_talk', 'size'])
    expect(r.submit('ごちそうさまでした')).toEqual({ correct: true })
    walk(r, ['leftover', 'home'])
    expect(r.view().kind).toBe('end')
    for (const w of ['塩昆布', '合う']) expect(r.state.taughtToday.some((t) => t.includes(w)), w).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.greet
    if (c?.type !== 'choice') throw new Error('greet')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    const again = quest.nodes.greet_again
    if (again?.type !== 'choice') throw new Error('greet_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'kagami')).toBe(true)
  })

  it('keeps canon: a day early (the 11th is a work day), the day-27 お餅, the leftover at 夕方', () => {
    expect(textOf('sato_why')).toContain('十一日')
    expect(textOf('sato_why')).toContain('一日早く')
    expect(textOf('freezer')).toContain('年末')
    expect(textOf('leftover')).toContain('夕方')
    for (const id of ['katasa', 'eat', 'taste_q', 'sato_glad', 'size']) expect(textOf(id)).toMatch(/[固甘寒温大]き?か?さ/)
  })

  it.each([
    ['taste_q', 'ちょうどいいです', 'sato_glad'],
    ['taste_q', 'いいえ、ちょうどいい甘さです', 'sato_glad'],
    ['taste_q', '全然甘すぎません', 'sato_glad'],
    ['taste_q', '私には少し甘いです', 'sweet_salt'],
    ['thanks_q', '本当においしかったです', 'leftover'],
    ['thanks_q', 'ごちそうさまでした。ありがとうございました', 'leftover'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['taste_q', 'thanks_q']) {
        const n = q.nodes[id]
        if (n?.type !== 'input') throw new Error(id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['taste_q', 'はい'],
    ['taste_q', 'まずいです'],
    ['taste_q', '熱いです'],
    ['thanks_q', 'ごちそうさま'],
    ['thanks_q', 'ありがとう'],
    ['thanks_q', 'いただきます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the minimums and has its home 昼 slot first, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day42-oshiruko')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day42.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids[0]).toBe('day42-oshiruko')
    expect(ids.indexOf('day42-oshiruko')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day42-oshiruko')).toMatchObject({ location: 'home', time: '昼' })
  }, 120000)
})
