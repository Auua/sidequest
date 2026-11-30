// Scripted playthrough of the real day2-leaving quest (content/quests/day2/leaving.yaml) with QuestRunner.
// Carry-over from Day 1: 席 and 報告 (taught in day1-office) are taught again here; the 部長's goodbye
// branches on the `buchou` relationship that day1-office's 朝会 report sets, and 田中先輩's goodbye on
// day2-code-review's `asked_tanaka_review_tips` flag.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day2/leaving.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (buchou = 0, tips = false): StoryState => ({
  day: 2,
  completedToday: [],
  taughtToday: [],
  flags: tips ? { asked_tanaka_review_tips: true } : {},
  relationships: buchou ? { buchou } : {},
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day2-leaving playthrough', () => {
  it('warm path (buchou 1 from day 1, asked for review tips): お先に失礼します to both, 部長 remembers the report', () => {
    const r = new QuestRunner(quest, fresh(1, true))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('evening', () => r.advance())
    step('colleague', () => r.advance())
    step('tanaka_otsukare', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'tanaka' })
      r.advance()
    })
    step('look', () => r.advance())
    step('tanaka_ask', () => {
      expect(r.submit('お疲れ様でした')).toEqual({ correct: false })
      expect(r.submit('はい、お先に失礼します')).toEqual({ correct: true })
    })
    step('tanaka_bye_tips', () => r.advance())
    step('to_buchou', () => r.choose(0))
    step('buchou_warm', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'yamamoto' })
      r.advance()
    })
    step('outside', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.relationships.buchou).toBe(2)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:席', // carried over from day1-office
        'word:報告', // carried over from day1-office
        'word:お先に失礼します',
        'word:お疲れ様',
        'word:定時',
        'grammar:g-te-iru',
        'grammar:g-mae-ni',
      ]),
    )
  })

  it('mistake path (no day-1 relationship): ご苦労様 to the 部長 is the etiquette slip, then the plain goodbye', () => {
    const r = new QuestRunner(quest, fresh(0))
    r.advance() // evening
    r.advance() // colleague
    r.advance() // tanaka_otsukare
    r.advance() // look
    expect(r.submit('おさきにしつれいします')).toEqual({ correct: true }) // kana works
    expect(nodeOf(r)).toBe('tanaka_bye')
    r.advance()
    expect(nodeOf(r)).toBe('to_buchou')
    const slip = quest.nodes.to_buchou
    if (slip?.type !== 'choice') throw new Error('to_buchou is not a choice')
    const kurou = slip.options.findIndex((o) => o.text.raw.includes('ご苦労様'))
    expect(kurou).toBeGreaterThanOrEqual(0)
    expect(slip.options[kurou]?.etiquette).toBeDefined()
    r.choose(kurou)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('to_buchou')
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_plain')
    r.advance()
    r.advance() // outside
    expect(r.view().kind).toBe('end')
    // buchou: −1 (ご苦労様) +1 (お疲れ様です。お先に失礼いたします)
    expect(r.state.relationships.buchou).toBe(0)
  })

  it('tanaka_ask: every answer, in kanji and in kana, goes to next', () => {
    const n = inputOf('tanaka_ask')
    expect(n.accept.length).toBeGreaterThanOrEqual(10)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('tanaka_ask')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('tanaka_bye') // tips_gate resolves at once (no flag)
      }
    }
  })

  it.each(['お先に失礼いたします', 'お疲れ様です。お先に失礼します', 'はい、今日はこれで失礼します', 'すみません、お先に失礼します', 'はい、上がります', 'はい、お先です', 'お先に失礼します。お疲れ様でした', 'はい、お先に失礼します。お疲れ様です', 'お先に上がらせていただきます'])(
    'tanaka_ask accepts %s',
    (answer) => {
      expect(start('tanaka_ask').submit(answer)).toEqual({ correct: true })
    },
  )

  it.each(['ご苦労様です', 'いいえ', 'まだです', 'はい', 'はい、そうです', 'お疲れ様でした'])('tanaka_ask rejects %s', (answer) => {
    expect(start('tanaka_ask').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day2-leaving')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day2.yaml plays leaving at the office in the evening, after the code review', () => {
    const day = parseDayYaml(readFileSync('content/days/day2.yaml', 'utf8'))
    expect(day.slots[1]).toMatchObject({ quest: 'day2-code-review' })
    expect(day.slots[2]).toEqual({ quest: 'day2-leaving', location: 'office', time: '夕方' })
  })
})
