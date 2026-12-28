// Scripted playthrough of the real day242-lin-present quest (content/quests/day242/lin-present.yaml) with QuestRunner.
// Day 242, 夕方 (Thu 29 July; all profiles; office): 林さん's three-minute presentation (報連相, the rules, the 予約
// システム). Praising her Japanese as "like a Japanese person" is the slip. Targets g-nakutemo-kamawanai, g-you-ni-kuyou,
// g-sore-bunmyaku on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day242/lin-present.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 242,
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

const TARGETS = ['grammar:g-nakutemo-kamawanai', 'grammar:g-you-ni-kuyou', 'grammar:g-sore-bunmyaku']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, memo: 0 | 1, praise: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'lin_worry'])
  expect(nodeOf(r)).toBe('c_memo')
  r.choose(memo)
  walk(r, ['fujii_memo', 'n_whisper', 'n_room', 'buchou_start', 'lin_talk1', 'lin_talk2', 'lin_talk3', 'n_clap', 'buchou_sore', 'takahashi_q', 'lin_answer', 'takahashi_sore', 'buchou_word'])
  expect(nodeOf(r)).toBe('c_praise')
  if (praise === 'slip0' || praise === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['lin_stiff'])
    expect(nodeOf(r)).toBe('c_praise_again')
    r.choose(praise === 'slip0' ? 0 : 1)
  } else r.choose(praise)
  walk(r, ['lin_thanks', 'buchou_muri', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day242-lin-present playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip0'],
    [1, 'slip1'],
  ] as const)('memo %s, praise %s: all targets taught; no flags', (memo, praise) => {
    for (const q of quests) {
      const r = play(q, memo, praise)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: 日本人みたい; c_praise_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_praise').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('日本人みたい')
    const again = choiceOf(q, 'c_praise_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_memo').options) expect(o.etiquette).toBeUndefined()
  })

  it('story facts: three points, three minutes, her slip uncorrected, 無理するな; 林さん りんさん', () => {
    const q = quests[0]!
    expect(textOf(q, 'lin_talk1')).toContain('報連相')
    expect(textOf(q, 'lin_talk1')).toContain('皆さん、お疲れ様です。インターンの林美玲です。二週間で学んだことを、三つお話しします。一つ目は報連相、二つ目は会社のルール、三つ目は予約システムです。')
    expect(textOf(q, 'lin_talk3')).toContain('何かご質問はございますか')
    expect(textOf(q, 'lin_talk3')).toContain('予約システム')
    expect(textOf(q, 'lin_talk3')).toContain('やさしいのシステム')
    expect(textOf(q, 'open')).toContain('三分間')
    expect(textOf(q, 'buchou_muri')).toContain('無理するな')
    expect(textOf(q, 'close')).toContain('明日は、林さんの最後の日だ')
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-nakutemo-kamawanai': ['fujii_memo', 'buchou_start'],
      'g-you-ni-kuyou': ['n_whisper', 'lin_talk2'],
      'g-sore-bunmyaku': ['buchou_sore', 'takahashi_sore'],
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

  it('day242.yaml: the office slot is at 夕方, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day242.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day242-lin-present', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
