// Scripted playthrough of the real day224-mama-call quest (content/quests/day224/mama-call.yaml) with QuestRunner.
// Day 224, 夜 (Sun 11 July; all profiles): 母 two days before the 新幹線 booking (Tue 13 July, 十時); booking during
// the 朝会 is the slip; 父's なぜなら. Targets g-no-darou-ka, g-nazenara and g-hazu-ga-nai on nodes with no variant.
// No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day224/mama-call.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 224,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-no-darou-ka', 'grammar:g-nazenara', 'grammar:g-hazu-ga-nai']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, when: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi', 'n_techo', 'mama_kenta'])
  expect(nodeOf(r)).toBe('c_when')
  if (when === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mama_slip'])
    expect(nodeOf(r)).toBe('c_when_again')
    r.choose(a)
  } else r.choose(when)
  walk(r, ['n_seat', 'mama_seat', 'chichi', 'mama_laugh'])
  r.choose(a)
  walk(r, ['mama_news'])
  r.choose(a)
  walk(r, [a === 0 ? 'mama_tomato' : 'mama_aircon', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day224-mama-call playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('when %s, choices %s: all targets taught; no flags', (when, a) => {
    for (const q of quests) {
      const r = play(q, when, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the booking: Tue 13 July at 十時, the day after tomorrow; 父 polite', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_techo')).toContain('七月十三日')
    expect(textOf(q, 'n_techo')).toContain('十時')
    expect(textOf(q, 'mama_hi')).toContain('あさっての火曜日')
    expect(textOf(q, 'chichi')).toMatch(/ください。.*からです。.*ています。/)
  })

  it('the slip: booking during the 朝会; c_when_again offers only after it or the day before', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_when').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('朝会の間')
    const again = choiceOf(q, 'c_when_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('間に')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-no-darou-ka': ['n_seat', 'close'],
      'g-nazenara': ['chichi'],
      'g-hazu-ga-nai': ['mama_kenta'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day224.yaml: the mama-call slot is the second, at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day224.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day224-mama-call', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
