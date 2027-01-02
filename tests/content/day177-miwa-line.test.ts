// Scripted playthrough of the real day177-miwa-line quest (content/quests/day177/miwa-line.yaml) with QuestRunner.
// Day 177, 夜 at home (Tue 25 May; all profiles; phone): 美和さん's LINE about her first lesson (肉じゃが; the soy sauce's
// 「このくらい」 = 大さじ二杯半; the pot caught; 佐藤さん let her finish; next Sunday 卵焼き). Suggesting she leave it to her
// mother is the slip. Target g-ga-suki on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'
import { parseQuestYaml } from '../../src/content/schema'

const SRC = readFileSync('content/quests/day177/miwa-line.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 177,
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

const play = (q: CompiledQuest, a: 0 | 1, react: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'm_hi', 'm_train'])
  r.choose(a)
  walk(r, ['m_measure', 'photo'])
  r.choose(a)
  walk(r, ['m_burn', 'm_mother'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['m_father', 'm_skill'])
  r.choose(a)
  walk(r, ['m_share', 'm_next'])
  r.choose(a)
  walk(r, ['m_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day177-miwa-line playthrough', () => {
  it('is a phone scene for every profile', () => {
    const src = parseQuestYaml(SRC)
    expect(src.presentation).toBe('phone')
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
  })

  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, reaction %s: the target is taught, no flags', (a, react) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, react)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-ga-suki')
    }
  })

  it('the target sits on lines every profile sees; the quest has no variants', () => {
    for (const id of ['m_father', 'm_skill', 'm_next'])
      for (const q of [fm, ff, mm]) expect(teachIds(q, id), id).toContain('grammar:g-ga-suki')
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: leaving it to her mother gets a note, then only the two kind answers', () => {
    const opts = choiceOf(fm, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_react_again').options
    expect(again.map((o) => o.next)).toEqual(['m_father', 'm_father'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
