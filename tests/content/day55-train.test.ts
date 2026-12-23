// Scripted playthrough of the real day55-train quest (content/quests/day55/train.yaml) with QuestRunner.
// Day 55 morning: the 特急 to 雪野温泉 (alone; f-m with ハルト), someone in her reserved seat (typed), the 車掌さん and
// the platform at 北川 (typed 何番線), 母's call (etiquette: talking in the seat), the 雪野線 through the snow, and
// 母's どこを走ってるの？ (typed: 雪の中を走ってる; Nを＋移動動詞).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day55/train.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 55,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-f')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (!n || !('text' in n) || !n.text) throw new Error(`${id} has no text`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day55-train playthrough', () => {
  for (const [name, q] of [['f-m', () => quest], ['f-f', () => alone]] as const) {
    it(`${name}: the full path via the vestibule call to the arrival`, () => {
      const r = new QuestRunner(q(), fresh())
      walk(r, ['platform', 'ticket', 'board'])
      expect(nodeOf(r)).toBe('seat_q')
      expect(r.submit('どいてください')).toEqual({ correct: false })
      expect(r.submit('すみません、そこは私の席だと思うんですが')).toEqual({ correct: true })
      walk(r, ['seat_ok', 'luggage', 'depart', 'conductor'])
      expect(nodeOf(r)).toBe('ask_transfer')
      expect(r.submit('何番線')).toEqual({ correct: false })
      expect(r.submit('雪野線は何番線ですか')).toEqual({ correct: true })
      walk(r, ['transfer_answer'])
      expect(nodeOf(r)).toBe('phone')
      r.choose(0)
      walk(r, ['deck_call', 'kitagawa', 'local', 'local_depart', 'tunnel', 'photo'])
      expect(nodeOf(r)).toBe('mama_where')
      expect(r.submit('雪の中で走ってる')).toEqual({ correct: false })
      expect(r.submit('雪の中を走ってる')).toEqual({ correct: true })
      walk(r, ['mama_reply', 'arrive'])
      expect(r.view().kind).toBe('end')

      const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
      expect(words.length).toBeGreaterThanOrEqual(18)
      expect(words.length).toBeLessThanOrEqual(26)
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-wo-tsuuka', 'grammar:g-ni-noru-wo-oriru']))
      expect(r.state.flags).toEqual({})
    })
  }

  it('the LINE reply goes to line_later and rejoins at kitagawa', () => {
    const r = start('phone')
    r.choose(1)
    walk(r, ['line_later'])
    expect(nodeOf(r)).toBe('kitagawa')
  })

  it('slip: answering in the seat gets a note, then only the two other options', () => {
    expect(choiceOf(quest, 'phone').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('phone')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('phone_again')
    const again = choiceOf(quest, 'phone_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('座ったまま'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('line_later')
  })

  it('f-m travels with ハルト; other profiles travel alone, with no ハルト anywhere', () => {
    expect(textOf(quest, 'platform')).toContain('ハルト')
    expect(textOf(alone, 'platform')).toContain('一人旅')
    expect(textOf(male, 'platform')).toContain('一人旅')
    for (const q of [alone, male]) {
      for (const n of Object.values(q.nodes)) {
        if ('text' in n && n.text) expect(n.text.raw).not.toContain('ハルト')
      }
    }
    expect(textOf(quest, 'mama_reply')).toContain('電話してた人')
    expect(textOf(alone, 'mama_reply')).not.toContain('電話')
  })

  it('私たちの席 is accepted on f-m only', () => {
    expect(start('seat_q').submit('ここは私たちの席なんですが')).toEqual({ correct: true })
    expect(start('seat_q', alone).submit('ここは私たちの席なんですが')).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['seat_q', 'seat_ok'],
      ['ask_transfer', 'transfer_answer'],
      ['mama_where', 'mama_reply'],
    ] as const) {
      for (const a of inputOf(quest, id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['seat_q', '席を間違えていませんか'],
    ['seat_q', '失礼ですが、そこは私の席ではないでしょうか'],
    ['ask_transfer', '雪野線に乗り換えたいんですが'],
    ['ask_transfer', '雪野温泉行きは何番線ですか'],
    ['mama_where', 'トンネルを抜けたところ'],
    ['mama_where', '橋を渡ったところ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['seat_q', 'はい'],
    ['seat_q', '私の席です'],
    ['ask_transfer', '雪野線は何時ですか'],
    ['mama_where', 'うん'],
    ['mama_where', 'トンネルに入った'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day55-train')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day55.yaml has the train first, as a station away slot (express) at 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day55.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day55-train', location: 'station', away: 'express', time: '朝' })
  })
})
