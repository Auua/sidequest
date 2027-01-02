// Scripted playthrough of the real day189-ironing quest (content/quests/day189/ironing.yaml) with QuestRunner.
// Day 189, 昼 at home (Sun 6 June; all profiles): ironing the summer blouses (male: shirts) for クールビズ; 佐藤さん's
// wall clock has stopped; a 単三電池 from the kitchen drawer; pointing to her age is the slip; 麦茶 or later; her
// 梅シロップ reminder. Targets g-ima-nanji, g-doko-ka, g-oki-ni on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day189/ironing.yaml', 'utf8')
const TARGETS = ['g-ima-nanji', 'g-doko-ka', 'g-oki-ni']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 189,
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
  mf = await compileFixture(SRC, 'm-f')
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
  const t = n && 'text' in n ? n.text : undefined
  return t ? t.tokens.map((k) => k.surface).join('') : ''
}

const play = (q: CompiledQuest, a: 0 | 1, help: 0 | 1 | 'slip', tea: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'iron', 'bell', 'sato_hi'])
  r.choose(a)
  walk(r, ['sato_clock', 'sato_battery'])
  r.choose(a)
  walk(r, ['drawer', 'sato_room'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(a)
  } else r.choose(help)
  walk(r, ['change', 'sato_nanji'])
  r.choose(a)
  walk(r, ['sato_set', 'sato_tea'])
  r.choose(tea)
  walk(r, [tea === 0 ? 'tea' : 'sato_later', 'sato_jar'])
  r.choose(a)
  walk(r, ['sato_bye', 'back'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day189-ironing playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('choices %s, help %s, tea %s: every target taught, no flags', (a, help, tea) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, help, tea)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the variant nodes teach no target', () => {
    const where: Record<string, string[]> = {
      'g-ima-nanji': ['sato_hi', 'sato_nanji'],
      'g-doko-ka': ['sato_battery', 'drawer', 'sato_tea'],
      'g-oki-ni': ['sato_clock', 'sato_set', 'sato_jar'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of [fm, ff, mf, mm]) for (const id of ['open', 'c_tea']) expect(teachIds(q, id).some((t) => t.startsWith('grammar:'))).toBe(false)
  })

  it('blouses for a female player, shirts for a male one', () => {
    for (const q of [fm, ff]) expect(textOf(q, 'open')).toContain('ブラウス')
    for (const q of [mf, mm]) {
      expect(textOf(q, 'open')).toContain('シャツ')
      expect(textOf(q, 'open')).not.toContain('ブラウス')
      expect(textOf(q, 'c_tea')).not.toContain('ブラウス')
    }
  })

  it('slip: pointing to her age gets a note, then only the two fine offers', () => {
    const opts = choiceOf(fm, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
