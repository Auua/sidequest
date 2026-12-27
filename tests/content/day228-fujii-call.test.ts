// Scripted playthrough of the real day228-fujii-call quest (content/quests/day228/fujii-call.yaml) with QuestRunner.
// Day 228, 昼 (Thu 15 July; all profiles; office): 藤井さん's first call alone to 井上さん, confirming the deadline fix
// that went live on Tue 13 July; the player sits beside her. Taking the phone from her is the slip; a note helps and
// she says 「確認して、折り返し」 herself (fujii +1). Target g-tatte on two all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day228/fujii-call.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 228,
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

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, help: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_ask', 'n_why', 'memo'])
  r.choose(a)
  walk(r, ['suzuki_tatte', 'call_start', 'call_main', 'call_good', 'call_stuck'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_help'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(a)
  } else r.choose(help)
  walk(r, ['fujii_callback', 'n_hangup', 'fujii_after', 'suzuki_after', 'fujii_report'])
  r.choose(a)
  walk(r, ['takahashi_red', 'fujii_yes', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day228-fujii-call playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, help %s: g-tatte taught; fujii +1; no flags', (a, help) => {
    for (const q of quests) {
      const r = play(q, a, help)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-tatte')
    }
  })

  it('the slip: taking over the call; c_help_again offers the two helping options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('代わって')
    expect(opts[2]?.effects).toBeUndefined()
    const again = choiceOf(q, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the ruling: the fix went live on Tue 13 July after Monday\'s test; the call goes fine', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_why')).toMatch(/先週の火曜日にテストをして、今週の火曜日、十三日に、高橋さんが本番に出した/)
    expect(textOf(q, 'call_good')).toContain('一件もなかった')
    expect(textOf(q, 'fujii_callback')).toContain('折り返しお電話いたします')
  })

  it('the target sits on two nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    for (const id of ['suzuki_tatte', 'suzuki_after']) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain('g-tatte')
      for (const q of quests) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain('grammar:g-tatte')
      }
    }
    expect(SRC).not.toContain('variants:')
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day228.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day228.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day228-fujii-call', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
