// Scripted playthrough of the real day123-entrance quest (content/quests/day123/entrance.yaml).
// Day 123, 朝 at the office (Thu 1 Apr, 入社式; all profiles): 高橋さん at the lift at nine, the 入社式 at ten, 藤井さん's
// self-introduction, the player's; 藤井さん moves into グリーンハイツ 206 on Saturday. Reads `welcome_sweet` (with a
// fallback). と言います and ようです review. A chummy self-introduction is the slip. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day123/entrance.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 123,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day123-entrance playthrough', () => {
  it.each([
    [0, 'おはようございます。よろしくお願いします', 'taka_road', { welcome_sweet: 'cookies' }, 'gift_cookies', '三階です'],
    [1, 'はじめまして', 'taka_hajime', { welcome_sweet: 'sakura_choco' }, 'gift_choco', '上の階です'],
    [0, 'お待ちしていました', 'taka_road', {}, 'gift_plain', '三階に住んでいます'],
  ] as const)('pick %i, typed %s; the sweet per welcome_sweet; review grammar taught', (pick, greet, afterGreet, flags, gift, floor) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh(flags))
      walk(r, ['open', 'taka_hello'])
      expect(nodeOf(r)).toBe('greet_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(greet)).toEqual({ correct: true })
      if (afterGreet === 'taka_hajime') walk(r, ['taka_hajime'])
      walk(r, ['taka_road'])
      r.choose(pick)
      walk(r, ['office', 'ceremony', 'buchou_welcome', 'fujii_intro1', 'fujii_intro2', 'fujii_nervous', 'buchou_turn'])
      r.choose(pick)
      walk(r, ['senpai_words', 'suzuki_intro', gift, 'fujii_thanks', 'fujii_move', 'surprise'])
      expect(nodeOf(r)).toBe('floor_q')
      expect(r.submit('二階です')).toEqual({ correct: false })
      expect(r.submit(floor)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('neighbour')
      r.choose(pick)
      walk(r, ['fujii_relief', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      for (const g of ['g-to-iimasu', 'g-you-desu']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: a chummy self-introduction gets a note, then only the two polite ones', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'self_intro').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('敬語とか、いらない')
      const r = start(q, 'self_intro')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('intro_again')
      expect(choiceOf(q, 'intro_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'intro_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('senpai_words')
      }
    }
  })

  it('canon in the text: nine at the lift, ten in the meeting room, the facts about 藤井さん, room 206', () => {
    expect(lineOf(other, 'open').text.raw).toMatch(/九時ちょうど.*三階のエレベーター|三階のエレベーター.*九時ちょうど/)
    expect(lineOf(other, 'ceremony').text.raw).toContain('十時。会議室で、入社式')
    expect(lineOf(other, 'fujii_intro1').text.raw).toMatch(/藤井葵.*仙台の大学.*Python/)
    expect(lineOf(other, 'fujii_intro2').text.raw).toMatch(/一人暮らしは初めて.*甘いものと散歩/)
    expect(lineOf(other, 'fujii_move').text.raw).toMatch(/土曜日に引っ越す.*グリーンハイツ.*二〇六号室/)
    expect(lineOf(other, 'surprise').text.raw).toContain('山口さんの隣')
    expect(lineOf(other, 'senpai_words').text.raw).toContain('と言っていました')
    expect(lineOf(other, 'fujii_nervous').text.raw).toContain('緊張しているようだ')
    expect(choiceOf(other, 'self_intro').options[0]?.text.raw).toContain('と言います')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day123.yaml: office 朝, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day123.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day123-entrance', location: 'office', time: '朝' })
  })
})
