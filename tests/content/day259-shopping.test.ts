// Scripted playthrough of the real day259-shopping quest (content/quests/day259/shopping.yaml) with QuestRunner. Day 259,
// 昼 at 実家の近くのスーパー (Sun 15 August, 終戦の日; all profiles): shopping with 母 after the noon 黙とう; とれたて corn
// (peeling the husk is the slip), typed: the price on the card for 母 without her glasses (三本で三百円 | 一本百円; a bare
// 百円 → mama_check), 父's rice, 揚げたて croquettes. Targets g-tate, g-hodo-wa-nai on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day259/shopping.yaml', 'utf8')
const TARGETS = ['g-tate', 'g-hodo-wa-nai']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 259,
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

type Price = 'three' | 'each' | 'bare'
const play = (q: CompiledQuest, a: 0 | 1, slip: boolean, price: Price) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_plan', 'n_corner', 'mama_corn'])
  expect(nodeOf(r)).toBe('c_corn')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('corn_slip')
  }
  r.choose(a)
  walk(r, ['mama_hige', 'n_tag'])
  expect(nodeOf(r)).toBe('q_price')
  expect(r.submit('二百円')).toEqual({ correct: false })
  const answer = price === 'three' ? '三本で三百円です' : price === 'each' ? '一本百円です' : '百円です'
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [price === 'bare' ? 'mama_check' : 'mama_three', 'n_rice', 'mama_rice', 'staff_korokke', 'mama_korokke'])
  expect(nodeOf(r)).toBe('c_four')
  r.choose(a)
  walk(r, ['staff_pack'])
  expect(nodeOf(r)).toBe('c_pay')
  r.choose(a)
  walk(r, ['mama_pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day259-shopping playthrough', () => {
  it.each([
    [0, false, 'three'],
    [1, true, 'each'],
    [0, true, 'bare'],
    [1, false, 'three'],
  ] as const)('choice %s, slip %s, price %s: both targets taught, no flags', (a, slip, price) => {
    for (const q of all) {
      const r = play(q, a, slip, price)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const where: Record<string, string[]> = {
      'g-tate': ['n_corner', 'mama_corn', 'staff_korokke'],
      'g-hodo-wa-nai': ['mama_corn', 'mama_rice'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'n_corner')).toContain('今朝とれたて')
    expect(textOf(fm, 'mama_corn')).toContain('とれたてのとうもろこしほど、甘いものはない')
    expect(textOf(fm, 'mama_rice')).toContain('お父さんのお米ほどおいしいお米はない')
    expect(textOf(fm, 'staff_korokke')).toContain('揚げたて')
  })

  it('facts: the noon 黙とう, the tag, tomorrow\'s 送り火 and 十五時二十分', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('黙とう')
    expect(textOf(fm, 'n_tag')).toContain('三本　三百円')
    expect(textOf(fm, 'mama_plan')).toContain('送り火')
    expect(textOf(fm, 'close')).toContain('十五時二十分')
  })

  it('typed: the price on the card', () => {
    for (const q of all) {
      for (const [ans, next] of [['三百円', 'mama_three'], ['一本で百円', 'mama_three'], ['百円', 'mama_check']] as const) {
        const r = new QuestRunner(q, fresh())
        walk(r, ['open', 'mama_plan', 'n_corner', 'mama_corn'])
        r.choose(0)
        walk(r, ['mama_hige', 'n_tag'])
        expect(r.submit('一本三百円')).toEqual({ correct: false })
        expect(r.submit(ans)).toEqual({ correct: true })
        expect(nodeOf(r)).toBe(next)
      }
    }
  })

  it('slip: peeling the husk gets a note, then only the two fine options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_corn').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('皮をむいて')
    expect(choiceOf(fm, 'corn_slip').options.map((o) => o.next)).toEqual(['mama_hige', 'mama_hige'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day259.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day259.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day259-shopping', location: 'away', away: 'jikka-shop', time: '昼' })
  })
})
