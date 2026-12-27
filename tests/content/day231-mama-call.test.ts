// Scripted playthrough of the real day231-mama-call quest (content/quests/day231/mama-call.yaml) with QuestRunner.
// Day 231, 夜 (Sun 18 July; all profiles): 母 — 父 won't rest in the heat (休もうとしない); telling him he's too old for
// the 田んぼ is the slip; the 新幹線 times passed on to 父 (typed: 十二時二十二分). Targets g-you-to-shinai, g-kedo and
// g-sou-desune on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day231/mama-call.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 231,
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

const TARGETS = ['grammar:g-you-to-shinai', 'grammar:g-kedo', 'grammar:g-sou-desune']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const toArrive = (q: CompiledQuest, heat: 0 | 1 | 'slip' = 0, a: 0 | 1 = 0) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi', 'mama_heat', 'n_heat'])
  expect(nodeOf(r)).toBe('c_heat')
  if (heat === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mama_slip'])
    expect(nodeOf(r)).toBe('c_heat_again')
    r.choose(a)
  } else r.choose(heat)
  walk(r, ['mama_worry', 'chichi_hi'])
  r.choose(a)
  walk(r, ['chichi_hat', 'chichi_time', 'n_conf', 'n_seat'])
  expect(nodeOf(r)).toBe('q_arrive')
  return r
}

const finish = (r: QuestRunner, a: 0 | 1) => {
  walk(r, ['chichi_ok'])
  r.choose(a)
  walk(r, ['chichi_sou', 'mama_back', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day231-mama-call playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('heat %s, choices %s: all targets taught; no flags', (heat, a) => {
    for (const q of quests) {
      const r = toArrive(q, heat, a)
      expect(r.submit('三時二十分です')).toEqual({ correct: false })
      expect(r.submit('十二時二十二分です')).toEqual({ correct: true })
      finish(r, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('typed branches: the departure time or a rough time get 父 asking again, then the arrival time goes on', () => {
    const q = quests[0]!
    for (const [answer, node] of [
      ['九時十二分です', 'chichi_depart'],
      ['お昼ごろです', 'chichi_exact'],
      ['十二時半ごろです', 'chichi_exact'],
    ] as const) {
      const r = toArrive(q)
      expect(r.submit(answer), answer).toEqual({ correct: true })
      walk(r, [node])
      expect(nodeOf(r)).toBe('q_arrive')
      expect(r.submit('12時22分に着きます')).toEqual({ correct: true })
      finish(r, 0)
    }
  })

  it('typed: the arrival time in kanji, digits or with the departure; other times miss', () => {
    const q = quests[0]!
    for (const ok of ['十二時二十二分', '12時22分です', '十二時二十二分着です', '九時十二分に出て、十二時二十二分に着きます', '着くのは十二時二十二分です']) {
      const r = toArrive(q)
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('chichi_ok')
    }
    for (const bad of ['十五時二十分です', '十二時十二分です', '二時二十二分です', '七号車です', 'はい']) expect(toArrive(q).submit(bad), bad).toEqual({ correct: false })
  })

  it('the times follow the controller rulings; 父 polite and meets her at the 改札', () => {
    const q = quests[0]!
    const conf = textOf(q, 'n_conf')
    for (const s of ['八月十三日（金）', '九時十二分発', '十二時二十二分着', '７号車', '１２番Ｃ（通路側）', '八月十六日（月）', '十五時二十分発']) expect(conf).toContain(s)
    expect(q.nodes.n_conf?.type === 'line' && q.nodes.n_conf.style).toBe('document')
    expect(textOf(q, 'n_seat')).toContain('窓側は、もう残っていなかった')
    expect(textOf(q, 'chichi_ok')).toContain('改札')
    for (const id of ['chichi_hi', 'chichi_hat', 'chichi_time', 'chichi_ok', 'chichi_sou']) expect(textOf(q, id), id).toMatch(/(です|ます|ましょう|ください)(よ|ね|から)?。$/)
    expect(textOf(q, 'mama_back')).toContain('あと二十六日')
  })

  it('the slip: too old for the 田んぼ; c_heat_again offers only the two caring options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_heat').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('もう年')
    const again = choiceOf(q, 'c_heat_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('やめたら')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-you-to-shinai': ['mama_heat', 'close'],
      'g-kedo': ['chichi_hi', 'mama_bye'],
      'g-sou-desune': ['chichi_sou'],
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
    expect(textOf(quests[0]!, 'mama_heat')).toContain('休もうとしない')
    expect(textOf(quests[0]!, 'chichi_sou')).toMatch(/^そうですね。/)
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

  it('day231.yaml: draft at 昼, mama-call at 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day231.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day231-draft', location: 'home', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day231-mama-call', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
