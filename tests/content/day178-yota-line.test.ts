// Scripted playthrough of the real day178-yota-line quest (content/quests/day178/yota-line.yaml) with QuestRunner.
// Day 178, 夜 at home (Wed 26 May; all profiles): 陽太くん's video call the night before his first 定期テスト; he asks
// the English for 梅雨, 蒸し暑い and がんばって. Offering ten more questions at bedtime is the slip. Target
// g-wa-go-de-nan (and the review points g-to-iimasu, g-hou-ga) on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day178/yota-line.yaml', 'utf8')
const TARGETS = ['g-wa-go-de-nan', 'g-to-iimasu', 'g-hou-ga']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 178,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, a: 0 | 1, more: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yota_hi', 'kenta_quiz', 'yota_task', 'yota_q1'])
  r.choose(a)
  walk(r, ['yota_q1_ok', 'yota_q2'])
  r.choose(a)
  walk(r, ['kenta_word', 'yota_q3'])
  r.choose(a)
  walk(r, ['yota_more'])
  expect(nodeOf(r)).toBe('c_more')
  if (more === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_more_again')
    r.choose(a)
  } else r.choose(more)
  walk(r, ['yota_bed', 'kenta_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day178-yota-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, bedtime %s: all targets taught, no flags', (a, more) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, more)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-wa-go-de-nan': ['yota_q1', 'yota_q2', 'yota_q3'],
      'g-to-iimasu': ['yota_q1_ok'],
      'g-hou-ga': ['kenta_quiz'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
  })

  it('陽太くん says ちゃん to a female player and くん to a male one', () => {
    expect(textOf(fm, 'yota_hi')).toContain('{player}ちゃん')
    expect(textOf(ff, 'yota_hi')).toContain('{player}ちゃん')
    expect(textOf(mm, 'yota_hi')).toContain('{player}くん')
  })

  it('slip: ten more at bedtime gets a note, then only the two ways to say goodnight', () => {
    const opts = choiceOf(fm, 'c_more').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_more_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
