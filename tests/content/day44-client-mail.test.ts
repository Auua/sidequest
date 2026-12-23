// Scripted playthrough of the real day44-client-mail quest (content/quests/day44/client-mail.yaml) with QuestRunner.
// Day 44 evening at the office (all profiles): her follow-up mail to 小林さん (document): ご確認いただけましたでしょうか
// (plain 見ていただけましたか → ask_plain), 祝日も予約できるのでしょうか (plain ますか → noka_plain), a polite deadline
// (至急、返事をください is the slip); 小林さん replies: comments by Thursday, holidays bookable unless Wednesday.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day44/client-mail.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 44,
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

describe('day44-client-mail playthrough', () => {
  it('main path: ご確認いただけましたでしょうか, 祝日も予約できるのでしょうか, 今週中', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open'])
    r.choose(0)
    walk(r, ['draft1'])
    expect(nodeOf(r)).toBe('ask_q')
    expect(r.submit('確認しましたか')).toEqual({ correct: false })
    expect(r.submit('ご確認いただけましたでしょうか')).toEqual({ correct: true })
    walk(r, ['holiday'])
    expect(nodeOf(r)).toBe('noka_q')
    expect(r.submit('祝日')).toEqual({ correct: false })
    expect(r.submit('祝日も予約できるのでしょうか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('closing')
    r.choose(0)
    walk(r, ['final', 'sent', 'reply_in', 'kobayashi_reply', 'tanaka_end', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(10)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-no-deshou-ka', 'grammar:g-go-itadaku', 'grammar:g-te-yokatta']))
    expect(r.state.flags).toEqual({})
  })

  it('plain forms branch to 田中先輩, who models ご確認 and のでしょうか, then rejoin', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open'])
    r.choose(1)
    walk(r, ['draft1'])
    expect(r.submit('見ていただけましたか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_plain')
    expect(lineText('ask_plain')).toContain('ご確認いただけましたでしょうか')
    walk(r, ['ask_plain', 'holiday'])
    expect(r.submit('祝日も予約できますか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('noka_plain')
    expect(lineText('noka_plain')).toContain('のでしょうか')
    walk(r, ['noka_plain'])
    expect(nodeOf(r)).toBe('closing')
  })

  it('slip: 至急、返事をください gets a note, then only the two polite closings; Thursday path', () => {
    const r = start('closing')
    expect(choiceOf('closing').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('closing_again')
    const again = choiceOf('closing_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('至急'))).toBe(false)
    r.choose(1)
    walk(r, ['final_thu', 'sent', 'reply_in', 'kobayashi_reply', 'tanaka_end', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('the finished mail and the reply carry the canon', () => {
    for (const id of ['final', 'final_thu']) {
      expect(lineText(id)).toContain('ご確認いただけましたでしょうか')
      expect(lineText(id)).toContain('祝日も予約できるのでしょうか')
    }
    expect(lineText('final')).toContain('今週中')
    expect(lineText('final_thu')).toContain('木曜日まで')
    const reply = lineText('kobayashi_reply')
    expect(reply).toContain('木曜日までに')
    expect(reply).toContain('水曜日でなければ')
    expect(reply).toContain('森と')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_q', 'holiday'],
      ['noka_q', 'closing'],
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
    ['ask_q', 'ご覧いただけましたか', 'holiday'],
    ['ask_q', 'もう見ていただけましたか', 'ask_plain'],
    ['noka_q', 'なお、祝日もショールームは営業しているのでしょうか', 'closing'],
    ['noka_q', '祝日も予約できるんですか', 'noka_plain'],
    ['noka_q', '祝日も予約は可能でしょうか', 'noka_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['ask_q', 'はい'],
    ['ask_q', 'ご確認ください'],
    ['noka_q', '水曜日も予約できるのでしょうか'],
    ['noka_q', '予約できるのでしょうか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, office 夕方 slot after the lunch', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day44-client-mail')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day44.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day44-tanaka-lunch', location: 'ramen', time: '昼' },
      { quest: 'day44-client-mail', location: 'office', time: '夕方' },
      { review: true, location: 'home', time: '夜' },
    ])
  }, 120000)
})
