// Scripted playthrough of the real day5-sato-burglary quest (content/quests/day5/sato-burglary.yaml) with QuestRunner.
// Carry-over from earlier days: 鍵, 留守, お互い様 (day2-parcel), 辺り (day1-morning), 空き巣 and 現金 (the day-5 news).
// Reads the `sato` relationship set in day1-morning / day2-parcel (≥ 2: warm greeting; ≥ 3: the warm goodbye).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day5/sato-burglary.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (sato = 0): StoryState => ({
  day: 5,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: sato ? { sato } : {},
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

describe('day5-sato-burglary playthrough', () => {
  it('warm path (sato 3): the news, the friend’s stolen bag, “I had my bike stolen too”, the window, the warm goodbye', () => {
    const r = new QuestRunner(quest, fresh(3))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('leave', () => r.advance())
    step('sato_meet', () => r.advance())
    step('sato_warm', () => r.advance())
    step('sato_news', () => r.choose(0))
    step('sato_detail', () => r.advance())
    step('sato_friend', () => r.choose(0))
    step('friend_ok', () => r.advance())
    step('ask_you', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('私も自転車を盗まれたことがあります')).toEqual({ correct: true })
    })
    step('sato_also', () => r.advance())
    step('sato_lock', () => r.choose(0))
    step('check_window', () => r.advance())
    step('window_back', () => r.advance())
    step('sato_careful', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('そうですね')).toEqual({ correct: false })
      expect(r.submit('はい、気をつけます')).toEqual({ correct: true })
    })
    step('sato_bye_warm', () => r.advance())
    step('sato_bye', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、行ってきます')).toEqual({ correct: true })
    })
    step('walk', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.sato).toBe(4)

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:盗む',
        'word:窓',
        'word:物騒',
        'word:戸締まり',
        'word:鍵', // carried over from day2-parcel
        'word:留守', // carried over from day2-parcel
        'word:お互い様', // carried over from day2-parcel
        'word:空き巣', // carried over from the day-5 news
        'word:現金', // carried over from the day-5 news
        'grammar:g-ukemi-mochinushi',
      ]),
    )
  })

  it('plain path (sato 0): plain greeting, the victim-blaming slip once, “never”, windows already checked, no warm goodbye', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // leave
    r.advance() // sato_meet
    expect(nodeOf(r)).toBe('sato_plain')
    r.advance()
    r.choose(1) // sato_news: hadn't heard, 三丁目 is close
    expect(nodeOf(r)).toBe('sato_near')
    r.advance()
    r.advance() // sato_detail
    r.choose(2) // sato_friend: the slip
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('friend_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('friend_ok')
    r.advance()
    expect(r.submit('いいえ、ありません')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sato_never')
    r.advance()
    r.choose(1) // already checked
    expect(nodeOf(r)).toBe('sato_checked')
    r.advance()
    expect(r.submit('佐藤さんも気をつけてくださいね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sato_bye')
    expect(r.submit('行ってきます')).toEqual({ correct: true })
    r.advance() // walk
    expect(r.view().kind).toBe('end')
  })

  it('the さすが compliment needs sato ≥ 2', () => {
    const warm = new QuestRunner({ ...quest, start: 'sato_lock' }, fresh(2))
    warm.choose(1)
    expect(nodeOf(warm)).toBe('sato_checked_warm')
    const plain = new QuestRunner({ ...quest, start: 'sato_lock' }, fresh())
    plain.choose(1)
    expect(nodeOf(plain)).toBe('sato_checked')
  })

  it('sato 2 gets the warm greeting but not the warm goodbye', () => {
    const r = new QuestRunner(quest, fresh(2))
    r.advance()
    r.advance()
    expect(nodeOf(r)).toBe('sato_warm')
    const r2 = new QuestRunner({ ...quest, start: 'sato_careful' }, fresh(2))
    r2.submit('気をつけます')
    expect(nodeOf(r2)).toBe('sato_bye')
  })

  for (const id of ['ask_you', 'sato_careful', 'sato_bye']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(id === 'sato_bye' ? 8 : 10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(id === 'sato_careful' ? 'sato_bye' : n.next) // bye_gate resolves at once (sato 0)
        }
      }
    })
  }

  it.each([
    ['ask_you', '私も自転車を盗まれたことがあります'],
    ['ask_you', 'はい、学生の時に自転車を盗まれました'],
    ['ask_you', '実は私も財布を盗まれたことがあるんです'],
    ['ask_you', '傘を盗まれたことがあります'],
    ['ask_you', '前にかばんを取られたことがあります'],
    ['ask_you', '私も一度、自転車が盗まれたことがあります'],
    ['ask_you', 'じてんしゃをぬすまれました'],
    ['ask_you', 'はい、あります、自転車を盗まれました'],
    ['ask_you', '財布をすられました'],
    ['ask_you', '私も一回、傘を盗まれたことあります'],
    ['ask_you', '定期券を盗まれたことがあります'],
    ['ask_you', '盗まれたことがあります'],
    ['sato_careful', '物騒ですね、気をつけます'],
    ['sato_careful', '戸締まり、気をつけます'],
    ['sato_bye', 'ありがとうございます、行ってまいります'],
    ['sato_careful', '気をつけます'],
    ['sato_careful', 'はい、お互い気をつけましょう'],
    ['sato_careful', 'そうですね、気をつけましょうね'],
    ['sato_careful', 'はい、気をつけます。佐藤さんも気をつけてくださいね'],
    ['sato_careful', '教えてくださってありがとうございます、気をつけます'],
    ['sato_careful', '戸締まりに気をつけます'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_you', 'いいえ'],
    ['ask_you', 'ないです'],
    ['ask_you', 'いいえ、一度もありません'],
    ['ask_you', '今のところないです'],
    ['ask_you', 'まだないです'],
    ['ask_you', 'いいえ、まだ一度もありません'],
  ])('%s branches %s to sato_never', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sato_never')
  })

  it.each([
    ['ask_you', 'はい'],
    ['ask_you', 'あります'],
    ['ask_you', '自転車'],
    ['sato_careful', 'はい'],
    ['sato_careful', 'そうですね'],
    ['sato_bye', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the friend choice: blaming the victim is the etiquette slip, and its English does not label it', () => {
    const c = quest.nodes.sato_friend
    if (c?.type !== 'choice') throw new Error('sato_friend is not a choice')
    expect(c.options[2]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[1]?.etiquette).toBeUndefined()
    expect(c.options[2]?.en).not.toMatch(/rude|blame/i)
  })

  it('the break-in is in 三丁目, and the player does not live there', () => {
    const n = quest.nodes.sato_news
    if (n?.type !== 'choice') throw new Error('sato_news is not a choice')
    expect(n.text?.raw).toContain('三丁目')
    expect(SRC).not.toMatch(/うちも三丁目|三丁目に住/)
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day5-sato-burglary')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day5.yaml plays the burglary talk at home in the morning, first, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day5.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day5-sato-burglary', location: 'home', time: '朝' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
