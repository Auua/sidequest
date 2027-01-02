// Scripted playthrough of the real day215-retro quest (content/quests/day215/retro.yaml) with QuestRunner.
// Day 215, 昼 (Fri 2 July; all profiles; away showroom): the go-live 振り返り with 森課長, 松田さん and 井上さん.
// What went well (fewer calls); the one fix (the mail's deadline: at the top, 「午後二時十一分」, typed); blaming the
// older customers is the slip; 森課長's phase 3 idea (online booking from the autumn), nothing promised. Targets
// g-you-to-omotte-iru, g-nara and g-ba on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day215/retro.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 215,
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

const TARGETS = ['grammar:g-you-to-omotte-iru', 'grammar:g-nara', 'grammar:g-ba']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, good: 0 | 1, cause: 0 | 1 | 'slip', answer: string, gogo: boolean, phase3: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'matsuda_open', 'mori_open', 'inoue_good'])
  r.choose(good)
  walk(r, ['mori_fix', 'inoue_fix', 'memo'])
  expect(nodeOf(r)).toBe('c_cause')
  if (cause === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mori_slip'])
    expect(nodeOf(r)).toBe('c_cause_again')
    r.choose(good)
  } else r.choose(cause)
  walk(r, ['takahashi_idea'])
  expect(nodeOf(r)).toBe('q_time')
  expect(r.submit('十四時十一分')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (gogo) walk(r, ['takahashi_gogo'])
  walk(r, ['inoue_ba', 'takahashi_plan', 'mori_phase3', 'mori_nara', 'matsuda_ba', 'mori_idea'])
  r.choose(phase3)
  walk(r, ['sheet', 'n_leave', 'takahashi_nara', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day215-retro playthrough', () => {
  it.each([
    [0, 0, '午後二時十一分', false, 0],
    [1, 1, '午後2時11分までに', false, 1],
    [0, 'slip', '二時十一分', true, 1],
    [1, 'slip', 'ごごにじじゅういっぷんと書きます', false, 0],
  ] as const)('good %s, cause %s, typed %s: all targets taught; no flags', (good, cause, answer, gogo, phase3) => {
    for (const q of quests) {
      const r = play(q, good, cause, answer, gogo, phase3)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: blaming the older customers; c_cause_again offers the two other replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_cause').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('仕方ない')
    const again = choiceOf(q, 'c_cause_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: 午後二時十一分 goes on; without 午後 is the branch; 十四時十一分 is a miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_time' }, fresh())
    for (const ok of ['午後二時十一分', 'ごごにじじゅういっぷん', '午後２時１１分', '午後の二時十一分です', 'それなら午後二時十一分']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('inoue_ba')
    }
    for (const br of ['二時十一分', '2時11分', '二時十一分までに']) {
      const r = at()
      expect(r.submit(br), br).toEqual({ correct: true })
      expect(nodeOf(r), br).toBe('takahashi_gogo')
    }
    for (const bad of ['十四時十一分', '14時11分', '午前二時十一分', '午後二時', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('phase 3 is only an idea: nothing decided, nothing promised', () => {
    const q = quests[0]!
    expect(textOf(q, 'mori_phase3')).toContain('秋からは、お客様がご自分でネット予約できるようにしようと思っています')
    expect(textOf(q, 'mori_idea')).toContain('何も決まっておりません')
    expect(textOf(q, 'sheet')).toContain('まだアイデアの段階')
    for (const o of choiceOf(q, 'c_phase3').options) expect(o.text.raw).toContain('山本')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-you-to-omotte-iru': ['takahashi_plan', 'mori_phase3'],
      'g-nara': ['mori_nara', 'takahashi_nara'],
      'g-ba': ['inoue_ba', 'matsuda_ba'],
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

  it('day215.yaml: the showroom slot is an away slot at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day215.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day215-retro', location: 'station', away: 'showroom', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
