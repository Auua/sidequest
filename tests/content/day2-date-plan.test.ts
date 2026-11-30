// Scripted playthrough of the real day2-date-plan quest (content/quests/day2/date-plan.yaml) with QuestRunner.
// Carry-over from Day 1 (day1-line): 空く (空いてる), スタンプ, 決める, 楽しみ and 約束 are taught again here, and the
// chat branches on day1-line's flags aquarium_date, weekend_busy and promised_to_cook.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest, RichText } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day2/date-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 2,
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
const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day2-date-plan playthrough', () => {
  it('is an f-m phone (LINE) quest with ハルト as the only speaker', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('phone')
    for (const n of Object.values(quest.nodes)) if ((n.type === 'line' || n.type === 'input') && 'speaker' in n) expect(n.speaker).toBe('partner')
  })

  it('aquarium this weekend + promised to cook: 行けたら行く slip, 7時, picks the famires, the nikujaga promise', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true, promised_to_cook: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('stamp_in', () => r.advance())
    step('aq_this', () => r.advance())
    step('ask_free', () => r.advance())
    step('invite', () => {
      r.choose(2) // 行けたら行く → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('invite', () => r.choose(0))
    step('yes_reply', () => r.advance())
    step('ask_time', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // not a time
      expect(r.submit('7時なら大丈夫！')).toEqual({ correct: true })
    })
    step('time_7', () => r.advance())
    step('place_q', () => {
      expect(r.submit('大丈夫')).toEqual({ correct: false })
      expect(r.submit('ファミレスのほうがいいな')).toEqual({ correct: true })
    })
    step('famires_yes', () => r.advance())
    step('famires_set', () => r.advance())
    step('cook_line', () => r.choose(0))
    step('bedtime', () => expect(r.submit('うん、楽しみにしてる、おやすみ')).toEqual({ correct: true }))
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ date_place: 'famires', date_time: '19時' })
    expect(r.state.relationships.partner).toBe(1)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:都合', 'word:空く', 'word:誘う', 'word:ファミレス', 'word:約束', 'word:楽しみ', 'word:スタンプ',
        'grammar:g-masen-ka', 'grammar:g-hou-ga',
      ]),
    )
  })

  it('aquarium moved to next weekend: ハルト says next weekend is too far away', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true, weekend_busy: true }))
    r.advance()
    expect(nodeOf(r)).toBe('aq_next')
  })

  it('no aquarium date, maybe overtime: 8時, wants the Italian place but it needs a booking → famires anyway', () => {
    const r = new QuestRunner(quest, fresh({ weekend_busy: true }))
    r.advance()
    expect(nodeOf(r)).toBe('no_aq')
    r.advance()
    expect(nodeOf(r)).toBe('ask_free')
    r.advance()
    r.choose(1) // 残業になるかも
    expect(nodeOf(r)).toBe('late_reply')
    r.advance()
    expect(r.submit('8時ごろなら行けるよ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_8')
    r.advance()
    expect(r.submit('イタリアンがいい')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('italian')
    r.choose(0)
    expect(nodeOf(r)).toBe('famires_set')
    r.advance()
    expect(nodeOf(r)).toBe('bedtime') // no nikujaga line without the promise
    expect(r.submit('おやすみなさい')).toEqual({ correct: true })
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toMatchObject({ date_place: 'famires', date_time: '20時' })
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:残業', 'word:予約']))
  })

  it.each([
    ['7時半でいい？', 'time_730', '19時半'],
    ['19時半', 'time_730', '19時半'],
    ['6時', 'too_early', '19時'],
    ['じゃあ、9時で', 'time_9', '21時'],
    ['何時でもいいよ', 'time_any', '19時'],
    ['7時', 'time_7', '19時'],
    ['しちじ', 'time_7', '19時'],
    ['20時なら大丈夫', 'time_8', '20時'],
    ['8時半なら行けるよ', 'time_830', '20時'],
    ['20時半ごろ', 'time_830', '20時'],
    ['7時から', 'time_7', '19時'],
    ['8時からなら大丈夫', 'time_8', '20時'],
    ['9時以降', 'time_9', '21時'],
    ['7時半からなら行ける', 'time_730', '19時半'],
  ])('ask_time: "%s" → %s, date_time %s', (answer, node, time) => {
    const r = start('ask_time')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    expect(r.state.flags.date_time).toBe(time)
  })

  it('6時 is too early for ハルト; both replies go on to the place', () => {
    for (const i of [0, 1]) {
      const r = start('too_early')
      r.choose(i)
      expect(nodeOf(r)).toBe('place_q')
    }
  })

  it.each([
    ['どっちでもいいよ', 'any_place'],
    ['ファミレス！', 'famires_yes'],
    ['近いほうがいいな', 'famires_yes'],
    ['駅前のイタリアンがいいな', 'italian'],
  ])('place_q: "%s" → %s, and every path sets date_place famires', (answer, node) => {
    const r = start('place_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    while (nodeOf(r) !== 'famires_set') {
      const v = r.view()
      if (v.kind === 'choice') r.choose(1)
      else r.advance()
    }
    expect(r.state.flags.date_place).toBe('famires')
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  for (const id of ['ask_time', 'place_q', 'bedtime']) {
    it(`${id}: every answer, in kanji and in kana, goes where its list says`, () => {
      const n = inputOf(id)
      for (const l of [{ accept: n.accept, next: n.next }, ...(n.branches ?? [])]) {
        for (const a of l.accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), `${id}: ${typed}`).toBe(l.next)
          }
        }
      }
    })
  }

  it('no answer is in two lists of the same input', () => {
    for (const n of Object.values(quest.nodes)) {
      if (n.type !== 'input') continue
      const all = [n.accept, ...(n.branches ?? []).map((b) => b.accept)].flat().map((a) => a.readingNorm)
      expect(new Set(all).size, n.text.raw).toBe(all.length)
    }
  })

  it('removed accepts: どっちがいいかな asks back, bare また明日ね skips the good night', () => {
    expect(start('place_q').submit('どっちがいいかな')).toEqual({ correct: false })
    expect(start('bedtime').submit('また明日ね')).toEqual({ correct: false })
    expect(start('bedtime').submit('楽しみにしてるね、おやすみ')).toEqual({ correct: true })
  })

  it('bare はい／うん are not answers to "what time" or "which place"', () => {
    for (const id of ['ask_time', 'place_q']) for (const a of ['はい', 'うん']) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const flagsRead = nodes.flatMap((n) => (n.type === 'branch' && 'flag' in n.if ? [n.if.flag] : []))
    expect(flagsRead).toEqual(expect.arrayContaining(['aquarium_date', 'weekend_busy', 'promised_to_cook']))
  })

  const reading = (rt: RichText | undefined, surface: string) => rt?.tokens.find((k) => k.surface === surface)?.reading
  const t0 = () => {
    const n = quest.nodes.ask_time
    if (n?.type !== 'input') throw new Error('ask_time is not an input')
    return n
  }
  it('readings: 何時, ７時, 〜時半, 来週末, 仕事帰り', () => {
    const text = (id: string) => {
      const n = quest.nodes[id]
      return n && 'text' in n && typeof n.text === 'object' ? n.text : undefined
    }
    expect(reading(text('ask_time'), '何時')).toBe('なんじ')
    expect(reading(text('time_7'), '７時')).toBe('しちじ')
    expect(reading(text('time_730'), '７時半')).toBe('しちじはん') // ai-review 2026-11-30 #1
    expect(reading(text('too_early'), '６時半')).toBe('ろくじはん')
    expect(reading(text('time_830'), '８時半')).toBe('はちじはん')
    expect(t0().branches?.[2]?.accept.find((a) => a.raw === '２０時半')?.readingNorm).toBe('にじゅうじはん')
    const t = quest.nodes.ask_time
    if (t?.type !== 'input') throw new Error('ask_time is not an input')
    expect(t.branches?.[0]?.accept.find((a) => a.raw === '１９時半')?.readingNorm).toBe('じゅうくじはん') // #2
    expect(t.branches?.[4]?.accept.find((a) => a.raw === '１８時半')?.readingNorm).toBe('じゅうはちじはん')
    expect(reading(text('aq_next'), '来週末')).toBe('らいしゅうまつ')
    expect(reading(text('famires_yes'), '仕事帰り')).toBe('しごとがえり')
  })

  it('day2.yaml plays the date plan at home at night, then ends with the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day2.yaml', 'utf8'))
    expect(day.slots[2]).toMatchObject({ quest: 'day2-leaving' })
    expect(day.slots[3]).toEqual({ quest: 'day2-date-plan', location: 'home', time: '夜' })
    expect(day.slots[4]).toEqual({ review: true, location: 'home', time: '夜' })
    expect(day.slots).toHaveLength(5)
  })
})
