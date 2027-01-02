// Scripted playthrough of the real day43-cousin-photos quest (content/quests/day43/cousin-photos.yaml) with QuestRunner.
// Day 43 morning (成人の日): the family LINE, 母 posts いとこの翔太くん's 成人式 photos; 大人らしい／翔太くんらしい／らしくない;
// the player replies with らしい (or plainly → reply_plain), congratulates 翔太くん; 彼女はできた？ is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day43/cousin-photos.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 43,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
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
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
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

describe('day43-cousin-photos playthrough', () => {
  it('main path: 大人らしくなった, 成人おめでとう, the suit', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mama_photo', 'photo1', 'dad'])
    expect(nodeOf(r)).toBe('reply_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('大人らしくなったね')).toEqual({ correct: true })
    walk(r, ['photo2', 'mama_peace', 'dad_tie', 'mama_tease', 'mama_send', 'open_shota'])
    expect(nodeOf(r)).toBe('congrats_q')
    expect(r.submit('久しぶり')).toEqual({ correct: false })
    expect(r.submit('成人おめでとう！')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('follow')
    r.choose(0)
    walk(r, ['shota_reply'])
    r.choose(0)
    walk(r, ['shota_bye', 'close'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-rashii-tenkei', 'grammar:g-noni', 'grammar:g-te-ageru']))
    expect(r.state.flags).toEqual({})
  })

  it('a plain 大人っぽくなった branches to reply_plain, where 母 says 大人らしくなった, then rejoins', () => {
    const r = start('reply_q')
    expect(r.submit('大人っぽくなったね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('reply_plain')
    expect(lineText(quest, 'reply_plain')).toContain('大人らしく')
    r.advance()
    expect(nodeOf(r)).toBe('photo2')
  })

  it('slip: 彼女はできた？ gets a note, then only the two remaining options', () => {
    const r = start('follow')
    expect(choiceOf('follow').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('follow_again')
    const again = choiceOf('follow_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('彼女'))).toBe(false)
    r.choose(1)
    walk(r, ['shota_reply'])
    r.choose(1)
    walk(r, ['shota_bye', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('翔太くん calls the player ちゃん, or くん for a male player', () => {
    expect(lineText(quest, 'shota_reply')).toContain('{player}ちゃん')
    expect(lineText(male, 'shota_reply')).toContain('{player}くん')
  })

  it('the らしい lines carry the target', () => {
    expect(lineText(quest, 'dad')).toContain('大人らしい')
    expect(lineText(quest, 'mama_peace')).toContain('翔太くんらしい')
    expect(lineText(quest, 'mama_tease')).toContain('らしくない')
    expect(lineText(quest, 'photo2')).toContain('成人式らしい')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['reply_q', 'photo2'],
      ['congrats_q', 'follow'],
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
    ['reply_q', 'すっかり大人らしくなったね', 'photo2'],
    ['reply_q', '大人らしい顔になったね', 'photo2'],
    ['reply_q', 'すっかり大人になったね', 'reply_plain'],
    ['reply_q', 'かっこよくなったね', 'reply_plain'],
    ['reply_q', '立派になったね', 'reply_plain'],
    ['congrats_q', '二十歳おめでとう', 'follow'],
    ['congrats_q', '翔太くん、久しぶり！おめでとう！', 'follow'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['reply_q', 'すごい'],
    ['reply_q', '大人らしくない'],
    ['reply_q', '子どもらしいね'],
    ['congrats_q', 'ありがとう'],
    ['congrats_q', '誕生日おめでとう'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day43-cousin-photos')
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day43.yaml: cousin-photos 朝 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day43.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day43-cousin-photos', location: 'home', time: '朝' })
  })
})
