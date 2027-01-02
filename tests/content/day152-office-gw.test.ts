// Scripted playthrough of the real day152-office-gw quest (content/quests/day152/office-gw.yaml) with QuestRunner.
// Day 152, 夕方 at the office (Fri 30 Apr, the last day before Golden Week; all profiles): 中村さん's snacks, 鈴木さん's
// games, 藤井さん's holiday-mail question, the demo schedule with 部長 (launching straight in is the slip), 高橋さん's
// idea, よい連休を. Targets g-ndesuga, g-tsuide-ni, g-tsui-te-shimau on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day152/office-gw.yaml', 'utf8')
const TARGETS = ['g-ndesuga', 'g-tsuide-ni', 'g-tsui-te-shimau']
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, bucho: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_snacks'])
  expect(nodeOf(r)).toBe('snack_pick')
  r.choose(a)
  walk(r, ['suzuki_tsui', 'nakamura_tease', 'fujii_ask'])
  expect(nodeOf(r)).toBe('fujii_reply')
  r.choose(a)
  walk(r, ['fujii_relief', 'memo', 'think'])
  expect(nodeOf(r)).toBe('bucho_pick')
  if (bucho === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bucho_slip'])
    expect(nodeOf(r)).toBe('bucho_again')
    r.choose(a)
  } else r.choose(bucho)
  walk(r, ['bucho_listen', 'takahashi_idea', 'bucho_ok', 'suzuki_trash', 'nakamura_errand'])
  expect(nodeOf(r)).toBe('errand_pick')
  r.choose(a)
  walk(r, ['bucho_bye', 'fujii_bye'])
  expect(nodeOf(r)).toBe('bye_pick')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day152-office-gw playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, 部長 %s: all three targets taught, no flags', (a, bucho) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, bucho)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-ndesuga': ['fujii_ask', 'takahashi_idea', 'nakamura_errand'],
      'g-tsuide-ni': ['suzuki_trash', 'nakamura_errand', 'close'],
      'g-tsui-te-shimau': ['nakamura_snacks', 'suzuki_tsui', 'fujii_relief'],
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

  it('slip: launching straight in gets a note, then only the two polite openers', () => {
    const opts = choiceOf(fm, 'bucho_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'bucho_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    expect(again[0]?.text.raw).toContain('んですが')
  })
})
