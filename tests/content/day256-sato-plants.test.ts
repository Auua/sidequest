// Scripted playthrough of the real day256-sato-plants quest (content/quests/day256/sato-plants.yaml) with QuestRunner.
// Day 256, 夕方 at home (Thu 12 Aug; all profiles): 佐藤さん keeps the ゼラニウム and バジル on her balcony in ３０６ for
// the four days; leaving them in the shared corridor is the slip; typed return day (Mon 16, evening); 母's LINE per
// takkyubin_slot. Targets g-wa-mochiron, g-nai-uchi-ni on all-profile nodes. takkyubin_slot read, never set; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day256/sato-plants.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 256,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const TARGETS = ['g-wa-mochiron', 'g-nai-uchi-ni']

const MAMA: Record<string, string> = { gozen: 'mama_gozen', yugata: 'mama_yugata', '': 'mama_plain' }

const play = (q: CompiledQuest, slot: string, ask: 0 | 1, carry: 0 | 1 | 'slip', again: 0 | 1, typed: string, thanks: 0 | 1) => {
  const r = new QuestRunner(q, fresh(slot ? { takkyubin_slot: slot } : {}))
  walk(r, ['open', 'n_sun', 'sato_hi'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(ask)
  walk(r, ['sato_idea', 'sato_water', 'sato_basil'])
  expect(nodeOf(r)).toBe('c_carry')
  if (carry === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_carry_again')
    r.choose(again)
  } else r.choose(carry)
  walk(r, ['sato_dark', 'n_carry', 'n_shade', 'sato_when'])
  expect(nodeOf(r)).toBe('i_back')
  expect(r.submit('日曜日です')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['sato_back'])
  expect(nodeOf(r)).toBe('c_thanks')
  r.choose(thanks)
  walk(r, ['n_line', MAMA[slot]!, 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day256-sato-plants playthrough', () => {
  it.each([
    ['gozen', 0, 0, 0, '月曜日の夜です', 0],
    ['yugata', 1, 'slip', 1, '十六日です', 1],
    ['', 0, 'slip', 0, '十六日の夜に帰ります', 1],
    ['gozen', 1, 1, 0, '月曜日です', 0],
  ] as const)('takkyubin_slot %s, carry %s: both targets taught, flag unchanged, sato +1', (slot, ask, carry, again, typed, thanks) => {
    for (const q of all) {
      const r = play(q, slot, ask, carry, again, typed, thanks)
      expect(r.state.flags).toEqual(slot ? { takkyubin_slot: slot } : {})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-wa-mochiron': ['sato_water', 'n_shade'],
      'g-nai-uchi-ni': ['sato_basil', 'sato_dark'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toMatch(/flags:/)
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('slip: leaving the pots in the corridor gets a note, then only the two carry-in replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_carry').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_carry_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
