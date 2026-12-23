// Scripted playthrough of the real day52-demo quest (content/quests/day52/demo.yaml) with QuestRunner.
// Day 52 昼 at the office (all profiles): the client demo for 森課長 and 小林さん. だけでいい (名前と電話番号を入れるだけで
// いいです; without だけ → dake_plain), the holiday change request (でも、ご要望に… is the slip), 金曜日はどうでしょうか
// (another day → when_other); 部長 closes with ことにいたしましょう.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day52/demo.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 52,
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

describe('day52-demo playthrough', () => {
  it('main path: だけでいい, the change accepted, 金曜日はどうでしょうか', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'tanaka_calm', 'kobayashi_hello', 'mori_ready'])
    r.choose(0)
    walk(r, ['demo_top', 'tanaka_color', 'mori_q'])
    expect(r.submit('名前と電話番号です')).toEqual({ correct: false })
    expect(r.submit('名前と電話番号を入れるだけでいいです')).toEqual({ correct: true })
    walk(r, ['mori_easy', 'booking', 'mori_holiday', 'holiday_show', 'mori_request'])
    r.choose(0)
    walk(r, ['tanaka_fix', 'kobayashi_when'])
    expect(r.submit('金曜日')).toEqual({ correct: false })
    expect(r.submit('金曜日はどうでしょうか')).toEqual({ correct: true })
    walk(r, ['kobayashi_fri', 'mori_close', 'bucho_close', 'after'])
    r.choose(0)
    walk(r, ['tanaka_end', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(
      expect.arrayContaining(['grammar:g-dake-da', 'grammar:g-wa-dou-deshou-ka', 'grammar:g-tokoro-desu', 'grammar:g-koto-ni-suru']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('without だけ the answer branches to 田中先輩, who models だけでいい, then rejoins', () => {
    const r = start('dake_q')
    expect(r.submit('名前と電話番号を入力すればいいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('dake_plain')
    expect(lineText('dake_plain')).toContain('入れるだけでいい')
    walk(r, ['dake_plain'])
    expect(nodeOf(r)).toBe('mori_easy')
  })

  it('slip: でも、ご要望に… gets a note, then only the two polite answers', () => {
    const r = start('reply')
    expect(choiceOf('reply').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = choiceOf('reply_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('要望'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('tanaka_fix')
  })

  it('another day branches to 小林さん, who asks for Friday morning; second closing reply', () => {
    const r = start('when_q')
    expect(r.submit('来週の月曜日はいかがでしょうか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('when_other')
    expect(lineText('when_other')).toContain('金曜日の午前中はどうでしょうか')
    walk(r, ['when_other', 'kobayashi_fri', 'mori_close', 'bucho_close', 'after'])
    r.choose(1)
    walk(r, ['tanaka_end', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('the demo carries the canon', () => {
    expect(lineText('mori_holiday')).toContain('祝日の予約はどうでしょうか')
    expect(lineText('mori_request')).toContain('十一時から五時まで')
    expect(lineText('tanaka_color')).toContain('あとは色を変えるだけです')
    expect(lineText('close')).toContain('金曜日の午前中')
    expect(lineText('bucho_close')).toContain('ことにいたしましょう')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['dake_q', 'mori_easy'],
      ['when_q', 'kobayashi_fri'],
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
    ['dake_q', 'お客様は、ただ名前と電話番号を入れるだけでいいです', 'mori_easy'],
    ['dake_q', '名前と電話番号を入力するだけです', 'mori_easy'],
    ['dake_q', '名前と電話番号を入れてください', 'dake_plain'],
    ['when_q', '金曜日の午前中はいかがでしょうか', 'kobayashi_fri'],
    ['when_q', '木曜日はどうでしょうか', 'when_other'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['dake_q', 'はい'],
    ['dake_q', '名前を入れるだけでいいです'],
    ['dake_q', '名前と住所を入れるだけでいいです'],
    ['when_q', '金曜日です'],
    ['when_q', '水曜日はどうでしょうか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, office 昼 slot', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day52-demo')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day52.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day52-demo', location: 'office', time: '昼' })
  }, 120000)
})
