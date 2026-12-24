// Scripted playthrough of the real day103-last-day quest (content/quests/day103/last-day.yaml) with QuestRunner.
// Day 103, 夕方 at the office (Fri 12 Mar, all profiles): 田中先輩's last day; 部長 back from 大阪 with the White Day
// cookies (slip: 三倍返し), 鈴木さん's candy, the gift per farewell_gift, her bow at 六時 (お送りします), 中村さん's tears
// (くせに twice), the typed reply (こちらこそ、お世話になりました) and the typed offer (お持ちします), tanaka_knows = yes →
// a whisper at the taxi, ますように.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day103/last-day.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 103,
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

const play = (flags: StoryState['flags'], thank: number, reply: string, carry: string) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['open', 'buchou_back'])
  r.choose(thank)
  walk(r, ['buchou_smile', 'suzuki_candy', 'tanaka_suzuki', 'desk', flags.farewell_gift === 'pen' ? 'gift_pen' : 'gift_meishi'])
  walk(r, ['six', 'tanaka_bow', 'buchou_word', 'nakamura_cry', 'tanaka_kuse', 'nakamura_kuse', 'tanaka_thanks'])
  expect(r.submit(reply)).toEqual({ correct: true })
  walk(r, ['tanaka_box'])
  expect(r.submit(carry)).toEqual({ correct: true })
  walk(r, ['tanaka_ok', 'taxi'])
  if (flags.tanaka_knows === 'yes') walk(r, ['tanaka_whisper'])
  walk(r, ['wish', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day103-last-day playthrough', () => {
  it('no flags: the card holder, no whisper; tanaka +1; くせに, ますように, お〜する taught', () => {
    const r = play({}, 0, 'こちらこそ、お世話になりました', 'お持ちします')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ tanaka: 1 })
    for (const g of ['g-kuse-ni', 'g-masu-you-ni', 'g-o-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('pen and tanaka_knows = yes: the pen line and the whisper', () => {
    const r = play({ farewell_gift: 'pen', tanaka_knows: 'yes' }, 1, '今までありがとうございました', '持ちましょうか')
    expect(r.state.flags).toEqual({ farewell_gift: 'pen', tanaka_knows: 'yes' })
    expect(r.state.relationships).toEqual({ tanaka: 1 })
  })

  it('meishi with tanaka_knows = no: no whisper', () => {
    play({ farewell_gift: 'meishi', tanaka_knows: 'no' }, 0, 'お疲れ様でした', '手伝いましょうか')
  })

  it('the gift branch: unset falls back to the card holder', () => {
    expect(nodeOf(start('br_gift'))).toBe('gift_meishi')
    expect(nodeOf(start('br_gift', { farewell_gift: 'meishi' }))).toBe('gift_meishi')
    expect(nodeOf(start('br_gift', { farewell_gift: 'pen' }))).toBe('gift_pen')
    expect(lineOf('gift_pen').text.raw).toContain('ボールペン')
    expect(lineOf('gift_meishi').text.raw).toContain('名刺入れ')
  })

  it('the whisper only with tanaka_knows = yes', () => {
    expect(nodeOf(start('br_knows'))).toBe('wish')
    expect(nodeOf(start('br_knows', { tanaka_knows: 'no' }))).toBe('wish')
    expect(nodeOf(start('br_knows', { tanaka_knows: 'yes' }))).toBe('tanaka_whisper')
  })

  it('slip: 三倍返し gets a note, then only the two thanks', () => {
    expect(choiceOf('thank').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('thank')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['thank_slip'])
    const again = choiceOf('thank_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('三倍'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('thank_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('buchou_smile')
    }
  })

  it('every accepted answer goes on (reply_q, carry_q)', () => {
    allAccepted('reply_q')
    allAccepted('carry_q')
  })

  it.each(['はい', 'こちらこそ', 'お世話になります', 'よろしくお願いします', 'さようなら', 'お疲れ様です', '頑張ります'])('reply_q rejects %s', (a) => {
    expect(start('reply_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['はい', 'お願いします', '持ってください', '大丈夫ですか', '重いですね'])('carry_q rejects %s', (a) => {
    expect(start('carry_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('open').text.raw).toContain('最後の出社日')
    expect(lineOf('open').text.raw).toContain('絶対に泣きません')
    expect(lineOf('buchou_back').text.raw).toContain('大阪の日帰り出張')
    expect(lineOf('buchou_back').text.raw).toContain('約束のホワイトデー')
    expect(lineOf('suzuki_candy').text.raw).toContain('お返しはいらないって言われた')
    expect(lineOf('six').text.raw).toContain('六時')
    expect(lineOf('tanaka_bow').text.raw).toContain('月曜日から横浜支社')
    expect(lineOf('tanaka_bow').text.raw).toContain('お送りします')
    expect(lineOf('tanaka_kuse').text.raw).toContain('泣かないって言ってたくせに')
    expect(lineOf('nakamura_kuse').text.raw).toContain('赤いくせに')
    expect(lineOf('wish').text.raw).toContain('元気でいられますように')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day103-last-day')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day103.yaml: the office 夕方 slot, then the station 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day103.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day103-last-day', location: 'office', time: '夕方' })
    expect(day.slots[1]).toEqual({ quest: 'day103-timetable', location: 'station', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
