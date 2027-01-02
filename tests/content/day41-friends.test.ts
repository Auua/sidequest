// Scripted playthrough of the real day41-friends quest (content/quests/day41/friends.yaml) with QuestRunner.
// Day 41, 夜 at まるや (f-m): meeting 大輔 and 彩, the greeting slip, the drink order (ウーロン茶 / ビール), typed
// 忙しいみたい／忙しいようです about ハルト (a plain answer → daisuke_plain), and the flags friends_drink and met_friends.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day41/friends.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 41,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day41-friends playthrough', () => {
  it('main path: polite greeting, ウーロン茶, 忙しいみたい', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'nervous', 'intro'])
    r.choose(0)
    walk(r, ['daisuke_hi', 'aya_hi'])
    expect(r.submit('お酒はあまり強くないから、ウーロン茶にする')).toEqual({ correct: true })
    walk(r, ['drink_oolong', 'kanpai', 'daisuke_care', 'brother', 'aya_brother'])
    expect(r.submit('最近、ちょっと忙しいみたい')).toEqual({ correct: true })
    walk(r, ['aya_nurse', 'haruto_ok', 'travel'])
    r.choose(0)
    expect(nodeOf(r)).toBe('aya_tea')
    r.advance()
    r.choose(0)
    walk(r, ['time_up', 'walk'])
    r.choose(0)
    walk(r, ['bye'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ friends_drink: 'oolong', met_friends: true })
    expect(r.state.relationships.partner).toBe(1)
    const taught = r.state.taughtToday
    for (const w of ['振る', '緊張', '彼女', '紹介', 'やっと', '敬語', 'タメ口', 'どんどん', '注文', '残す', 'お兄さん', '兄弟', '旅行会社', '世話', '看護師', '顔色', '年明け', '重なる', '落ち着く', '温泉', '交換', '送る', '別れる']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-you-desu', 'g-mitai', 'g-te-miru']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the slip, ビール, a plain answer', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'nervous', 'intro'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    r.choose(1)
    walk(r, ['daisuke_hi', 'aya_hi'])
    expect(r.submit('じゃあ、私もビールで')).toEqual({ correct: true })
    walk(r, ['drink_beer', 'kanpai', 'daisuke_care', 'brother', 'aya_brother'])
    expect(r.submit('忙しいって言ってた')).toEqual({ correct: true })
    walk(r, ['daisuke_plain', 'aya_nurse', 'haruto_ok', 'travel'])
    r.choose(1)
    r.advance()
    r.choose(1)
    walk(r, ['time_up', 'walk'])
    r.choose(1)
    walk(r, ['bye'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ friends_drink: 'beer', met_friends: true })
    expect(r.state.relationships.partner ?? 0).toBe(0)
    expect(r.state.taughtToday.some((t) => t.includes('生'))).toBe(true)
    expect(r.state.taughtToday.some((t) => t.includes('g-you-desu'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two polite greetings', () => {
    const greet = quest.nodes.greet
    if (greet?.type !== 'choice') throw new Error('greet')
    expect(greet.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(greet.options[2]?.etiquette).toBeTruthy()
    const again = quest.nodes.greet_again
    if (again?.type !== 'choice') throw new Error('greet_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(greet.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'daisuke_hi')).toBe(true)
  })

  it('keeps canon: まるや at 七時, 大輔 at a travel agency, 彩 a nurse, ハルト tired from work', () => {
    expect(textOf('arrive')).toContain('七時少し前')
    expect(textOf('arrive')).toContain('まるや')
    expect(textOf('aya_brother')).toContain('旅行会社')
    expect(textOf('aya_nurse')).toContain('看護師')
    expect(textOf('haruto_ok')).toContain('プロジェクトがいくつか重なってる')
    expect(textOf('time_up')).toContain('九時半')
  })

  it.each([
    ['order', 'ウーロン茶がいいな', 'drink_oolong'],
    ['order', 'お酒弱いから、ウーロン茶で', 'drink_oolong'],
    ['order', '生ビールで', 'drink_beer'],
    ['order', '最初の一杯だけビールにする', 'drink_beer'],
    ['ask_haruto', '仕事が忙しいようです', 'aya_nurse'],
    ['ask_haruto', '最近、疲れてるみたい', 'aya_nurse'],
    ['ask_haruto', '大変みたいです', 'aya_nurse'],
    ['ask_haruto', '忙しいらしい', 'daisuke_plain'],
    ['ask_haruto', '忙しそうです', 'daisuke_plain'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['order', 'ask_haruto']) {
      const n = inputOf(id)
      const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
      for (const [answers, next] of groups) {
        for (const a of answers) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  })

  it.each([
    ['order', 'いいよ'],
    ['order', '大丈夫'],
    ['order', 'はい'],
    ['order', '日本酒'],
    ['ask_haruto', 'はい'],
    ['ask_haruto', '元気です'],
    ['ask_haruto', '暇みたい'],
    ['ask_haruto', 'わからない'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the authoring minimums and has its izakaya 夜 slot after the laundry, before the review', () => {
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.en).not.toContain('{player}')
    const day = parseDayYaml(readFileSync('content/days/day41.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day41-friends')).toBeGreaterThan(ids.indexOf('day41-laundry'))
    expect(ids.indexOf('day41-friends')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day41-friends')).toMatchObject({ location: 'station', away: 'izakaya', time: '夜' })
  })
})
