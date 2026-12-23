// Scripted playthrough of the real day52-trip-plan quest (content/quests/day52/trip-plan.yaml) with QuestRunner.
// Day 52 夜 at home (f-m only): LINE with ハルト planning 雪野温泉. って as topic (雪野温泉って知ってる？, her typed スキー場って
// 近いの？) and quote (大輔が…って言ってた, her typed 天気予報で、週末も雪だって言ってた); どっちでもいい is the slip; she will call
// 旅館「やまゆり」 tomorrow.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day52/trip-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 52,
  completedToday: ['day52-demo'],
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day52-trip-plan playthrough', () => {
  it('main path: デモ、うまくいった, って as topic and quote, she will call tomorrow', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'h_work'])
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('デモ、うまくいった')).toEqual({ correct: true })
    walk(r, ['h_good', 'h_onsen'])
    r.choose(0)
    walk(r, ['h_info'])
    expect(r.submit('スキー')).toEqual({ correct: false })
    expect(r.submit('スキー場って近いの？')).toEqual({ correct: true })
    walk(r, ['h_ski'])
    r.choose(1)
    walk(r, ['h_stay'])
    r.choose(0)
    walk(r, ['h_ryokan'])
    expect(r.submit('週末は晴れだって')).toEqual({ correct: false })
    expect(r.submit('天気予報で、週末も雪だって言ってた')).toEqual({ correct: true })
    walk(r, ['h_snow', 'book_ask'])
    expect(r.submit('ハルトが電話して')).toEqual({ correct: false })
    expect(r.submit('じゃあ、明日、私が電話する')).toEqual({ correct: true })
    walk(r, ['h_thanks', 'bed', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(10)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-tte', 'grammar:g-dake-da']))
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships.partner).toBe(1)
  })

  it('a tired first answer branches to h_tired and rejoins at h_onsen', () => {
    const r = start('demo_q')
    expect(r.submit('今日は疲れた')).toEqual({ correct: true })
    walk(r, ['h_tired'])
    expect(nodeOf(r)).toBe('h_onsen')
  })

  it('slip: どっちでもいい gets a note, then only the two warm replies (partner +1)', () => {
    const r = start('stay_choice')
    expect(choiceOf('stay_choice').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('stay_again')
    const again = choiceOf('stay_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t === 'どっちでもいい。')).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('h_ryokan')
    expect(r.state.relationships.partner).toBe(1)
  })

  it('the plan carries the canon (ruling 2)', () => {
    expect(lineText('h_onsen')).toContain('雪野温泉って知ってる？')
    expect(lineText('h_info')).toContain('特急で二時間')
    expect(lineText('h_info')).toContain('北川駅')
    expect(lineText('h_ski')).toContain('バスで十分')
    expect(lineText('h_ryokan')).toContain('「やまゆり」っていう旅館')
    expect(lineText('h_thanks')).toContain('一泊')
    expect(lineText('h_thanks')).toContain('二人')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['demo_q', 'h_good'],
      ['tte_q', 'h_ski'],
      ['quote_q', 'h_snow'],
      ['book_q', 'h_thanks'],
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
    ['tte_q', '雪野温泉ってスキーもできるの？', 'h_ski'],
    ['quote_q', '向こうは週末も雪だって', 'h_snow'],
    ['book_q', '予約は私に任せて', 'h_thanks'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['demo_q', 'デモ、失敗した'],
    ['tte_q', '温泉って近いの'],
    ['quote_q', '週末も雨だって'],
    ['book_q', '大丈夫'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('f-m only, meets the minimums, home 夜 slot after the demo', () => {
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day52.yaml', 'utf8'))
    expect(day.slots.slice(0, 2)).toEqual([
      { quest: 'day52-demo', location: 'office', time: '昼' },
      { quest: 'day52-trip-plan', location: 'home', time: '夜' },
    ])
  })
})
