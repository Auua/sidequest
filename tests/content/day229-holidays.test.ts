// Scripted playthrough of the real day229-holidays quest (content/quests/day229/holidays.yaml) with QuestRunner.
// Day 229, 昼 at the office (Fri 16 July, 梅雨明け; all profiles): the team's お盆 holiday sheet. 高橋さん and 藤井さん
// take the 12th, 鈴木さん the 17th, the player adds none; 部長 reads mail on holiday though he knows he shouldn't.
// Promising to read mail every day anyway is the slip. 藤井さん asks the player to the 浴衣フェア tomorrow (others: and to
// the 花火大会 together). Targets g-ni-suru, g-nagara-gyakusetsu, g-naa on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day229/holidays.yaml', 'utf8')
const TARGETS = ['g-ni-suru', 'g-nagara-gyakusetsu', 'g-naa']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 229,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, rest: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_window', 'buchou_sheet', 'sheet', 'takahashi_12', 'fujii_12', 'suzuki_17', 'buchou_mail', 'takahashi_mail', 'buchou_rest'])
  expect(nodeOf(r)).toBe('c_rest')
  if (rest === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_rest_again')
    r.choose(a)
  } else r.choose(rest)
  walk(r, ['buchou_you'])
  r.choose(a)
  walk(r, ['buchou_ok', 'suzuki_naa', 'fujii_ask'])
  r.choose(a)
  walk(r, ['fujii_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day229-holidays playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('rest %s, choices %s: targets taught, no flags', (rest, a) => {
    for (const q of all) {
      const r = play(q, rest, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-ni-suru': ['takahashi_12', 'fujii_12', 'suzuki_17'],
      'g-nagara-gyakusetsu': ['buchou_mail', 'takahashi_mail'],
      'g-naa': ['buchou_window', 'suzuki_naa'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
      }
    expect(textOf(fm, 'takahashi_12')).toContain('十二日にしますわ')
    expect(textOf(fm, 'suzuki_17')).toContain('十七日にします')
    expect(textOf(fm, 'buchou_mail')).toContain('わかっていながら')
    expect(textOf(fm, 'buchou_window')).toContain('夏だなあ')
  })

  it('the sheet: closed 13–16 Aug, extra days the 12th or 17th, deadline 23 July', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'sheet')).toContain('八月十三日（金）〜十六日（月）')
    expect(textOf(fm, 'sheet')).toContain('七月二十三日（金）')
    for (const o of choiceOf(fm, 'c_plan').options) expect(o.text.raw).not.toMatch(/休みます/)
  })

  it('藤井さん asks about the 浴衣フェア; only non-f-m profiles are asked to the 花火 together', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const q of all) expect(textOf(q, 'fujii_ask')).toContain('浴衣フェア')
    expect(textOf(fm, 'fujii_ask')).toContain('友だちと')
    expect(textOf(fm, 'fujii_ask')).not.toContain('一緒に行きませんか')
    for (const q of [ff, mf, mm]) expect(textOf(q, 'fujii_ask')).toContain('一緒に行きませんか')
  })

  it('slip: reading mail every day anyway gets a note, then two plain answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_rest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_rest_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day229.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day229.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day229-holidays', location: 'office', time: '昼' })
  })
})
