// Scripted playthrough of the real day158-gogatsubyou quest (content/quests/day158/gogatsubyou.yaml) with QuestRunner.
// Day 158, 夜 at home (Thu 6 May; all profiles): she can't sleep; 藤井さん's LINE (ringing her at once is the slip); a
// touch of 五月病; they will cycle to the station together at 七時四十分; warm milk as 母 made it. f-m: ハルト's good-night
// LINE replaces the narration of phone_down. 158 targets repeated on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day158/gogatsubyou.yaml', 'utf8')
const TARGETS = ['g-gimi', 'g-sou-mo-nai', 'g-mettani-nai']
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 158,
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

const play = (q: CompiledQuest, a: 0 | 1, reply: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'gogatsubyou', 'line_buzz', 'fujii_hello', 'fujii_rare'])
  expect(nodeOf(r)).toBe('reply_pick')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['call_slip'])
    expect(nodeOf(r)).toBe('reply_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['fujii_heavy'])
  expect(nodeOf(r)).toBe('comfort_pick')
  r.choose(a)
  walk(r, ['fujii_relief', 'fujii_ask'])
  expect(nodeOf(r)).toBe('ride_pick')
  r.choose(a)
  walk(r, ['fujii_time', 'milk', 'mama_milk', 'phone_down', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day158-gogatsubyou playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, reply %s: the 158 targets taught, no flags', (a, reply) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, reply)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-sou-mo-nai': ['open', 'close'],
      'g-mettani-nai': ['fujii_rare', 'mama_milk'],
      'g-gimi': ['fujii_heavy'],
    }
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
  })

  it('slip: ringing at midnight gets a note, then only the two LINE replies', () => {
    const opts = choiceOf(fm, 'reply_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m: ハルト says good night in phone_down; other profiles keep the narration', () => {
    expect(lineOf(fm, 'phone_down').speaker).toBe('partner')
    expect(lineOf(fm, 'phone_down').text.raw).toContain('おやすみ')
    for (const q of [ff, mm]) {
      expect(lineOf(q, 'phone_down').speaker).toBeUndefined()
      expect(lineOf(q, 'phone_down').text.raw).toContain('スマホの画面を消した')
    }
    expect(teachIds(fm, 'phone_down')).toEqual([])
  })

  it('the meeting time for tomorrow morning is fixed on every path', () => {
    expect(lineOf(fm, 'fujii_time').text.raw).toContain('七時四十分')
  })
})
