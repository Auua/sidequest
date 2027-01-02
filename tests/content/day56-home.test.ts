// Scripted playthrough of the real day56-home quest (content/quests/day56/home.yaml) with QuestRunner.
// Day 56, 夜 at home (Sun 24 Jan, all profiles, phone): back from 雪野温泉, trip photos in the family LINE; で有名 typed as
// review (yuumei_q); sending all eighty photos is the slip; f-m: 母 teases about who she went with, ハルト's sticker last.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day56/home.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (): StoryState => ({
  day: 56,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day56-home playthrough', () => {
  it('main path: four photos, 雪野温泉に行ってきた, 温泉とおそばで有名, the replies', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    r.choose(0)
    walk(r, ['sent', 'mama_wow'])
    expect(nodeOf(r)).toBe('where_q')
    expect(r.submit('スキー')).toEqual({ correct: false })
    expect(r.submit('雪野温泉に行ってきたよ')).toEqual({ correct: true })
    walk(r, ['mama_famous'])
    expect(r.submit('わからない')).toEqual({ correct: false })
    expect(r.submit('温泉とおそばで有名だよ')).toEqual({ correct: true })
    walk(r, ['dad_ski'])
    r.choose(0)
    walk(r, ['dad_reply', 'mama_tease'])
    r.choose(0)
    walk(r, ['obaachan', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-de-yuumei', 'grammar:g-fukugou-doushi']))
  })

  it('a plain 温泉とおそば → famous_plain, where 母 says it with で有名, then rejoins', () => {
    const r = start('yuumei_q')
    expect(r.submit('温泉とおそばが有名')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('famous_plain')
    expect(lineOf(quest, 'famous_plain').text.raw).toContain('で有名')
    r.advance()
    expect(nodeOf(r)).toBe('dad_ski')
  })

  it('slip: all eighty photos gets a note, then only the two good options', () => {
    const r = start('pick')
    expect(choiceOf(quest, 'pick').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('pick_again')
    const again = choiceOf(quest, 'pick_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('全部'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('sent')
  })

  it('f-m: 母 asks who she went with, ハルトの sticker closes; alone: a trip on her own, no ハルト', () => {
    expect(lineOf(quest, 'mama_tease').text.raw).toContain('誰と行った')
    expect(lineOf(alone, 'mama_tease').text.raw).toContain('一人旅')
    expect(choiceOf(quest, 'tease_reply').options.map((o) => o.text.raw).join()).toContain('今度ちゃんと話す')
    expect(lineOf(quest, 'close').text.raw).toContain('ハルト')
    for (const id of Object.keys(alone.nodes)) {
      const n = alone.nodes[id]
      if (n?.type === 'line' || n?.type === 'input') expect(n.text.raw, id).not.toContain('ハルト')
      if (n?.type === 'choice') for (const o of n.options) expect(o.text.raw, id).not.toContain('ハルト')
    }
    const r = new QuestRunner({ ...alone, start: 'tease_reply' }, fresh())
    r.choose(1)
    expect(nodeOf(r)).toBe('obaachan')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['where_q', 'mama_famous'],
      ['yuumei_q', 'dad_ski'],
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
    ['where_q', '週末、雪野温泉に行ってきた', 'mama_famous'],
    ['where_q', '雪野っていう温泉', 'mama_famous'],
    ['yuumei_q', '雪野は温泉とおそばで有名なんだって', 'dad_ski'],
    ['yuumei_q', 'おそばで有名', 'dad_ski'],
    ['yuumei_q', 'おそばがおいしい', 'famous_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['where_q', 'はい'],
    ['where_q', '北川駅'],
    ['yuumei_q', 'ラーメンで有名'],
    ['yuumei_q', '雪'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day56-home')
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day56.yaml: ski, souvenirs, then home with spawn: station, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day56.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day56-ski', 'day56-souvenirs', 'day56-home', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day56-home', location: 'home', time: '夜', spawn: 'station' })
  })
})
