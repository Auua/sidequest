// Scripted playthrough of the real day152-konbini quest (content/quests/day152/konbini.yaml) with QuestRunner.
// Day 152, 夜 at the town konbini (Fri 30 Apr; all profiles): food for tomorrow's 七時 新幹線 (f-m: for two), crisps she
// picks up without meaning to (つい), the typed question about a portable battery, cash at the ATM (ついでに), the second
// till (going ahead of the man who was first is the slip); f-m: ハルト can't sleep; others: 母's LINE. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day152/konbini.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 152,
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, till: 0 | 1 | 'slip', ask: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'plan'])
  r.choose(a)
  walk(r, ['crisps'])
  r.choose(a)
  walk(r, ['battery'])
  expect(nodeOf(r)).toBe('ask_q')
  r.submit(ask)
  if (r.view().kind === 'feedback') r.advance()
  walk(r, ['clerk_where', 'atm', 'queue'])
  expect(nodeOf(r)).toBe('till_pick')
  if (till === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['till_slip'])
    expect(nodeOf(r)).toBe('till_again')
    r.choose(a)
  } else r.choose(till)
  walk(r, ['clerk_trip'])
  r.choose(a)
  walk(r, ['clerk_bye', 'outside', 'phone'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day152-konbini playthrough', () => {
  it.each([
    [0, 0, 'モバイルバッテリーはありますか'],
    [1, 1, 'モバイルバッテリーを探しているんですが'],
    [0, 'slip', '充電器はどこですか'],
    [1, 'slip', 'すみません、モバイルバッテリーって置いてありますか'],
  ] as const)('choices %s, till %s, typed %s → the end; targets taught, no flags', (a, till, ask) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, till, ask)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-tsui-te-shimau', 'g-tsuide-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the typed question rejects a bare noun and dry-cell batteries', () => {
    for (const bad of ['モバイルバッテリー', '電池はありますか', 'はい']) {
      const r = new QuestRunner(fm, fresh())
      walk(r, ['open', 'plan'])
      r.choose(0)
      walk(r, ['crisps'])
      r.choose(0)
      walk(r, ['battery'])
      r.submit(bad)
      expect(nodeOf(r), bad).toBe('ask_q')
    }
  })

  it('slip: hurrying to the new till gets a note, then only the two polite options', () => {
    const opts = choiceOf(fm, 'till_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    expect(choiceOf(fm, 'till_again').options).toHaveLength(2)
  })

  it('f-m: ハルト and food for two; others: 母, food for one', () => {
    expect(lineOf(fm, 'plan').text.raw).toContain('ハルト')
    expect(lineOf(fm, 'phone').speaker).toBe('partner')
    expect(choiceOf(fm, 'food_pick').options[0]?.text.raw).toContain('ハルトの分')
    for (const q of [ff, mm]) {
      expect(lineOf(q, 'plan').text.raw).not.toContain('ハルト')
      expect(lineOf(q, 'phone').speaker).toBe('mama')
      expect(lineOf(q, 'close').text.raw).not.toContain('よろしくな')
      for (const o of choiceOf(q, 'food_pick').options) expect(o.text.raw).toContain('二本')
    }
  })

  it('targets sit on all-profile lines with no variants', () => {
    for (const q of [fm, ff, mm]) {
      expect(lineOf(q, 'crisps').text.raw).toContain('つい手に取ってしまう')
      expect(lineOf(q, 'atm').text.raw).toContain('買い物のついでに')
    }
  })
})
