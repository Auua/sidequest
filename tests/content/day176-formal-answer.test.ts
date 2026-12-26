// Scripted playthrough of the real day176-formal-answer quest (content/quests/day176/formal-answer.yaml) with
// QuestRunner. Day 176, 夕方 at the office (Mon 24 May; all profiles): 部長 reads 森課長's formal order for phase 2 (the
// waiting count, the notebook input screen; in use from Fri 25 June; quote by Fri 28 May; 松田さん's call Mon 31 May at
// 二時). Promising the date to the client at once is the slip. The day-176 targets repeat on all-profile lines. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day176/formal-answer.yaml', 'utf8')
const TARGETS = ['g-nakereba-naranai', 'g-jisho-jikan', 'g-itsu']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 176,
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

const play = (q: CompiledQuest, ok: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'b_call', 'mail1', 'mail2', 'mail3', 'mail4', 'b_yes', 'f_glad', 't_month', 'b_tanto'])
  expect(nodeOf(r)).toBe('c_ok')
  if (ok === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ok_slip'])
    expect(nodeOf(r)).toBe('c_ok_again')
    r.choose(a)
  } else r.choose(ok)
  walk(r, ['b_quote', 't_board', 'f_tests', 'b_fujii', 'f_when', 't_when', 'b_reply'])
  r.choose(a)
  walk(r, ['reply_doc', 'note'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day176-formal-answer playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('route %s, choices %s: all targets taught, no flags', (ok, a) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, ok, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-nakereba-naranai': ['b_quote'],
      'g-jisho-jikan': ['b_quote'],
      'g-itsu': ['f_when'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('the mail carries the agreed dates', () => {
    const text = (id: string) => {
      const n = fm.nodes[id]
      return n && 'text' in n ? JSON.stringify(n.text) : ''
    }
    expect(text('mail4')).toContain('六月二十五日')
    expect(text('mail4')).toContain('五月二十八日')
    expect(text('mail4')).toContain('五月三十一日')
  })

  it('slip: promising the date at once gets a note, then only the two careful answers', () => {
    const opts = choiceOf(fm, 'c_ok').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_ok_again').options
    expect(again.map((o) => o.next)).toEqual(['b_quote', 'b_quote'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
