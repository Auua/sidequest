// Scripted playthrough of the real day96-farewell quest (content/quests/day96/farewell.yaml) with QuestRunner.
// Day 96, 夜 at まるや's 個室 (Fri 5 Mar, all profiles): 田中先輩's 送別会; the seat for the 主役 (slip: the seat by the
// door), 部長's 乾杯, the speech (notes or not; typed closing thanks), the gift per farewell_gift, the 寄せ書き, 田中先輩's
// reply (tanaka_knows = yes → a smile), and a typed polite decline of the 二次会; 通す, 込む; お〜する, ながらも review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day96/farewell.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 96,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer of an input, as written and in kana, reaches its target. */
const allAccepted = (id: string) => {
  const n = inputOf(id)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(n.next)
    }
  }
}

const play = (flags: StoryState['flags'], seatPick: number, notesPick: number, memoryPick: number, thanks: string, decline: string) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['arrive', 'n_flowers', 'n_yosegaki'])
  r.choose(seatPick)
  walk(r, ['t_seat', 'buchou_open', 'suzuki_q', 't_busy', 'speech_intro'])
  r.choose(notesPick)
  walk(r, [notesPick === 0 ? 'speech_free' : 'speech_read'])
  r.choose(memoryPick)
  walk(r, ['speech_main'])
  expect(r.submit(thanks)).toEqual({ correct: true })
  walk(r, ['applause', flags.farewell_gift === 'pen' ? 'gift_pen' : 'gift_meishi', 'n_bouquet', 't_reply'])
  if (flags.tanaka_knows === 'yes') walk(r, ['t_smile'])
  walk(r, ['suzuki_promise', 'ohiraki'])
  expect(r.submit(decline)).toEqual({ correct: true })
  walk(r, ['t_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day96-farewell playthrough', () => {
  it('no flags: the card holder, no smile; tanaka +1; 通す, 込む, お〜する, ながらも taught', () => {
    const r = play({}, 0, 0, 0, '今まで本当にお世話になりました', '明日は朝が早いので、今日はこれで失礼します')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ tanaka: 1 })
    for (const g of ['g-toosu', 'g-komu', 'g-o-suru', 'g-nagaramo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('pen and tanaka_knows = yes: the pen line and the smile', () => {
    const r = play({ farewell_gift: 'pen', tanaka_knows: 'yes' }, 1, 1, 1, 'ありがとうございました', 'お先に失礼します')
    expect(r.state.relationships).toEqual({ tanaka: 1 })
    expect(r.state.flags).toEqual({ farewell_gift: 'pen', tanaka_knows: 'yes' })
  })

  it('meishi with tanaka_knows = no: no smile', () => {
    play({ farewell_gift: 'meishi', tanaka_knows: 'no' }, 0, 1, 0, '横浜でも頑張ってください', '今日は遠慮しておきます')
  })

  it('the gift branch: unset falls back to the card holder', () => {
    expect(nodeOf(start('gift'))).toBe('gift_meishi')
    expect(nodeOf(start('gift', { farewell_gift: 'meishi' }))).toBe('gift_meishi')
    expect(nodeOf(start('gift', { farewell_gift: 'pen' }))).toBe('gift_pen')
    expect(lineOf('gift_pen').text.raw).toContain('ボールペン')
    expect(lineOf('gift_meishi').text.raw).toContain('名刺入れ')
  })

  it('the secret branch: only tanaka_knows = yes gets the smile', () => {
    expect(nodeOf(start('secret'))).toBe('suzuki_promise')
    expect(nodeOf(start('secret', { tanaka_knows: 'no' }))).toBe('suzuki_promise')
    expect(nodeOf(start('secret', { tanaka_knows: 'yes' }))).toBe('t_smile')
  })

  it('slip: the seat by the door gets a note, then only the two good offers, no relationship point', () => {
    expect(choiceOf('seat').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('seat')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('seat_again')
    const again = choiceOf('seat_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('入口'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('seat_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('t_seat')
      expect(s.state.relationships).toEqual({})
    }
  })

  it('both memories lead on to the main part of the speech', () => {
    for (const i of [0, 1]) {
      const r = start('speech_memory')
      r.choose(i)
      expect(nodeOf(r)).toBe('speech_main')
    }
  })

  it('every accepted answer goes on (speech_last, nijikai_q)', () => {
    allAccepted('speech_last')
    allAccepted('nijikai_q')
  })

  it.each(['はい', 'こんばんは', 'さようなら', '乾杯', 'お世話になります', 'よろしくお願いします', '頑張ります'])('speech_last rejects %s', (a) => {
    expect(start('speech_last').submit(a)).toEqual({ correct: false })
  })

  it.each(['行きます', 'はい', '大丈夫です', 'いいです', 'カラオケに行きます', '私も行きます', '失礼しました'])('nijikai_q rejects %s', (a) => {
    expect(start('nijikai_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('arrive').text.raw).toContain('十三人分')
    expect(lineOf('n_flowers').text.raw).toContain('六時')
    expect(lineOf('n_yosegaki').text.raw).toContain('びっしり書き込んで')
    expect(lineOf('buchou_open').text.raw).toContain('最後までやり通して')
    expect(lineOf('t_busy').text.raw).toContain('予定をぎっしり詰め込んじゃった')
    expect(lineOf('t_reply').text.raw).toContain('走り通せた')
    expect(lineOf('t_reply').text.raw).toContain('家族のこともあって')
    expect(lineOf('speech_main').text.raw).toContain('寂しいながらも')
    expect(lineOf('applause').text.raw).toContain('緊張しながらも')
    expect(lineOf('gift_meishi').text.raw).toContain('お渡しした')
    expect(lineOf('ohiraki').text.raw).toContain('九時')
    expect(inputOf('nijikai_q').text.raw).toContain('七時の新幹線')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day96-farewell')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day96.yaml: the まるや slot comes first, 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day96.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day96-farewell', location: 'station', away: 'izakaya', time: '夜' })
  })
})
