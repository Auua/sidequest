// Scripted playthrough of the real day3-date quest (content/quests/day3/date.yaml) with QuestRunner.
// Carry-over from earlier days: ファミレス, 仕事帰り, 了解, 誘う (day2-date-plan), 約束 and おやすみ (day1-line,
// day2-date-plan) are taught again here. The arrival reads day2-date-plan's `date_time` flag (20時 → ハルト is
// already inside), and the meal reads day1-line's `promised_to_cook` and `aquarium_date`.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day3/date.yaml', 'utf8')
let quest: CompiledQuest
type Flags = Record<string, boolean | string>
const fresh = (flags: Flags = {}): StoryState => ({
  day: 3,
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
const start = (id: string, flags: Flags = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day3-date playthrough', () => {
  it('is an f-m dialogue quest at the famires', () => {
    const q = parseQuestYaml(SRC)
    expect(q.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('dialogue')
  })

  it('19時, promised to cook, aquarium: meet outside, seat-yourself slip, order, 割り勘, 別々で, goodbye', () => {
    const r = new QuestRunner(quest, fresh({ date_place: 'famires', date_time: '19時', promised_to_cook: true, aquarium_date: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('meet_outside', () => r.advance())
    step('enter', () => {
      r.choose(1) // walks in and sits down: etiquette
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('enter', () => r.choose(0))
    step('staff_count', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('二人です')).toEqual({ correct: true })
    })
    step('seat_free', () => r.advance())
    step('menu', () => r.advance())
    step('what_q', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('ハンバーグにしようかな')).toEqual({ correct: true })
    })
    step('order', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ハンバーグとドリンクバーをお願いします')).toEqual({ correct: true })
    })
    step('staff_ok', () => r.advance())
    step('often_q', () => r.choose(1))
    step('often_reply', () => r.advance())
    step('served', () => r.advance())
    step('cook_talk', () => r.choose(0))
    step('time_up', () => r.advance())
    step('bill', () => r.choose(1)) // 割り勘
    step('warikan', () => r.advance())
    step('register', () => {
      expect(r.submit('別々でお願いします')).toEqual({ correct: true })
    })
    step('split_ok', () => r.advance())
    step('bye_aq', () => r.advance())
    step('goodnight', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('うん、ハルトもね。おやすみ')).toEqual({ correct: true })
    })
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:案内',
        'word:ドリンクバー',
        'word:注文',
        'word:伝票',
        'word:割り勘',
        'word:別々',
        'word:会計',
        'word:ファミレス', // carried over from day2-date-plan
        'word:仕事帰り', // carried over from day2-date-plan
        'word:了解', // carried over from day2-date-plan
        'word:約束', // carried over from day1-line / day2-date-plan
        'word:おやすみ', // carried over from day1-line / day2-date-plan
        'grammar:g-yoku-amari',
        'grammar:g-jisho-jikan',
      ]),
    )
  })

  it('20時 (incl. the 8時半 answer): ハルト is already inside, she tells the staff 待ち合わせです; he treats', () => {
    const r = new QuestRunner(quest, fresh({ date_place: 'famires', date_time: '20時' }))
    expect(nodeOf(r)).toBe('inside_wave')
    r.advance()
    expect(nodeOf(r)).toBe('enter')
    r.choose(0)
    expect(nodeOf(r)).toBe('staff_wait')
    expect(r.submit('待ち合わせです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('wait_seat')
    expect(r.state.taughtToday).toContain('word:待ち合わせ')
    r.advance()
    expect(nodeOf(r)).toBe('haruto_inside')
    r.choose(1)
    expect(nodeOf(r)).toBe('menu')
    r.advance()
    r.submit('チーズドリアにする')
    expect(nodeOf(r)).toBe('order')
    r.submit('えっと、チーズドリアをください')
    r.advance() // staff_ok
    r.choose(0) // often_q
    r.advance() // often_reply
    r.advance() // served
    expect(nodeOf(r)).toBe('time_up') // no cooking promise
    r.advance()
    r.choose(0) // ごちそうになるね
    expect(nodeOf(r)).toBe('thank_treat')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('おいしかった')).toEqual({ correct: false })
    expect(r.submit('ごちそうさま、ありがとう')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('goodnight') // no aquarium date
    r.submit('今日はありがとう。おやすみ')
    expect(r.view().kind).toBe('end')
  })

  it('every date_time other than 20時 meets outside', () => {
    for (const t of ['19時', '19時半', '21時']) expect(nodeOf(new QuestRunner(quest, fresh({ date_time: t })))).toBe('meet_outside')
    expect(nodeOf(new QuestRunner(quest, fresh({ date_time: '20時' })))).toBe('inside_wave')
  })

  it('paying together at the register is a natural answer too: ハルト pays and she gives him half later', () => {
    const r = start('register')
    expect(r.submit('一緒でお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('together')
    r.advance()
    expect(nodeOf(r)).toBe('goodnight') // no aquarium date
  })

  it('the bill: all three ways are fine (no etiquette slip), and the note on it is hedged', () => {
    const c = quest.nodes.bill
    if (c?.type !== 'choice') throw new Error('bill is not a choice')
    expect(c.options.length).toBe(3)
    expect(c.options.every((o) => !o.etiquette)).toBe(true)
    expect(c.hints.note.raw).toContain('割り勘')
    expect(c.options.map((o) => o.next)).toEqual(['thank_treat', 'warikan', 'thank_treat'])
  })

  for (const id of ['staff_count', 'staff_wait', 'what_q', 'order', 'register', 'thank_treat', 'goodnight']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      // branch and end nodes are passed through: bye_gate lands on goodnight without the aquarium flag
      const lands = n.next === 'bye_gate' ? 'goodnight' : n.next === 'done' ? 'end' : n.next
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(lands)
        }
      }
    })
  }

  // Every dish on the menu, with and without the drink bar, can be ordered.
  const dishes = ['ハンバーグ', 'チーズハンバーグ', 'ミートソースパスタ', 'チーズドリア']
  for (const d of dishes) {
    for (const answer of [`${d}をお願いします`, `${d}とドリンクバーをお願いします`, `${d}のドリンクバーセットでお願いします`, `私は${d}でお願いします`]) {
      it(`order accepts ${answer}`, () => expect(start('order').submit(answer)).toEqual({ correct: true }))
    }
    it(`what_q accepts ${d}とドリンクバーにする`, () => expect(start('what_q').submit(`${d}とドリンクバーにする`)).toEqual({ correct: true }))
  }

  it.each([
    ['staff_count', '２名です'],
    ['staff_count', 'あ、二人で'],
    ['staff_count', 'ふたりです'],
    ['staff_wait', '連れが先に来てます'],
    ['staff_wait', 'すみません、待ち合わせなんですけど'],
    ['what_q', '私も同じのにする'],
    ['what_q', 'じゃあ、パスタにしようかな'],
    ['order', 'ハンバーグひとつお願いします'],
    ['order', 'ドリアにします'],
    ['register', 'あ、別々で'],
    ['register', '別々でお願いできますか'],
    ['thank_treat', 'ごちそうさまでした'],
    ['goodnight', 'ハルトも気をつけてね'],
    ['goodnight', 'おやすみなさい'],
    ['order', '私も同じものをお願いします'],
    ['order', 'じゃあ、同じので'],
    ['what_q', 'ハンバーグにしよっと'],
    ['what_q', '私もそれにする'],
    ['thank_treat', 'ごちそうさま、ありがとね'],
    ['goodnight', 'うん、ハルトも気をつけて帰ってね'],
    ['goodnight', 'そっちもね'],
    ['staff_wait', '待ち合わせしてるんですけど'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['staff_count', 'はい'],
    ['staff_wait', 'はい'],
    ['what_q', 'はい'],
    ['order', 'ドリンクバー'],
    ['thank_treat', 'うん'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the menu is a document with every dish, the drink bar set and the call-button note', () => {
    const m = quest.nodes.menu
    if (m?.type !== 'line') throw new Error('menu is not a line')
    expect(m.style).toBe('document')
    for (const s of [...dishes, 'ドリンクバー', 'ボタン', 'レジ']) expect(m.text.raw).toContain(s)
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  })

  it('day3.yaml ends with the famires date and then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day3.yaml', 'utf8'))
    expect(day.slots[4]).toEqual({ quest: 'day3-date', location: 'famires', time: '夜' })
    expect(day.slots[5]).toEqual({ review: true, location: 'home', time: '夜' })
    expect(day.slots.length).toBe(6)
  })
})
