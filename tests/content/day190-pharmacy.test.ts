// Scripted playthrough of the real day190-pharmacy quest (content/quests/day190/pharmacy.yaml) with QuestRunner.
// Day 190, 夕方 at the 薬局 (Mon 7 June; all profiles): heat drinks. Typed: whether she knows 経口補水液 (いいえ、知りません
// family; branch はい、知っています) and what she buys (両方／一本ずつ; branches one kind only). Opening the drink before
// paying is the slip. Targets g-shitte-iru, g-sugiru, g-naide on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day190/pharmacy.yaml', 'utf8')
const TARGETS = ['g-shitte-iru', 'g-sugiru', 'g-naide']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 190,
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

const play = (q: CompiledQuest, know: string, knowNode: string, cold: 0 | 1, buy: string, buyNodes: string[], suzuki: 0 | 1, wait: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'shelf', 'pharm_hi'])
  expect(nodeOf(r)).toBe('know_q')
  for (const w of ['はい', 'いいえ', '知っていません']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(know)).toEqual({ correct: true })
  walk(r, [knowNode, 'pharm_diff', 'pharm_sugiru', 'pharm_naide'])
  r.choose(cold)
  walk(r, [cold === 0 ? 'pharm_cold' : 'pharm_aircon'])
  expect(nodeOf(r)).toBe('buy_q')
  expect(r.submit('どちらでもいいです')).toEqual({ correct: false })
  expect(r.submit(buy)).toEqual({ correct: true })
  walk(r, [...buyNodes, 'buy_both', 'pharm_ame'])
  r.choose(suzuki)
  walk(r, [suzuki === 0 ? 'pharm_suzuki' : 'pharm_share'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(cold)
  } else r.choose(wait)
  walk(r, ['pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day190-pharmacy playthrough', () => {
  it.each([
    ['いいえ、知りません', 'pharm_explain', 0, '両方ください', [], 0, 0],
    ['名前は知っています', 'pharm_explain', 1, '一本ずつ', [], 1, 1],
    ['はい、知っています', 'pharm_know', 0, 'スポーツドリンクをください', ['buy_sports'], 1, 'slip'],
    ['聞いたことはあります', 'pharm_explain', 1, '経口補水液を一本ください', ['buy_ors'], 0, 'slip'],
  ] as const)('knows %s → %s; buys per path: all targets taught, no flags', (know, knowNode, cold, buy, buyNodes, suzuki, wait) => {
    for (const q of all) {
      const r = play(q, know, knowNode, cold, buy, [...buyNodes], suzuki, wait)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes with no variants', () => {
    const where: Record<string, string[]> = {
      'g-shitte-iru': ['pharm_explain', 'pharm_know', 'pharm_suzuki', 'pharm_share'],
      'g-sugiru': ['pharm_sugiru', 'pharm_cold'],
      'g-naide': ['pharm_naide'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
  })

  it('slip: opening the drink before paying gets a note, then only the two apologies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_wait_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
