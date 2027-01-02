// Scripted playthrough of the real day217-mama-call quest (content/quests/day217/mama-call.yaml) with QuestRunner.
// Day 217, 夜 at home (Sun 4 July, 九時, rain starting; all profiles): 母's call — 新幹線 seats on sale Tue 13 July
// (再来週) at 十時 (the 朝会 time); 父's 中干し ends this week; 陽太くん's 期末テスト over (Thu–Fri); taking 「お土産は
// いらない」 literally is the slip; おばあちゃん: forty days to go; 父 polite. Repeats g-kute-de and g-te-kara on
// all-profile nodes without variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day217/mama-call.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 217,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n ? JSON.stringify(n.text) : ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, miyage: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi', 'mama_date', 'n_techo', 'mama_time'])
  r.choose(a)
  walk(r, ['mama_hot', 'mama_nakaboshi'])
  r.choose(a)
  walk(r, ['mama_yota', 'mama_omiyage'])
  expect(nodeOf(r)).toBe('c_miyage')
  if (miyage === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_miyage_again')
    r.choose(a)
  } else r.choose(miyage)
  walk(r, ['mama_calendar', 'chichi'])
  r.choose(a)
  walk(r, ['chichi_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day217-mama-call playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, miyage %s: targets taught, no flags', (a, miyage) => {
    for (const q of quests) {
      const r = play(q, a, miyage)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-kute-de', 'g-te-kara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('all profiles, unreviewed or ai-checked', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
  })

  it('targets sit on all-profile nodes with the same text everywhere', () => {
    const where: Record<string, string[]> = { 'g-kute-de': ['mama_hot', 'mama_yota', 'chichi'], 'g-te-kara': ['mama_nakaboshi'] }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('keeps the facts: seats on sale 13 July at 十時, rain only from the night', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('十三日から買える')
    expect(body).toContain('再来週の火曜日')
    expect(body).toContain('朝の十時から売り出す')
    expect(body).toContain('夜九時。窓の外で、雨の音がし始めた')
    expect(body).not.toContain('ハルト')
  })

  it('slip: taking 「いらない」 literally gets a note, then only the two small-gift replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_miyage').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_miyage_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day217.yaml: mama-call is home 夜, the last quest before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day217.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day217-umeshu', 'day217-miwa-line', 'day217-ume-jam', 'day217-mama-call', 'review'])
    expect(day.slots[3]).toEqual({ quest: 'day217-mama-call', location: 'home', time: '夜' })
  })
})
