// Scripted playthrough of the real day58-bank quest (content/quests/day58/bank.yaml) with QuestRunner.
// Day 58, 駅前の銀行 on her 午後休 (all profiles): changing her registered address. 印鑑は持ってきましたが、通帳は
// 忘れてしまいました (a reply without the contrast → items_plain); かどうか; which seal is registered: 確認していただけ
// ませんか (a plain 確認してください → ask_plain); 興味ないです to the savings plan is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day58/bank.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 58,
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

describe('day58-bank playthrough', () => {
  it('main path: the request, は〜が、は, かどうか, ていただけませんか, a soft decline', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'machine'])
    expect(nodeOf(r)).toBe('purpose_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('住所の変更をお願いしたいんですが')).toEqual({ correct: true })
    walk(r, ['staff_items'])
    expect(r.submit('通帳は持ってきましたが、印鑑は忘れました')).toEqual({ correct: false })
    expect(r.submit('印鑑は持ってきましたが、通帳は忘れてしまいました')).toEqual({ correct: true })
    walk(r, ['staff_card'])
    r.choose(0)
    walk(r, ['staff_check', 'staff_ok', 'form', 'hanko_doubt'])
    expect(r.submit('どちらですか')).toEqual({ correct: false })
    expect(r.submit('どちらがお届け印か、確認していただけませんか')).toEqual({ correct: true })
    walk(r, ['ask_ok', 'staff_hanko', 'stamp', 'staff_done', 'upsell'])
    r.choose(0)
    walk(r, ['staff_bye', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(10)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-wa-ga-wa', 'grammar:g-kadouka', 'grammar:g-te-moraemasen-ka']))
    expect(r.state.flags).toEqual({})
  })

  it('a reply without the contrast → items_plain → items_show, rejoining at staff_card', () => {
    const r = start('items_q')
    expect(r.submit('通帳を忘れてしまいました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('items_plain')
    walk(r, ['items_plain', 'items_show'])
    expect(nodeOf(r)).toBe('staff_card')
    expect(lineText('staff_card')).toContain('はお持ちですが、通帳は')
  })

  it('a plain request → ask_plain (かどうか), rejoining at staff_hanko', () => {
    const r = start('ask_q')
    expect(r.submit('確認してください')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_plain')
    expect(lineText('ask_plain')).toContain('お届け印かどうか')
    walk(r, ['ask_plain', 'staff_hanko'])
  })

  it('slip: 興味ないです gets a note, then only the two soft declines', () => {
    const r = start('decline')
    expect(choiceOf('decline').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('decline_again')
    const again = choiceOf('decline_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('興味'))).toBe(false)
    r.choose(1)
    walk(r, ['staff_bye', 'close'])
  })

  it('the lines carry the canon', () => {
    expect(lineText('open')).toContain('前の住所から転送されてきた')
    expect(lineText('open')).toContain('去年の秋に引っ越した')
    expect(lineText('staff_check')).toContain('変更できるかどうか')
    expect(lineText('staff_ok')).toContain('通帳は今日はなくても大丈夫ですが、お届け印は必要です')
    expect(lineText('hanko_doubt')).toContain('電話番号は空けておいた')
    expect(lineText('close')).toContain('二時半')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [['purpose_q', 'staff_items'], ['items_q', 'staff_card'], ['ask_q', 'ask_ok']] as const) {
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
    ['purpose_q', '引っ越したので、住所を変えたいんですが', 'staff_items'],
    ['items_q', '印鑑はありますが、通帳はありません', 'staff_card'],
    ['items_q', '印鑑とマイナンバーカードは持ってきましたが、通帳は家にあります', 'staff_card'],
    ['items_q', '通帳を家に忘れました', 'items_plain'],
    ['ask_q', '確認してもらえませんか', 'ask_ok'],
    ['ask_q', '確認をお願いします', 'ask_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['purpose_q', 'お金をおろしたいです'],
    ['items_q', '全部あります'],
    ['items_q', '印鑑を忘れました'],
    ['ask_q', '確認してくれ'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, station → bank 昼 slot after city hall', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day58-bank')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day58.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day58-bank', location: 'station', away: 'bank', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  }, 120000)
})
