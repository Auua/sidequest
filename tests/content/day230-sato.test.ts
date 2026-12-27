// Scripted playthrough of the real day230-sato quest (content/quests/day230/sato.yaml) with QuestRunner. Day 230, 夕方
// at home (Sat 17 July; all profiles): 佐藤さん sees the 浴衣 bag and offers to dress the player on Sat 24 July at 五時 at
// ３０６ (male players: she ties the 帯). Offering to pay is the slip. Target g-kata on all-profile nodes. sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day230/sato.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 230,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
}, 60000)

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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, thanks: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_bag'])
  r.choose(a)
  walk(r, ['sato_see', 'sato_kata'])
  r.choose(a)
  walk(r, ['sato_offer', 'sato_learn', 'sato_time'])
  r.choose(a)
  walk(r, ['sato_five'])
  expect(nodeOf(r)).toBe('c_thanks')
  if (thanks === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_thanks_again')
    r.choose(a)
  } else r.choose(thanks)
  walk(r, ['sato_bring', 'sato_memory'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day230-sato playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, thanks %s: g-kata taught, sato +1, no flags', (a, thanks) => {
    for (const q of all) {
      const r = play(q, a, thanks)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-kata')
    }
  })

  it('g-kata sits on nodes every profile sees, with the same text everywhere', () => {
    const [fm] = all as [CompiledQuest]
    for (const id of ['sato_kata', 'sato_learn'])
      for (const q of all) {
        expect(teachIds(q, id)).toContain('grammar:g-kata')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    expect(textOf(fm, 'sato_kata')).toContain('着方')
    expect(textOf(fm, 'sato_kata')).toContain('帯の結び方')
  })

  it('the dressing: Sat 24 July, 五時, at ３０６; male players get the 帯 tied', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const q of all) {
      expect(textOf(q, 'sato_five')).toContain('二十四日の五時')
      expect(textOf(q, 'close')).toContain('七月二十四日')
      expect(textOf(q, 'close')).toContain('３０６')
    }
    for (const q of [fm, ff]) expect(textOf(q, 'sato_offer')).toContain('着せてあげる')
    for (const q of [mf, mm]) expect(textOf(q, 'sato_offer')).toContain('帯を結んであげる')
    // the meeting time is fixed by LINE tonight, not here
    for (const o of choiceOf(fm, 'c_time').options) expect(o.text.raw).toMatch(/たぶん|と思います/)
  })

  it('slip: offering money gets a note, then two thank-you answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_thanks').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('払います')
    const again = choiceOf(fm, 'c_thanks_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day230.yaml slot after the yukata', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day230.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day230-sato', location: 'home', time: '夕方' })
  })
})
