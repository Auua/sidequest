// Scripted playthrough of the real day223-plants quest (content/quests/day223/plants.yaml) with QuestRunner.
// Day 223, 朝 (Sat 10 July; all profiles): watering 藤井さん's two pots by her note while she is in 仙台. The
// ミニトマト gets plenty (one cup is corrected), the バジル is still damp and is left; phoning her on the 新幹線 is
// the slip. Targets g-nai-to-end and g-koto-nominal on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day223/plants.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 223,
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

const TARGETS = ['grammar:g-nai-to-end', 'grammar:g-koto-nominal']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, water: 0 | 'cup', basil: 0 | 1, report: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_pots', 'note', 'n_think', 'n_carry'])
  expect(nodeOf(r)).toBe('c_water')
  if (water === 'cup') {
    r.choose(1)
    walk(r, ['n_cup'])
    expect(nodeOf(r)).toBe('c_water_again')
    r.choose(0)
  } else r.choose(water)
  walk(r, ['n_tomato', 'n_basil'])
  expect(nodeOf(r)).toBe('c_basil')
  r.choose(basil)
  walk(r, ['n_basil_done', 'n_photo'])
  expect(nodeOf(r)).toBe('c_report')
  if (report === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['n_call', 'f_train'])
    expect(nodeOf(r)).toBe('c_report_again')
    r.choose(basil)
  } else r.choose(report)
  walk(r, ['f_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day223-plants playthrough', () => {
  it.each([
    [0, 0, 0],
    ['cup', 1, 1],
    [0, 1, 'slip'],
    ['cup', 0, 'slip'],
  ] as const)('water %s, basil %s, report %s: all targets taught; no flags', (water, basil, report) => {
    for (const q of quests) {
      const r = play(q, water, basil, report)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the note is 藤井さん\'s exact note, and the バジル is not watered', () => {
    const q = quests[0]!
    expect(textOf(q, 'note')).toBe('ミニトマトは朝たっぷり、バジルは土が乾いていたら。よろしくお願いします。藤井')
    expect(textOf(q, 'n_basil')).toContain('しっとり')
    for (const o of choiceOf(q, 'c_basil').options) expect(o.text.raw).not.toContain('あげる')
  })

  it('the one-cup pick is corrected without etiquette; c_water_again offers only plenty', () => {
    const q = quests[0]!
    expect(choiceOf(q, 'c_water').options.some((o) => o.etiquette)).toBe(false)
    for (const o of choiceOf(q, 'c_water_again').options) expect(o.text.raw).not.toContain('コップ')
  })

  it('the slip: phoning her on the 新幹線; c_report_again offers two LINE replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_report').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('電話')
    expect(textOf(q, 'f_train')).toContain('新幹線')
    expect(choiceOf(q, 'c_report_again').options).toHaveLength(2)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-nai-to-end': ['n_think', 'n_basil_done'],
      'g-koto-nominal': ['n_basil', 'f_reply'],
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

  it('day223.yaml: the plants slot is the first, at home in the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day223.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day223-plants', location: 'home', time: '朝' })
  })
})
