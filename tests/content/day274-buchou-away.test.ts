// Scripted playthrough of the real day274-buchou-away quest (content/quests/day274/buchou-away.yaml) with QuestRunner.
// Day 274, 夕方 at the office (Mon 30 Aug; all profiles): 部長 is away; 松田さん phones and asks for 二時 on Thursday,
// which the player confirms in 部長's place; telling the client where 部長 is and that he has gone home is the slip.
// Then the player runs the 夕会 and writes the 日報. Targets g-ni-kawatte, g-ba-ii.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day274/buchou-away.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 274,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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
const TARGETS = ['g-ni-kawatte', 'g-ba-ii']

const play = (q: CompiledQuest, absent: 0 | 1 | 'slip', again: 0 | 1, confirm: 0 | 1, suzuki: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_ring', 'matsuda_hello'])
  expect(nodeOf(r)).toBe('c_absent')
  if (absent === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_matsuda'])
    expect(nodeOf(r)).toBe('c_absent_again')
    r.choose(again)
  } else {
    r.choose(absent)
  }
  walk(r, ['matsuda_time', 'n_recall'])
  expect(nodeOf(r)).toBe('c_confirm')
  r.choose(confirm)
  walk(r, ['n_confirm', 'takahashi_teikyu', 'n_yukai', 'n_open', 'nakamura_report', 'suzuki_report'])
  expect(nodeOf(r)).toBe('c_suzuki')
  r.choose(suzuki)
  walk(r, ['suzuki_ok', 'fujii_report', 'takahashi_report', 'n_end', 'n_nippou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day274-buchou-away playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 0, 1, 1],
    ['slip', 0, 0, 1],
    ['slip', 1, 1, 0],
  ] as const)('absent %s / %s, confirm %s, suzuki %s: both targets taught, no flags', (absent, again, confirm, suzuki) => {
    for (const q of all) {
      const r = play(q, absent, again, confirm, suzuki)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ni-kawatte': ['n_confirm', 'n_open', 'n_nippou'],
      'g-ba-ii': ['n_recall', 'suzuki_ok'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the rulings: 二時 on Thursday, 森課長 five minutes, Wednesday closed, report tomorrow', () => {
    expect(SRC).toContain('二時からで、いかがでしょうか')
    expect(SRC).toContain('最初の五分ほど、ごあいさつ')
    expect(SRC).toContain('九月二日の二時に、お待ちしております')
    expect(SRC).toContain('水曜日が定休日')
    expect(SRC).toContain('予定：明日の朝、部長に報告する')
    expect(SRC).toContain('部長に代わって、時間を決めた')
  })

  it('slip: saying where 部長 is gets a note, then only the two other answers', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_absent').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_absent_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
