// Scripted playthrough of the real day218-platform quest (content/quests/day218/platform.yaml) with QuestRunner.
// Day 218, 夕方 (Mon 5 July; all profiles; town station): a man in his sixties pale on a 一番線 bench; the player fetches
// the 駅員 (typed: 一番線); the 待合室, water, the delayed 下り announcement, the 駅事務室. Reaching for the 非常停止ボタン
// is the slip. Targets g-no-dewa-nai-ka and g-yotei on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day218/platform.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 218,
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

const TARGETS = ['grammar:g-yotei', 'grammar:g-no-dewa-nai-ka']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, ask: 0 | 1, help: 0 | 1 | 'slip', again: 0 | 1, answer: string, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_man'])
  r.choose(ask)
  walk(r, ['man_reply', 'n_think'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['woman_stop'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(again)
  } else r.choose(help)
  walk(r, ['n_run', 'ekiin_ask', 'n_tell'])
  expect(nodeOf(r)).toBe('q_where')
  expect(r.submit('二番線です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['ekiin_go', 'n_up', 'ekiin_guess', 'n_waiting', 'ekiin_water', 'man_better', 'announce', 'man_plan', 'ekiin_rest', 'man_ok'])
  r.choose(bye)
  walk(r, ['man_thanks', 'ekiin_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day218-platform playthrough', () => {
  it.each([
    [0, 0, 0, '一番線です', 0],
    [1, 1, 0, '一番線のベンチです', 1],
    [0, 'slip', 0, '下りのホームです', 1],
    [1, 'slip', 1, 'いちばんせん', 0],
  ] as const)('ask %s, help %s (again %s), typed %s: all targets taught; no flags', (ask, help, again, answer, bye) => {
    for (const q of quests) {
      const r = play(q, ask, help, again, answer, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: the emergency stop button; c_help_again offers the two other replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('非常停止ボタン')
    const again = choiceOf(q, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: 一番線 (or 下りのホーム) goes on; other platforms and bare replies miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_where' }, fresh())
    for (const ok of ['一番線です', '一番線', 'いちばんせんです', '一番線のベンチに座っています', '上の一番線です', '下りのホームです', '下りの一番線です']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('ekiin_go')
    }
    for (const bad of ['二番線です', '上りのホームです', '改札です', 'はい', 'ベンチです', '待合室です']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the story facts: 一番線 下り, the five-minute delay, 六時二十分, the daughter fetches him', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_man')).toContain('一番線のベンチ')
    expect(textOf(q, 'announce')).toContain('五分ほど遅れて')
    expect(textOf(q, 'announce')).toContain('六時二十分ごろ到着する予定です')
    expect(textOf(q, 'ekiin_rest')).toContain('駅事務室')
    expect(textOf(q, 'man_ok')).toContain('迎えに来てもらいましょう')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-no-dewa-nai-ka': ['n_think', 'ekiin_guess'],
      'g-yotei': ['announce', 'man_plan'],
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

  it('day218.yaml: the town station slot is at 夕方, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day218.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day218-platform', location: 'station', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
