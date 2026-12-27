// Scripted playthrough of the real day223-aircon quest (content/quests/day223/aircon.yaml) with QuestRunner.
// Day 223, 昼 (Sat 10 July; all profiles): the エアコン filter by the manual (two document nodes); knocking the dust
// off on the balcony rail is the slip (佐藤さん's sheets); 佐藤さん over the 仕切り. Targets g-bakari-de,
// g-nai-to-end and g-koto-nominal on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day223/aircon.yaml', 'utf8')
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

const TARGETS = ['grammar:g-bakari-de', 'grammar:g-nai-to-end', 'grammar:g-koto-nominal']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, dust: 0 | 1 | 'slip', explain: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_warm', 'n_think', 'manual1', 'n_plug', 'n_filter', 'manual2'])
  expect(nodeOf(r)).toBe('c_dust')
  if (dust === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['n_dust_slip', 'sato_slip'])
    expect(nodeOf(r)).toBe('c_dust_again')
    r.choose(explain)
  } else r.choose(dust)
  walk(r, ['n_wash', 'n_dry', 'sato_ask', 'sato_how'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(explain)
  walk(r, ['sato_try', 'n_hour', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day223-aircon playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('dust %s, explain %s: all targets taught; no flags', (dust, explain) => {
    for (const q of quests) {
      const r = play(q, dust, explain)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the manual is two document nodes with the five steps in written style', () => {
    const q = quests[0]!
    for (const id of ['manual1', 'manual2']) {
      const n = q.nodes[id]
      expect(n?.type === 'line' && n.style, id).toBe('document')
    }
    const m = textOf(q, 'manual1') + textOf(q, 'manual2')
    for (const s of ['電源プラグを抜いて', 'フィルターを外して', '掃除機', '水洗い', '陰干し', '直射日光']) expect(m).toContain(s)
  })

  it('the slip: knocking the dust off on the balcony rail; c_dust_again offers the two indoor ways', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_dust').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('手すり')
    expect(textOf(q, 'sato_slip')).toContain('シーツ')
    const again = choiceOf(q, 'c_dust_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('手すり')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-bakari-de': ['n_warm', 'sato_ask'],
      'g-nai-to-end': ['n_think', 'n_plug'],
      'g-koto-nominal': ['manual1', 'sato_how'],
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

  it('day223.yaml: the aircon slot is the second, at home at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day223.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day223-aircon', location: 'home', time: '昼' })
  })
})
