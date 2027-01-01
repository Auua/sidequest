// Scripted playthrough of the real day255-yamanohi quest (content/quests/day255/yamanohi.yaml) with QuestRunner.
// Day 255, 朝 on the 土手 (Wed 11 Aug, 山の日; all profiles): an early walk with 佐藤さん; the hill across the river,
// 星見山, is famous for its autumn leaves and its path suits beginners. Telling her the hill is too much for her now is
// the slip. Targets g-de-yuumei, g-muki on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day255/yamanohi.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 255,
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
const TARGETS = ['g-de-yuumei', 'g-muki']

const play = (q: CompiledQuest, typed: string, holiday: boolean, hill: 0 | 1 | 'slip', again: 0 | 1, obon: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_dote', 'n_morning', 'sato_today'])
  expect(nodeOf(r)).toBe('i_day')
  expect(r.submit('海の日です')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (holiday) walk(r, ['sato_holiday'])
  walk(r, ['sato_yamanohi', 'n_hill', 'sato_hoshimi', 'n_koyo', 'sato_path'])
  expect(nodeOf(r)).toBe('c_hill')
  if (hill === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_hill_again')
    r.choose(again)
  } else r.choose(hill)
  walk(r, ['sato_husband', 'sato_family'])
  expect(nodeOf(r)).toBe('c_obon')
  r.choose(obon)
  walk(r, ['sato_obon', 'n_back', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day255-yamanohi playthrough', () => {
  it.each([
    ['山の日です', false, 0, 0, 0],
    ['祝日です', true, 1, 0, 1],
    ['今日は山の日です', false, 'slip', 1, 1],
    ['休みです', true, 'slip', 0, 0],
  ] as const)('typed %s (holiday branch %s), hill %s / %s, obon %s: both targets taught, no flags', (typed, holiday, hill, again, obon) => {
    for (const q of all) {
      const r = play(q, typed, holiday, hill, again, obon)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-de-yuumei': ['sato_hoshimi', 'n_back'],
      'g-muki': ['sato_path', 'sato_family'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the hill is 星見山 (never 若葉), two Tatoeba lines are verbatim, nothing about the plants (day 256)', () => {
    const body = SRC.slice(SRC.indexOf('nodes:'))
    expect(body).toContain('星見山')
    expect(body).not.toContain('若葉')
    expect(body).not.toContain('ゼラニウム')
    expect(body).not.toContain('バジル')
    expect(SRC).toContain('source: tatoeba:126236')
    expect(SRC).toContain('source: tatoeba:148219')
  })

  it('slip: calling the hill too much for her gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_hill').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_hill_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
