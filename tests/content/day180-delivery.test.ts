// Scripted playthrough of the real day180-delivery quest (content/quests/day180/delivery.yaml) with QuestRunner.
// Day 180, 夜 at home (Fri 28 May; all profiles): the 除湿機 arrives at 八時二十分 (slot 八時〜九時); reads `dehumidifier`
// (bought | ordered opening, both rejoin); 佐藤さん sees the box; unpacking in the corridor is the slip; the tank is not
// pushed in, so the power won't come on; then the lamp, and water in the tank after an hour. Targets g-jidoushi-tadoushi
// and g-jidoushi-te-iru on all-profile nodes with no variants, on every path. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day180/delivery.yaml', 'utf8')
const TARGETS = ['g-jidoushi-tadoushi', 'g-jidoushi-te-iru']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, boolean>): StoryState => ({
  day: 180,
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

const play = (q: CompiledQuest, flags: Record<string, boolean>, a: 0 | 1, open: 1 | 2 | 'slip') => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, [flags.dehumidifier ? 'bought' : 'ordered', 'damp', 'chime', 'd_hello', 'd_box'])
  expect(nodeOf(r)).toBe('c_sign')
  r.choose(a)
  walk(r, ['d_bye', 'sato'])
  expect(nodeOf(r)).toBe('c_sato')
  r.choose(a)
  walk(r, ['sato_good'])
  expect(nodeOf(r)).toBe('c_open')
  if (open === 'slip') {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_open_again')
    r.choose(a)
  } else r.choose(open)
  walk(r, ['carry', 'unpack', 'plug', 'check'])
  expect(nodeOf(r)).toBe('c_tank')
  r.choose(a)
  walk(r, ['fixed', 'wait'])
  expect(nodeOf(r)).toBe('c_water')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day180-delivery playthrough', () => {
  it.each([
    [{ dehumidifier: true }, 0, 1],
    [{ dehumidifier: true }, 1, 'slip'],
    [{}, 0, 2],
    [{}, 1, 'slip'],
  ] as const)('flags %o, choices %s, corridor %s: both targets taught on every profile, flags unchanged', (flags, a, open) => {
    for (const q of all) {
      const r = play(q, flags, a, open)
      expect(r.state.flags).toEqual(flags)
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    const where: Record<string, string[]> = {
      'g-jidoushi-tadoushi': ['plug', 'check', 'fixed'],
      'g-jidoushi-te-iru': ['damp', 'check', 'fixed', 'wait'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('the delivery comes in the booked 八時〜九時 slot on both openings, and the model is not named', () => {
    const raw = (id: string) => {
      const n = all[0]?.nodes[id]
      return n && 'text' in n && n.text ? n.text.raw : ''
    }
    for (const id of ['bought', 'ordered']) expect(raw(id)).toContain('八時から九時まで')
    expect(raw('bought')).toContain('家電量販店')
    expect(raw('ordered')).not.toContain('家電量販店')
    expect(raw('chime')).toContain('八時二十分')
  })

  it('slip: unpacking in the corridor gets a note, then only the two remaining options', () => {
    const opts = choiceOf(all[0]!, 'c_open').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[0]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_open_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
