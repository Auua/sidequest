// Scripted playthrough of the real day5-bonenkai-signup quest (content/quests/day5/bonenkai-signup.yaml) with QuestRunner.
// Carry-over from earlier days: 分割 (day3-estimate, day4-ticket-split), g-te-oku (day3) and g-made-ni (day2-parcel,
// day3-estimate, day4) are taught again here; the `buchou` relationship (days 1–3) is changed by the reply to 部長.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day5/bonenkai-signup.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 5,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day5-bonenkai-signup playthrough', () => {
  it('good path: the sheet, 部長’s request, the polite reply, passing the message on with と言っていました, お伝えします', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('sheet', () => {
      expect(r.view()).toMatchObject({ kind: 'line' })
      r.advance()
    })
    step('mark', () => r.advance())
    step('buchou_call', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'yamamoto' })
      r.advance()
    })
    step('buchou_msg', () => r.advance())
    step('buchou_reply', () => r.choose(0))
    step('buchou_ok', () => r.advance())
    step('memo', () => r.advance())
    step('tanaka_back', () => r.advance())
    step('pass_intro', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('田中さん、部長から伝言があります')).toEqual({ correct: true })
    })
    step('tanaka_what', () => r.advance())
    step('pass_attend', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('出席します')).toEqual({ correct: false }) // the player's own attendance, not the message
      expect(r.submit('部長が、出席すると言っていました')).toEqual({ correct: true })
    })
    step('tanaka_attend', () => r.advance())
    step('pass_fee', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('それから、会社から補助が出るので、会費は4,000円でいいと言っていました')).toEqual({ correct: true })
    })
    step('tanaka_fee', () => r.advance())
    step('ask_relay', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、お伝えします')).toEqual({ correct: true })
    })
    step('relay_ok', () => r.advance())
    step('closing', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.relationships.buchou).toBe(1)
    expect(r.state.relationships.tanaka).toBe(1)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:忘年会',
        'word:出欠',
        'word:会費',
        'word:幹事',
        'word:伝言',
        'word:補助',
        'word:分割', // carried over from day3-estimate / day4-ticket-split
        'grammar:g-to-itte-imashita',
        'grammar:g-te-oku', // carried over from day3
        'grammar:g-made-ni', // carried over from day2-parcel / day3-estimate
      ]),
    )
  })

  it('other path: the casual reply to 部長 is the slip, the message given straight away, only the 補助 half first', () => {
    const r = start('buchou_reply')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('buchou_again') // the slip is shown once
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_ok')
    r.advance() // buchou_ok
    r.advance() // memo
    r.advance() // tanaka_back
    expect(nodeOf(r)).toBe('pass_intro')
    expect(r.submit('部長は出席するとおっしゃっていました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('tanaka_attend') // skips "a message?"
    r.advance()
    expect(r.submit('あと、会社から補助が出るそうです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('fee_ask')
    r.advance()
    expect(r.submit('一人4000円でいいそうです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('tanaka_fee')
    r.advance()
    expect(r.submit('承知しました。部長が戻られたらお伝えします')).toEqual({ correct: true })
    r.advance() // relay_ok
    r.advance() // closing
    expect(r.view().kind).toBe('end')
    // buchou: −1 (the slip) +1 (the polite reply)
    expect(r.state.relationships.buchou ?? 0).toBe(0)
  })

  for (const id of ['pass_intro', 'pass_attend', 'pass_fee', 'pass_fee_amount', 'ask_relay']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['pass_intro', '部長から伝言を預かっています'],
    ['pass_intro', 'あの、部長に伝言を頼まれました'],
    ['pass_intro', '部長から伝言を預かりました'],
    ['pass_attend', '出席するそうですよ'],
    ['pass_attend', '部長は出席とのことです'],
    ['pass_attend', '部長は出席するって言ってました'],
    ['pass_attend', '部長も忘年会に参加されるそうです'],
    ['pass_attend', '出席するとおっしゃっていました'],
    ['pass_attend', 'ぶちょうはこられるそうです'], // 来られる read こられる (readings pin)
    ['pass_fee', '会費は4000円でいいって言ってました'],
    ['pass_fee', '会費は四千円でいいそうです'],
    ['pass_fee', '部長が、会費は四千円でいいと言っていました'],
    ['pass_fee', 'あと、会費は4,000円で大丈夫だそうです'],
    ['pass_fee', '今年は会社から補助が出るので、会費は4,000円でいいそうです'],
    ['pass_fee_amount', '4,000円です'],
    ['pass_fee_amount', '4千円です'],
    ['pass_fee_amount', 'よんせんえんでいいそうです'],
    ['ask_relay', 'かしこまりました。お伝えしますね'],
    ['ask_relay', 'わかりました。伝えておきます'],
    ['ask_relay', 'はい、部長にお伝えしておきます'],
    ['ask_relay', '了解です。戻ったら伝えます'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['pass_intro', 'はい'],
    ['pass_attend', 'はい'],
    ['pass_attend', '出席します'],
    ['pass_fee', 'はい'],
    ['pass_fee', '5,000円でいいと言っていました'],
    ['pass_fee', '部長が会費は4,000円でいいそうです'], // subject + hearsay: not natural, not in the grids
    ['pass_fee_amount', '部長が4,000円だそうです'],
    ['ask_relay', 'はい'],
    ['ask_relay', 'わかりました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the sheet is a realistic document: date, place, fee, deadline, organiser', () => {
    const s = quest.nodes.sheet
    if (s?.type !== 'line') throw new Error('sheet is not a line')
    expect(s.style).toBe('document')
    for (const part of ['日時：12月18日（金）', '場所：', '会費：5,000円', '出欠：12月11日（金）までに', '幹事：田中']) expect(s.text.raw).toContain(part)
  })

  it('the reply to 部長: the casual one is the etiquette slip', () => {
    const c = quest.nodes.buchou_reply
    if (c?.type !== 'choice') throw new Error('buchou_reply is not a choice')
    expect(c.options[2]?.text.raw).toContain('了解です')
    expect(c.options[2]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[1]?.etiquette).toBeUndefined()
  })

  it('the ticket line agrees with both day3-estimate paths (the rest is due this evening)', () => {
    const all = Object.values(quest.nodes).flatMap((n) => (n.type === 'line' || n.type === 'input' ? [n.text.raw] : [])).join('\n')
    expect(all).toContain('残りは今日の夕方まで')
    expect(all).not.toContain('明日')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day5-bonenkai-signup')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day5.yaml plays the sign-up at the office at noon, after the sato slot and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day5.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day5-bonenkai-signup')
    expect(day.slots[i]).toEqual({ quest: 'day5-bonenkai-signup', location: 'office', time: '昼' })
    const sato = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day5-sato-burglary')
    expect(sato).toBeGreaterThanOrEqual(0)
    expect(i).toBeGreaterThan(sato)
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
