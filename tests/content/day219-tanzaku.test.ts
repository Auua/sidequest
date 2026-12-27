// Scripted playthrough of the real day219-tanzaku quest (content/quests/day219/tanzaku.yaml) with QuestRunner.
// Day 219, 夕方 (Tue 6 July; all profiles; away station-shops): the 商店街's 七夕まつり; the 笹 by the 和菓子屋, the
// children's 短冊, the handmade decorations; the player's own wish (typed: 日本語 / 仕事 / 家族, not tracked); pulling
// a branch down is the slip. Targets g-you-ni-mokuteki, g-darou-to-omou and g-ageru-kansei on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day219/tanzaku.yaml', 'utf8')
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

const TARGETS = ['grammar:g-you-ni-mokuteki', 'grammar:g-darou-to-omou', 'grammar:g-ageru-kansei']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const REPLY = { 日本語が上手になりますように: 'r_nihongo', 仕事がうまくいきますように: 'r_work', 家族がみんな元気でいられますように: 'r_family' } as const
type Wish = keyof typeof REPLY

const play = (q: CompiledQuest, kazari: 0 | 1, wish: Wish, hang: 0 | 1 | 'slip', again: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_wagashi', 'staff_hi', 'staff_kazari'])
  r.choose(kazari)
  walk(r, ['staff_low', 'tanzaku_doc', 'n_smile', 'staff_pen', 'n_desk'])
  expect(nodeOf(r)).toBe('q_wish')
  expect(r.submit('日本語が上手になりたい')).toEqual({ correct: false })
  expect(r.submit(wish)).toEqual({ correct: true })
  walk(r, [REPLY[wish], 'staff_tie'])
  expect(nodeOf(r)).toBe('c_hang')
  if (hang === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_slip'])
    expect(nodeOf(r)).toBe('c_hang_again')
    r.choose(again)
  } else r.choose(hang)
  walk(r, ['n_hung', 'staff_weather', 'n_sky'])
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day219-tanzaku playthrough', () => {
  it.each([
    [0, '日本語が上手になりますように', 0, 0, 0],
    [1, '仕事がうまくいきますように', 1, 0, 1],
    [0, '家族がみんな元気でいられますように', 'slip', 0, 1],
    [1, '日本語が上手になりますように', 'slip', 1, 0],
  ] as const)('kazari %s, wish %s, hang %s (again %s): all targets taught; no flags', (kazari, wish, hang, again, bye) => {
    for (const q of quests) {
      const r = play(q, kazari, wish, hang, again, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: pulling the branch down; c_hang_again offers the two other replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_hang').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('引っぱって')
    const again = choiceOf(q, 'c_hang_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: wishes in ように go to their reply; wishes without ように and bare words miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_wish' }, fresh())
    const cases: [string, string][] = [
      ['日本語がもっと上手になりますように', 'r_nihongo'],
      ['もっと日本語が上手になりますように', 'r_nihongo'],
      ['漢字が読めるようになりますように', 'r_nihongo'],
      ['提案書がうまくいきますように', 'r_work'],
      ['提案書が間に合いますように', 'r_work'],
      ['家族が元気でいられますように', 'r_family'],
      ['ずっと家族が元気でいられますように', 'r_family'],
    ]
    for (const [ans, next] of cases) {
      const r = at()
      expect(r.submit(ans), ans).toEqual({ correct: true })
      expect(nodeOf(r), ans).toBe(next)
    }
    for (const bad of ['日本語が上手になりたい', '上手になりますように', '日本語', '家族', 'はい', '家族が元気です']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('news facts only: the 和菓子屋 笹, 短冊 and pens for anyone, the 夜店; no numbers of 笹', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_wagashi')).toContain('和菓子屋の前の笹')
    expect(textOf(q, 'staff_pen')).toContain('だれが書いてもいい')
    expect(textOf(q, 'close')).toContain('夜店')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id), id).not.toMatch(/[十0-9]+本/)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-you-ni-mokuteki': ['staff_low', 'staff_tie'],
      'g-darou-to-omou': ['staff_weather', 'n_sky'],
      'g-ageru-kansei': ['staff_kazari'],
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
    // the wish-ように on the children's 短冊 is not tagged as the purpose ように
    expect(raw['tanzaku_doc'] && 'teach' in raw['tanzaku_doc'] ? raw['tanzaku_doc'].teach : undefined).toBeUndefined()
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

  it('day219.yaml: the 商店街 slot is an away slot at 夕方, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day219.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day219-tanzaku', location: 'station', away: 'station-shops', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
