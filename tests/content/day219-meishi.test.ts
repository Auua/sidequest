// Scripted playthrough of the real day219-meishi quest (content/quests/day219/meishi.yaml) with QuestRunner.
// Day 219, 朝 (Tue 6 July; all profiles; office): 総務 brings 藤井さん's new 名刺 (開発部 開発チーム); the player shows her
// how to hand one over (turned so it can be read, both hands, fingers off the name); pocketing the practice card is the
// slip; 高橋さん finished the fix's tests last night. Targets g-you-ni-mokuteki, g-ageru-kansei and g-darou-to-omou on
// nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day219/meishi.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 219,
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

const TARGETS = ['grammar:g-you-ni-mokuteki', 'grammar:g-ageru-kansei', 'grammar:g-darou-to-omou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, recv: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'somu', 'n_card', 'fujii_wow', 'n_photo', 'fujii_ask', 'n_show', 'fujii_try', 'n_wrong', 'fujii_again'])
  expect(nodeOf(r)).toBe('c_recv')
  if (recv === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_recv_again')
    r.choose(again)
  } else r.choose(recv)
  walk(r, ['fujii_ok', 'takahashi_in', 'takahashi_test', 'fujii_test', 'takahashi_darou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day219-meishi playthrough', () => {
  it.each([
    [0, 0],
    [1, 0],
    ['slip', 0],
    ['slip', 1],
  ] as const)('receive %s (again %s): all targets taught; no flags', (recv, again) => {
    for (const q of quests) {
      const r = play(q, recv, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: one hand and into the pocket; c_recv_again offers two both-hands replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_recv').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('胸ポケット')
    const again = choiceOf(q, 'c_recv_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.etiquette).toBeUndefined()
      expect(o.text.raw).toContain('両手で')
    }
  })

  it('the story facts: the card, the fix tests, the online meeting', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_card')).toContain('開発部　開発チーム　藤井　葵')
    expect(textOf(q, 'n_show')).toContain('相手が読めるように')
    expect(textOf(q, 'takahashi_test')).toContain('午後二時十一分')
    expect(textOf(q, 'close')).toContain('十四日の打ち合わせはオンライン')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-you-ni-mokuteki': ['n_show', 'n_wrong', 'close'],
      'g-ageru-kansei': ['somu', 'takahashi_test', 'fujii_test'],
      'g-darou-to-omou': ['n_photo', 'takahashi_darou', 'close'],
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
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day219.yaml: the office slot is at 朝, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day219.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day219-meishi', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
