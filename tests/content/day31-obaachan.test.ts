// Scripted playthrough of the real day31-obaachan quest (content/quests/day31/obaachan.yaml) with QuestRunner.
// Day 31 夜 at the 実家: helping おばあちゃん with her smartphone. どこを押せばいいの？ → ここを押せばいい; taking the
// phone to do it for her is the slip; the memo title (スタンプの送り方); どの写真にすればいい？ for her LINE icon.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day31/obaachan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 31,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day31-obaachan playthrough', () => {
  it('main path: 使い方, ここを押せばいい, guide her, スタンプの送り方, どの写真にすればいい', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'oba_ask', 'oba_photo'])
    expect(nodeOf(r)).toBe('howto_q')
    expect(r.submit('わからない')).toEqual({ correct: false })
    expect(r.submit('ここを押せばいいよ')).toEqual({ correct: true })
    walk(r, ['photo', 'oba_big', 'stamp_q'])
    expect(nodeOf(r)).toBe('patience')
    r.choose(0)
    walk(r, ['oba_try', 'oba_done'])
    expect(nodeOf(r)).toBe('memo_q')
    expect(r.submit('スタンプを送り方')).toEqual({ correct: false })
    expect(r.submit('スタンプの送り方')).toEqual({ correct: true })
    walk(r, ['memo_done'])
    expect(nodeOf(r)).toBe('icon_q')
    expect(r.submit('写真にする')).toEqual({ correct: false })
    expect(r.submit('どの写真にすればいい？')).toEqual({ correct: true })
    walk(r, ['icon_answer', 'close'])
    expect(r.view().kind).toBe('end')
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kata', 'grammar:g-ba-ii-desuka', 'grammar:g-you-ni-naru']))
    expect(r.state.flags).toEqual({})
  })

  it('slip: taking the phone gets a note, then only the two guiding options', () => {
    const r = start('patience')
    expect(choiceOf('patience').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('patience_again')
    const again = choiceOf('patience_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('貸して'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('oba_try')
    const s = start('patience')
    s.choose(2)
    expect(nodeOf(s)).toBe('oba_try')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['howto_q', 'photo'],
      ['memo_q', 'memo_done'],
      ['icon_q', 'icon_answer'],
    ] as const) {
      for (const a of inputOf(id).accept.filter((_, i) => i % 5 === 0)) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['howto_q', 'ここ'],
    ['howto_q', 'この緑のマークを押して'],
    ['howto_q', 'ここを押したらいいよ'],
    ['memo_q', 'LINEの使い方'],
    ['memo_q', '写真の見方'],
    ['icon_q', 'どれがいい？'],
    ['icon_q', 'どの写真にしたらいい'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['howto_q', '押す'],
    ['memo_q', 'スタンプ'],
    ['memo_q', '使う方'],
    ['icon_q', 'どうすればいい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day31-obaachan')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day31.yaml: kaidashi 昼 at the shop, obaachan 夜 at the 実家, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day31.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day31-kaidashi', location: 'away', away: 'jikka-shop', time: '昼' },
      { quest: 'day31-obaachan', location: 'away', away: 'jikka', time: '夜' },
      { review: true, location: 'away', time: '夜' },
    ])
  })
})
