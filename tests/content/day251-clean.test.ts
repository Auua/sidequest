// Scripted playthrough of the real day251-clean quest (content/quests/day251/clean.yaml) with QuestRunner. Day 251, 昼 at
// home (Sat 7 August; all profiles): cleaning before the お盆 trip. The fridge (the jam pushed in at the back, the dressing
// she thought was fine; おばあちゃん's sweet stays, per obon_sweet), the dust on top of and behind the エアコン, the two
// 焼き菓子 boxes (opening one to taste is the slip). Targets g-komu, g-darake on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day251/clean.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 251,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

type Sweet = 'mizuyokan' | 'kuri_yokan' | undefined
const play = (q: CompiledQuest, sweet: Sweet, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh(sweet ? { obon_sweet: sweet } : {}))
  walk(r, ['open', 'n_list', 'n_fridge', 'n_jam'])
  walk(r, [sweet === 'mizuyokan' ? 'sweet_mizu' : sweet === 'kuri_yokan' ? 'sweet_kuri' : 'sweet_plain'])
  expect(nodeOf(r)).toBe('c_food')
  r.choose(a)
  walk(r, ['food_ok', 'n_aircon', 'n_dust'])
  expect(nodeOf(r)).toBe('c_tool')
  r.choose(a)
  walk(r, ['n_suck', 'n_hands', 'n_bag'])
  expect(nodeOf(r)).toBe('c_box')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('taste_slip')
  }
  r.choose(a)
  walk(r, ['box_ok', 'n_floor', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day251-clean playthrough', () => {
  it.each([
    ['mizuyokan', 0, false],
    ['kuri_yokan', 1, true],
    [undefined, 0, true],
    [undefined, 1, false],
  ] as const)('obon_sweet %s, choice %s, slip %s: both targets taught, no flags set', (sweet, a, slip) => {
    for (const q of all) {
      const r = play(q, sweet, a, slip)
      expect(r.state.flags).toEqual(sweet ? { obon_sweet: sweet } : {})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-komu')
      expect(r.state.taughtToday).toContain('grammar:g-darake')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const on: [string, string, string][] = [
      ['n_fridge', 'g-komu', '押し込んだまま'],
      ['n_jam', 'g-komu', '思い込んでいた'],
      ['n_suck', 'g-komu', '吸い込まれていく'],
      ['n_dust', 'g-darake', 'ほこりだらけ'],
      ['n_hands', 'g-darake', 'ほこりだらけ'],
    ]
    for (const [id, g, words] of on) {
      expect(textOf(fm, id)).toContain(words)
      for (const q of all) {
        expect(teachIds(q, id)).toContain(`grammar:${g}`)
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
  })

  it('the sweet for おばあちゃん stays in the fridge on every flag path', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'sweet_mizu')).toContain('水ようかん')
    expect(textOf(fm, 'sweet_kuri')).toContain('栗羊羹')
    expect(textOf(fm, 'sweet_plain')).toContain('羊羹')
  })

  it('slip: opening a box gets a note, then only the two keep-it-closed options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_box').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('味見')
    expect(choiceOf(fm, 'taste_slip').options.map((o) => o.next)).toEqual(['box_ok', 'box_ok'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day251.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day251.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day251-clean', location: 'home', time: '昼' })
  })
})
