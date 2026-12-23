// Scripted playthrough of the real day62-tourist quest (content/quests/day62/tourist.yaml) with QuestRunner.
// Day 62, 昼 at the station (Sat 30 Jan, all profiles): a tourist from Finland asks the way to 中央公園; typed 十五分,
// 改札, お国はどちらですか (a plainer question branches) and 「ありがとう」はフィンランド語で何ですか (こんにちは branches).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day62/tourist.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 62,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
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

describe('day62-tourist playthrough', () => {
  it('main path: directions, 十五分, 改札, お国はどちらですか, ありがとう in Finnish', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'ask'])
    r.choose(0)
    walk(r, ['wants'])
    r.choose(0)
    walk(r, ['route_check'])
    expect(r.submit('近いです')).toEqual({ correct: false })
    expect(r.submit('公園まで歩いて十五分ぐらいです')).toEqual({ correct: true })
    walk(r, ['minutes_ok', 'gate_word'])
    expect(r.submit('切符です')).toEqual({ correct: false })
    expect(r.submit('改札です')).toEqual({ correct: true })
    walk(r, ['gate_thanks'])
    expect(r.submit('日本語が上手ですね')).toEqual({ correct: false })
    expect(r.submit('お国はどちらですか')).toEqual({ correct: true })
    walk(r, ['country', 'finland'])
    r.choose(0)
    walk(r, ['yukino_reply'])
    expect(r.submit('ありがとう')).toEqual({ correct: false })
    expect(r.submit('「ありがとう」はフィンランド語で何ですか')).toEqual({ correct: true })
    walk(r, ['kiitos'])
    r.choose(0)
    walk(r, ['after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(20)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-wa-go-de-nan', 'grammar:g-okuni-wa-dochira', 'grammar:g-joshi-mo', 'grammar:g-to-shizen', 'grammar:g-made-madeni']),
    )
  })

  it('slip: katakana English gets a note, then only the two Japanese replies', () => {
    const r = start('greet')
    expect(choiceOf('greet').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    const again = choiceOf('greet_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('イングリッシュ'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('wants')
  })

  it('the second route option and the sauna chat both rejoin', () => {
    const r = start('route')
    r.choose(1)
    expect(nodeOf(r)).toBe('route_check')
    const c = start('chat')
    c.choose(1)
    expect(nodeOf(c)).toBe('sauna')
    expect(lineOf('sauna').text.raw).toContain('家にもホテルにも')
    c.advance()
    expect(nodeOf(c)).toBe('word_q')
  })

  it('a plainer どこから来ましたか → country_plain, which names the polite phrase, then finland', () => {
    const r = start('ask_country')
    expect(r.submit('どこから来ましたか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('country_plain')
    expect(lineOf('country_plain').text.raw).toContain('お国はどちらですか')
    r.advance()
    expect(nodeOf(r)).toBe('finland')
  })

  it('asking for こんにちは → hello_word (モイ, then キートス), then bye', () => {
    const r = start('word_q')
    expect(r.submit('こんにちははフィンランド語で何ですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('hello_word')
    expect(lineOf('hello_word').text.raw).toContain('キートス')
    r.advance()
    expect(nodeOf(r)).toBe('bye')
    r.choose(1)
    expect(nodeOf(r)).toBe('after')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['minutes_q', 'minutes_ok'],
      ['gate_q', 'gate_thanks'],
      ['ask_country', 'country'],
      ['word_q', 'kiitos'],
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
    ['minutes_q', '15分ぐらいです', 'minutes_ok'],
    ['minutes_q', 'ここから歩いて十五分くらいかかります', 'minutes_ok'],
    ['gate_q', '改札口って言います', 'gate_thanks'],
    ['ask_country', 'どちらからいらっしゃいましたか', 'country'],
    ['ask_country', '国はどこですか', 'country_plain'],
    ['word_q', 'フィンランド語でありがとうは何と言いますか', 'kiitos'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['minutes_q', '十分ぐらいです'],
    ['gate_q', 'はい'],
    ['ask_country', 'お名前は'],
    ['word_q', 'ありがとうは英語で何ですか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day62-tourist')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day62.yaml: tourist, haircut (away hair-salon), mama call with spawn: station, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day62.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day62-tourist', 'day62-haircut', 'day62-mama-call', 'review'])
    expect(day.slots[0]).toEqual({ quest: 'day62-tourist', location: 'station', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day62-haircut', location: 'station', away: 'hair-salon', time: '昼' })
    expect(day.slots[2]).toEqual({ quest: 'day62-mama-call', location: 'home', time: '夜', spawn: 'station' })
  })
})
