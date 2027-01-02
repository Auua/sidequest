// Scripted playthrough of the real day202-sato quest (content/quests/day202/sato.yaml) with QuestRunner.
// Day 202, 夜 (Sat 19 June; all profiles): the 梅シロップ is finished. 佐藤さん brings a boiled bottle (offering to pay is
// the slip); they bottle the player's syrup (dry ladle, ume out first); the left-over ume (jam | as they are); 美和's
// bottle; the first glass at 1 : 4. Repeats g-mo-ba-mo and g-teki on nodes with no variant; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day202/sato.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 202,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, pay: number, ume: number, thanks: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'knock', 'sato_ready', 'sato_bottle'])
  r.choose(pay)
  if (pay === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['pay_slip'])
    expect(nodeOf(r)).toBe('pay_again')
    r.choose(0)
  }
  walk(r, ['kitchen', 'sato_ladle', 'pour', 'sato_color', 'sato_ume'])
  r.choose(ume)
  walk(r, ['sato_ume_ok', 'label', 'sato_teki', 'sato_miwa'])
  r.choose(thanks)
  walk(r, ['sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day202-sato playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [2, 0, 1],
  ])('pay %i, ume %i, thanks %i: g-mo-ba-mo and g-teki taught; sato +1; no flags', (pay, ume, thanks) => {
    for (const q of [fm, mm]) {
      const r = play(q, pay, ume, thanks)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-mo-ba-mo', 'g-teki']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the slip: offering money for the bottle; pay_again offers only thanks', () => {
    const opts = choiceOf(mm, 'c_pay').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お払いします')
    const again = choiceOf(mm, 'pay_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('お金')
  })

  it('canon: dry ladle, ratio 1 : 4, the label date; no ハルト or 藤井さん', () => {
    const all = Object.values(mm.nodes).map((n) => ('text' in n ? (n.text?.raw ?? '') : '')).join('')
    expect(all).toContain('乾いている')
    expect(all).toContain('一対四')
    expect(all).toContain('六月十九日')
    for (const q of [fm, mm]) for (const n of Object.values(q.nodes)) if ('text' in n) {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      expect(n.text?.raw ?? '').not.toContain('藤井')
    }
  })

  it('target repeats sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    for (const [g, id] of [['g-mo-ba-mo', 'sato_color'], ['g-mo-ba-mo', 'sato_miwa'], ['g-teki', 'sato_teki']] as const) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain(g)
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day202.yaml: 佐藤さん is the third slot, at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day202.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day202-sato', location: 'home', time: '夜' })
    expect(day.slots[3]).toMatchObject({ review: true })
  })
})
