// Scripted playthrough of the real day25-leave-on-time quest (content/quests/day25/leave-on-time.yaml) with QuestRunner.
// Day 25, Christmas Eve, 定時 (六時): 鈴木さん's 遅くなってすみません, a short reason to 田中先輩 (f-m: 約束; other profiles: a
// friends' Christmas party), 先に帰ってすみません／手伝えなくてすみません (Vてすみません), お先に失礼します.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day25/leave-on-time.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 25,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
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
const textIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const optionsIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n.options
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day25-leave-on-time playthrough', () => {
  it('main path (f-m): results, the bug, 六時, a short reason, 先に帰ってすみません, 部長, outside', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['clock', 'suzuki_late'])
    expect(nodeOf(r)).toBe('suzuki_reply')
    r.choose(0)
    walk(r, ['tanaka_busy', 'six'])
    expect(nodeOf(r)).toBe('tanaka_ask')
    r.choose(0)
    expect(r.state.relationships.tanaka).toBe(1)
    walk(r, ['tanaka_reply'])
    expect(nodeOf(r)).toBe('apology')
    expect(r.submit('すみません')).toEqual({ correct: false })
    expect(r.submit('先に帰って、すみません。お先に失礼します')).toEqual({ correct: true })
    walk(r, ['tanaka_bye'])
    expect(nodeOf(r)).toBe('buchou')
    r.choose(1)
    walk(r, ['suzuki_bye', 'outside'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['定時', '結果', 'バグ', '今日中', '直す', '手伝う', '閉じる', '立ち上がる', '残る', '気にする', '謝る', '空気', '間に合う']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-te-sumimasen'))).toBe(true)
  })

  it.each(['手伝えなくてすみません', '何も手伝えなくてすみません。お先に失礼します', 'お先に失礼します。手伝えなくてすみません', '先に帰ってごめんなさい'])(
    'the target (%s) goes straight on',
    (answer) => {
      const r = start('apology')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('tanaka_bye')
    },
  )

  it.each(['お先に失礼します', 'すみません、お先に失礼します', 'お疲れ様です。お先に失礼します', 'お疲れ様です', '先に帰ります'])(
    'a plain goodbye (%s) branches to tanaka_plain, which names the apology, then rejoins',
    (answer) => {
      const r = start('apology')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(textIn(quest, 'tanaka_plain')).toContain('先に帰ってすみません')
      walk(r, ['tanaka_plain'])
      expect(nodeOf(r)).toBe('tanaka_bye')
    },
  )

  it('slip: over-explaining the evening gets a note, then only the two short reasons, no tanaka point', () => {
    for (const q of [quest, other]) {
      const r = start('tanaka_ask', q)
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('tanaka_again')
      const again = optionsIn(q, 'tanaka_again')
      expect(again).toHaveLength(2)
      expect(again.every((o) => !o.etiquette)).toBe(true)
      r.choose(0)
      expect(nodeOf(r)).toBe('tanaka_reply')
      expect(r.state.relationships.tanaka).toBeUndefined()
    }
  })

  it('profiles: f-m gives 約束 and meets ハルト; other profiles name a friends\' Christmas party', () => {
    expect(optionsIn(quest, 'tanaka_ask')[0]?.text.raw).toContain('約束')
    expect(optionsIn(quest, 'tanaka_ask').some((o) => o.text.raw.includes('パーティー'))).toBe(false)
    expect(textIn(quest, 'outside')).toContain('ハルト')
    expect(optionsIn(other, 'tanaka_ask')[0]?.text.raw).toContain('友だちとクリスマスパーティー')
    expect(optionsIn(other, 'tanaka_again').some((o) => o.text.raw.includes('約束'))).toBe(false)
    expect(textIn(other, 'outside')).not.toContain('ハルト')
    expect(textIn(other, 'outside')).toContain('パーティー')
  })

  it('canon: 定時 is 六時, and 部長 said yesterday to leave on time', () => {
    expect(textIn(quest, 'clock')).toContain('定時の六時')
    expect(textIn(quest, 'six')).toContain('定時で帰りましょう')
    expect(textIn(quest, 'suzuki_late')).toContain('遅くなってすみません')
  })

  it('every accepted answer, in kanji and in kana, goes on (all profiles)', async () => {
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      const n = q.nodes.apology
      if (n?.type !== 'input') throw new Error('apology')
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('apology', q)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  }, 120000)

  it.each(['すみません', 'ありがとうございます', 'ご苦労様です', '手伝います', '遅くなってすみません'])('apology rejects %s', (answer) => {
    expect(start('apology').submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its office slot before the review on day 25', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day25-leave-on-time')
    expect(inputOf('apology').accept.length).toBeGreaterThan(20)
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day25.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day25-leave-on-time')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day25-leave-on-time')).toMatchObject({ location: 'office', time: '夕方' })
  }, 120000)
})
