// Scripted playthrough of the real day164-river-cleanup quest (content/quests/day164/river-cleanup.yaml) with
// QuestRunner. Day 164, 朝 on the 川沿いの土手 (Wed 12 May; all profiles): the 町内会's river clean-up before work with
// 佐藤さん, 山口さん, 中島さん and 蓮くん; slipping away without a word is the slip. Targets g-te-wa-ikenai-kara,
// g-sei-de, g-ta-bakari on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day164/river-cleanup.yaml', 'utf8')
const TARGETS = ['g-te-wa-ikenai-kara', 'g-sei-de', 'g-ta-bakari']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 164,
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, leave: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'notice', 'sato_hello'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(a)
  walk(r, ['kaichou', 'bags', 'yamaguchi', 'ren_gloves', 'naka_river', 'work', 'kaichou_bbq', 'sato_wind'])
  expect(nodeOf(r)).toBe('c_glass')
  r.choose(a)
  walk(r, ['kaichou_glass', 'sign', 'ren_find', 'naka_boots', 'time'])
  expect(nodeOf(r)).toBe('c_leave')
  if (leave === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['leave_slip'])
    expect(nodeOf(r)).toBe('c_leave_again')
    r.choose(a)
  } else r.choose(leave)
  walk(r, ['kaichou_thanks', 'sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day164-river-cleanup playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, leaving %s: all three targets taught, no flags', (a, leave) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, leave)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-te-wa-ikenai-kara': ['kaichou', 'naka_river', 'kaichou_glass'],
      'g-sei-de': ['kaichou_bbq', 'sato_wind'],
      'g-ta-bakari': ['yamaguchi', 'sign', 'naka_boots'],
    }
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(lineOf(fm, id).type).toBe('line')
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
  })

  it('蓮くん says お姉ちゃん to a female player and お兄ちゃん to a male one', () => {
    const r1 = new QuestRunner(fm, fresh())
    const r2 = new QuestRunner(mm, fresh())
    for (const r of [r1, r2]) {
      walk(r, ['open', 'notice', 'sato_hello'])
      r.choose(0)
      walk(r, ['kaichou', 'bags', 'yamaguchi', 'ren_gloves', 'naka_river', 'work', 'kaichou_bbq', 'sato_wind'])
      r.choose(0)
      walk(r, ['kaichou_glass', 'sign'])
    }
    const t = (r: QuestRunner) => {
      const v = r.view()
      return 'text' in v ? JSON.stringify(v.text) : ''
    }
    expect(t(r1)).toContain('お姉ちゃん')
    expect(t(r2)).toContain('お兄ちゃん')
  })

  it('slip: leaving without a word gets a note, then only the two polite exits', () => {
    const opts = choiceOf(fm, 'c_leave').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_leave_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
