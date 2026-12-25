// Scripted playthrough of the real day154-engawa quest (content/quests/day154/engawa.yaml).
// Day 154, 夕方 at the 実家 (Sun 2 May; all profiles): tea on the 縁側 at sunset. f-m: 父 and ハルト talk quietly
// (barging in is the slip); 父: また、いつでも来てください. Others: 父 alone thinks aloud about staying on after 定年
// (「辞めちゃえば？」 is the slip), then asks about the bicycle and the eye re-test. Review only (no target).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'input' && n?.type !== 'choice') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const teachOf = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 154,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day154/engawa.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const finish = (r: QuestRunner, pick: 0 | 1) => {
  walk(r, ['sunset', 'tomorrow'])
  expect(nodeOf(r)).toBe('reply')
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
}
const base = (r: QuestRunner, slip: boolean) => {
  walk(r, ['tea_ask'])
  r.choose(1)
  walk(r, ['b_sit', 'b_work'])
  expect(nodeOf(r)).toBe('b_think')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['b_slip'])
    expect(nodeOf(r)).toBe('b_again')
    r.choose(1)
  } else r.choose(0)
  walk(r, ['b_reply', 'b_bike'])
  r.choose(1)
}
const fm = (r: QuestRunner, slip: boolean) => {
  walk(r, ['tea_ask'])
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('h_again')
    r.choose(0)
  } else r.choose(0)
  walk(r, ['h_listen', 'h_haruto', 'h_kind', 'h_join'])
}

describe('day154-engawa playthrough', () => {
  it('other profiles: 父 alone, both paths through b_think; no flags', () => {
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const slip of [false, true]) {
        const r = new QuestRunner(profiles[p]!, fresh())
        base(r, slip)
        finish(r, 0)
        expect(r.state.flags).toEqual({})
      }
    }
  })

  it('f-m: 父 and ハルト; waiting is fine, barging in is the slip; 父 invites him back', () => {
    const q = profiles['f-m']!
    for (const slip of [false, true]) {
      const r = new QuestRunner(q, fresh())
      fm(r, slip)
      finish(r, 1)
    }
    expect(textOf(q, 'h_kind')).toContain('また、いつでも来てください')
    expect(textOf(q, 'tomorrow')).toContain('お二人とも')
  })

  it('etiquette: one slip per path, the again-choices offer only the remaining two', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const first = p === 'f-m' ? choiceOf(q, 'engawa').options : choiceOf(q, 'b_think').options
      expect(first.filter((o) => o.etiquette).length).toBe(1)
      expect(first[2]?.etiquette).toBeTruthy()
    }
    const ba = choiceOf(profiles['m-m']!, 'b_again').options
    expect(ba.every((o) => o.next === 'b_reply' && !o.etiquette && !o.text.raw.includes('辞め'))).toBe(true)
    const ha = choiceOf(profiles['f-m']!, 'h_again').options
    expect(ha.every((o) => o.next === 'h_listen' && !o.etiquette)).toBe(true)
    expect(choiceOf(profiles['f-f']!, 'engawa').options.every((o) => o.next === 'b_sit' && !o.etiquette)).toBe(true)
  })

  it('ハルト only on the f-m path', () => {
    const fmOnly = new Set(['h_slip', 'h_again', 'h_listen', 'h_haruto', 'h_kind', 'h_join'])
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const [id, n] of Object.entries(profiles[p]!.nodes)) if (!fmOnly.has(id)) expect(JSON.stringify(n), `${p} ${id}`).not.toContain('ハルト')
    }
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(profiles['f-m']!)
    minimums(profiles['f-f']!)
    for (const p of ALL_PROFILES) expect(teachOf(profiles[p]!, 'engawa').length).toBeGreaterThan(0)
  })

  it('day154.yaml: the match, then the 縁側 (away jikka 夕方), then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day154.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day154-engawa', location: 'away', away: 'jikka', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
    expect(day.slots).toHaveLength(3)
  })
})
