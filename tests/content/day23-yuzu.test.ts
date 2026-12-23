// Scripted playthrough of the real day23-yuzu quest (content/quests/day23/yuzu.yaml) with QuestRunner.
// Day 23, 夕方 at the supermarket: 冬至, ゆず and かぼちゃ; 佐藤さん recommends tonight's ゆず湯 at the 銭湯. Typed こんばんは
// and the thanks, and the slip (calling the 銭湯 old and dirty).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day23/yuzu.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 23,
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
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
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

describe('day23-yuzu playthrough', () => {
  it('main path: two ゆず, こんばんは, "never been", 佐藤さんの tips, the thanks', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'pop'])
    r.choose(0)
    walk(r, ['sato_call'])
    expect(r.submit('佐藤さん、こんばんは')).toEqual({ correct: true })
    walk(r, ['sato_kabocha', 'sato_sento'])
    expect(nodeOf(r)).toBe('sento_q')
    r.choose(0)
    walk(r, ['sato_recommend', 'sato_tips', 'sato_time', 'decide'])
    expect(r.submit('教えてくださって、ありがとうございます。今夜、行ってみます')).toEqual({ correct: true })
    walk(r, ['sato_bye', 'checkout'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    for (const w of ['寄る', 'ゆず', 'かぼちゃ', '冬至', 'ゆず湯', '越す', '十分', '挨拶', '丸ごと', '煮物', '銭湯', '今夜', '浮く', '香り', '芯', '温まる', '番台', '石けん', '借りる', '過ぎる', '近所', '楽しみ', 'お礼', '煮る', '払う']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-to-shizen', 'g-nara', 'g-tara', 'g-ta-hou-ga-ii', 'g-counters', 'g-temo']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: three ゆず, こんにちは, the slip, then the remaining answers', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['arrive', 'pop'])
    r.choose(1)
    walk(r, ['sato_call'])
    expect(r.submit('こんにちは')).toEqual({ correct: true })
    walk(r, ['sato_kabocha', 'sato_sento'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('sento_again')
    r.choose(1)
    walk(r, ['sato_recommend', 'sato_tips', 'sato_time', 'decide'])
    expect(r.submit('ありがとうございます')).toEqual({ correct: true })
    walk(r, ['sato_bye', 'checkout'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('困る'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two others', () => {
    const q = quest.nodes.sento_q
    if (q?.type !== 'choice') throw new Error('sento_q')
    expect(q.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(q.options[2]?.etiquette).toBeTruthy()
    const again = quest.nodes.sento_again
    if (again?.type !== 'choice') throw new Error('sento_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette && o.next === 'sato_recommend')).toBe(true)
  })

  it('keeps the news, 佐藤さん and the 銭湯 tips consistent', () => {
    expect(textOf(quest, 'arrive')).toContain('冬至')
    expect(textOf(quest, 'sato_sento')).toContain('今夜は、そこの銭湯もゆず湯')
    expect(textOf(quest, 'sato_tips')).toContain('タオルは番台で借りられる')
    expect(textOf(quest, 'sato_time')).toContain('九時を過ぎたら')
  })

  it.each([
    ['greet', 'あ、佐藤さん、こんばんは', 'sato_kabocha'],
    ['greet', 'はい、仕事の帰りです', 'sato_kabocha'],
    ['thanks', '教えていただいて、ありがとうございました', 'sato_bye'],
    ['thanks', 'じゃあ、今夜行ってみます', 'sato_bye'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['greet', 'thanks']) {
        const n = inputOf(q, id)
        for (const a of n.accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id, q)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(n.next)
          }
        }
      }
    }
  })

  it.each([
    ['greet', 'はい'],
    ['greet', 'おはようございます'],
    ['thanks', 'はい'],
    ['thanks', '行きます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its super 夕方 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day23-yuzu')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day23.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day23-yuzu')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day23-yuzu')).toMatchObject({ location: 'super', time: '夕方' })
  }, 120000)
})
