// Scripted playthrough of the real day43-famires quest (content/quests/day43/famires.yaml) with QuestRunner.
// Day 43 night (成人の日), 駅前のファミレス with ハルト (f-m only): his work phone on a holiday (はず), she presses or lets it
// go (famires_outcome), he says he isn't angry (わけじゃない) but explains nothing; 謝ってほしいわけじゃない. Reads
// short_replies (asked | waited, unset → waited).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day43/famires.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 43,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day43-famires playthrough', () => {
  it('asked → pressed: はずだよね, she presses, 怒ってるわけじゃない, 謝ってほしいわけじゃない', () => {
    const r = new QuestRunner(quest, fresh({ short_replies: 'asked' }))
    walk(r, ['invite', 'recall_asked', 'arrive', 'h_hi'])
    r.choose(0)
    walk(r, ['phone', 'phone2'])
    expect(nodeOf(r)).toBe('hazu_q')
    expect(r.submit('ねえ')).toEqual({ correct: false })
    expect(r.submit('今日は休みのはずだよね？')).toEqual({ correct: true })
    walk(r, ['h_work', 'food', 'tired'])
    r.choose(0)
    expect(r.state.flags.famires_outcome).toBe('pressed')
    walk(r, ['h_pressed', 'pressed_after', 'h_sorry'])
    expect(nodeOf(r)).toBe('wake_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('謝ってほしいわけじゃないよ')).toEqual({ correct: true })
    walk(r, ['h_thanks', 'station', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(14)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-hazu-desu', 'grammar:g-wake-dewa-nai', 'grammar:g-kana', 'grammar:g-noni']))
  })

  it('waited → slip → let_go: 別に、怒ってるわけじゃないから', () => {
    const r = new QuestRunner(quest, fresh({ short_replies: 'waited' }))
    walk(r, ['invite', 'recall_waited', 'arrive', 'h_hi'])
    r.choose(1)
    walk(r, ['phone', 'phone2'])
    expect(r.submit('会社から？')).toEqual({ correct: true })
    walk(r, ['h_work', 'food', 'tired'])
    expect(choiceOf('decide').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    expect(r.state.flags.famires_outcome).toBeUndefined()
    r.advance()
    expect(nodeOf(r)).toBe('decide_again')
    const again = choiceOf('decide_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('怒ってるんでしょ'))).toBe(false)
    r.choose(1)
    expect(r.state.flags.famires_outcome).toBe('let_go')
    walk(r, ['h_letgo', 'letgo_after', 'h_sorry'])
    expect(r.submit('気にしないで')).toEqual({ correct: true })
    walk(r, ['h_thanks', 'station', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('unset short_replies reads as waited', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['invite'])
    expect(nodeOf(r)).toBe('recall_waited')
  })

  it('ハルト is tired, not cold: he says he is not angry and explains nothing', () => {
    expect(lineText('h_pressed')).toContain('怒ってるわけじゃない')
    expect(lineText('h_letgo')).toContain('怒ってるわけじゃない')
    for (const id of ['h_hi', 'h_work', 'h_pressed', 'h_letgo', 'h_sorry', 'h_thanks']) {
      const t = lineText(id)
      for (const w of ['先輩', '辞め', '引き継', 'うるさい', 'ほっといて']) expect(t, id).not.toContain(w)
    }
    expect(lineText('phone2')).toContain('休みのはずなのに')
    expect(lineText('tired')).toContain('疲れているはずだ')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['hazu_q', 'h_work'],
      ['wake_q', 'h_thanks'],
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
    ['hazu_q', '今日は休みのはずでしょ？'],
    ['hazu_q', '今日、休みじゃないの？'],
    ['hazu_q', '仕事？今日は休みのはずだよね'],
    ['wake_q', '責めてるわけじゃないよ'],
    ['wake_q', '私も怒ってるわけじゃない'],
    ['wake_q', '謝らなくていいよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['hazu_q', 'うん'],
    ['hazu_q', '明日は休みのはずだよね'],
    ['wake_q', '謝ってほしい'],
    ['wake_q', 'ごめん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the minimums and has its famires 夜 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day43-famires')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day43.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day43-cousin-photos', location: 'home', time: '朝' },
      { quest: 'day43-famires', location: 'famires', time: '夜' },
      { review: true, location: 'home', time: '夜' },
    ])
  }, 120000)
})
