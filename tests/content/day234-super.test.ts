// Scripted playthrough of the real day234-super quest (content/quests/day234/super.yaml) with QuestRunner.
// Day 234, 夕方 (Wed 21 July, 土用の丑の日; all profiles; slot super): the うなぎ queue and the last 国産 one. Asking the
// 店員 to keep one aside is the slip. Typed: which eel (国産 → next; 台湾産 and きざみ are branches, all fine). Targets
// g-arimashita-hakken, g-sou-desu-yousou on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day234/super.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 234,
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

const TARGETS = ['grammar:g-arimashita-hakken', 'grammar:g-sou-desu-yousou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, wait: 0 | 1 | 'slip', answer: string, after: string[], eat: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_koshi', 'poster', 'n_queue', 'woman_line', 'tenin_call'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tenin_slip'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(1)
  } else r.choose(wait)
  walk(r, ['n_turn', 'tenin_empty', 'tenin_found', 'n_look'])
  expect(nodeOf(r)).toBe('q_which')
  expect(r.submit('両方ください')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [...after, 'n_price', 'n_home', 'n_pan'])
  expect(nodeOf(r)).toBe('c_eat')
  r.choose(eat)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day234-super playthrough', () => {
  it.each([
    [0, '国産をください', ['tenin_kokusan'], 0],
    [1, '台湾産にします', ['tenin_taiwan', 'n_lin'], 1],
    ['slip', 'きざみうなぎをください', ['tenin_kizami'], 0],
    ['slip', 'それをください', ['tenin_kokusan'], 1],
  ] as const)('wait %s, typed %s: all targets taught; no flags', (wait, answer, after, eat) => {
    for (const q of quests) {
      const r = play(q, wait, answer, [...after], eat)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: asking for one to be kept aside; c_wait_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('取っておいて')
    const again = choiceOf(q, 'c_wait_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_eat').options) expect(o.etiquette).toBeUndefined()
  })

  it('typed: 国産 is next; 台湾産 and きざみ are branches; others miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_which' }, fresh())
    const cases: [string, string][] = [
      ['国産', 'tenin_kokusan'], ['じゃあ、国産で', 'tenin_kokusan'], ['最後の一尾をください', 'tenin_kokusan'], ['国産にします', 'tenin_kokusan'],
      ['台湾産', 'tenin_taiwan'], ['台湾のをください', 'tenin_taiwan'], ['安いほうをください', 'tenin_taiwan'],
      ['きざみ', 'tenin_kizami'], ['きざみにします', 'tenin_kizami'],
    ]
    for (const [ok, next] of cases) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe(next)
    }
    for (const bad of ['両方ください', 'はい', 'うなぎをください', '中国産をください']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the poster prices agree with the 店員; today is 土用の丑の日; the 古紙 morning', () => {
    const q = quests[0]!
    const poster = textOf(q, 'poster')
    expect(poster).toContain('土用の丑の日')
    expect(poster).toContain('国産　一尾　三千二百八十円')
    expect(poster).toContain('台湾産　一尾　千九百八十円')
    expect(poster).toContain('一パック　八百八十円')
    expect(textOf(q, 'tenin_kokusan')).toContain('三千二百八十円')
    expect(textOf(q, 'tenin_taiwan')).toContain('千九百八十円')
    expect(textOf(q, 'tenin_kizami')).toContain('八百八十円')
    expect(textOf(q, 'n_koshi')).toContain('古紙の日')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-arimashita-hakken': ['tenin_found', 'n_home'],
      'g-sou-desu-yousou': ['woman_line', 'n_look', 'n_pan'],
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

  it('day234.yaml: the super slot is at 夕方, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day234.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day234-super', location: 'super', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
