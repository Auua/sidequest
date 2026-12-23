// Scripted playthrough of the real day36-shigoto-hajime quest (content/quests/day36/shigoto-hajime.yaml) with QuestRunner.
// Day 36, 仕事始め: New Year greetings at work, 部長's 年頭の挨拶 (document), お～する (お持ちします, お配りします, お取りします).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day36/shigoto-hajime.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 36,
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
const lineText = (id: string) => {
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

describe('day36-shigoto-hajime playthrough', () => {
  it('good path: greetings, the box, the handout, the address, the room, 鈴木さん, the close', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'tanaka_hello'])
    expect(nodeOf(r)).toBe('greet_back')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('あけましておめでとうございます。今年もよろしくお願いします')).toEqual({ correct: true })
    walk(r, ['tanaka_more'])
    expect(nodeOf(r)).toBe('offer')
    r.choose(0)
    walk(r, ['carried', 'buchou_thanks'])
    expect(nodeOf(r)).toBe('hand_out')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('お配りします')).toEqual({ correct: true })
    walk(r, ['hand_done', 'speech_doc', 'buchou_speech', 'buchou_meeting'])
    expect(nodeOf(r)).toBe('room')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('私がお取りします')).toEqual({ correct: true })
    walk(r, ['room_done', 'room_booked', 'suzuki'])
    expect(nodeOf(r)).toBe('suzuki_reply')
    r.choose(1)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(17)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:仕事始め', 'word:年頭', 'word:配る', 'word:一部', 'word:目標', 'word:予約', 'word:本年', 'word:昨年', 'grammar:g-o-suru']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('the お～する lines and the document', () => {
    expect(lineText('carried')).toContain('お持ちします')
    expect(lineText('hand_done')).toContain('一部ずつ配った')
    expect(lineText('room_booked')).toContain('お取りしました')
    const doc = quest.nodes.speech_doc
    if (doc?.type !== 'line') throw new Error('speech_doc is not a line')
    expect(doc.style).toBe('document')
    for (const s of ['年頭の挨拶', '昨年', '本年', '大川商事', '山本']) expect(doc.text.raw).toContain(s)
    expect(lineText('buchou_meeting')).toContain('水曜日の十時')
  })

  it('slip: only 持ってあげましょうか gets a note, then only the two お持ちします offers', () => {
    const r = start('offer')
    const offer = choiceOf('offer')
    const slip = offer.options.findIndex((o) => o.etiquette)
    expect(offer.options[slip]?.text.raw).toContain('てあげましょうか')
    expect(offer.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of offer.options) if (!o.etiquette) expect(o.next).toBe('carried')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('offer_again')
    const again = choiceOf('offer_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('carried')
      expect(o.text.raw).toContain('お持ち')
    }
  })

  it('both replies to 鈴木さん go to the close', () => {
    for (const o of choiceOf('suzuki_reply').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('close')
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet_back', 'tanaka_more'],
      ['hand_out', 'hand_done'],
      ['room', 'room_done'],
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
    ['greet_back', '田中さん、あけましておめでとうございます'],
    ['greet_back', 'おめでとうございます'],
    ['greet_back', '年賀状ありがとうございました。今年もよろしくお願いします'],
    ['hand_out', 'はい、すぐにお配りします'],
    ['hand_out', '配っておきます'],
    ['hand_out', '承知しました'],
    ['room', 'お取りしておきます'],
    ['room', '私が予約します'],
    ['room', '私がやります'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet_back', 'はい'],
    ['greet_back', 'あけましておめでとう'],
    ['greet_back', '良いお年を'],
    ['hand_out', 'はい'],
    ['hand_out', '配ってください'],
    ['room', 'はい'],
    ['room', '予約してください'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot first on day 36, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day36-shigoto-hajime')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day36.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day36-shigoto-hajime')).toBe(0)
    expect(ids.indexOf('day36-shigoto-hajime')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day36-shigoto-hajime')).toMatchObject({ location: 'office', time: '朝' })
  })
})
