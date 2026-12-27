// Scripted playthrough of the real day202-gift-shopping quest (content/quests/day202/gift-shopping.yaml) with QuestRunner.
// Day 202, 昼 (Sat 19 June; all profiles): 父の日 shopping at the 商店街's 雑貨屋. 藤井さん (base) or ハルト (f-m) chooses
// a present for their father: the 店の人 recommends the folding umbrella; the name would take a week; opening a packed one
// is the slip; navy is the last one; the typed price; base: sent to 仙台 by 宅配便, f-m: taken home. Targets g-teki,
// g-mo-ba-mo and g-kiri on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day202/gift-shopping.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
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
  ff = await compileFixture(SRC, 'f-f')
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
const speakerOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const play = (q: CompiledQuest, idea: number, name: number, open: number, price: string, close: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'comp_hello', 'shop_shelf', 'comp_dad'])
  r.choose(idea)
  walk(r, ['shop_teki', 'tag', 'think_price', 'shop_name', 'comp_name'])
  r.choose(name)
  expect(nodeOf(r)).toBe('open_ask')
  r.choose(open)
  if (open === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['open_slip'])
    expect(nodeOf(r)).toBe('open_again')
    r.choose(1)
  }
  walk(r, ['shop_sample', 'comp_color', 'shop_kiri', 'comp_decide'])
  expect(nodeOf(r)).toBe('price_ask')
  expect(r.submit('三千円です')).toEqual({ correct: false })
  expect(r.submit(price)).toEqual({ correct: true })
  walk(r, ['price_ok', 'shop_send', 'comp_thanks'])
  r.choose(close)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day202-gift-shopping playthrough', () => {
  it.each([
    [0, 0, 0, '三千三百円です', 0],
    [1, 1, 2, '税込みで三千三百円でした', 1],
    [0, 1, 1, '3300円', 1],
  ])('idea %i, name %i, open %i, price %s, close %i: targets taught; no flags', (idea, name, open, price, close) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, idea, name, open, price, close)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-teki', 'g-mo-ba-mo', 'g-kiri']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('f-m: the 梅酒 option adds partner +1; other profiles get none', () => {
    expect(play(fm, 0, 0, 0, '三千三百円', 0).state.relationships).toEqual({ partner: 1 })
    expect(play(fm, 0, 0, 0, '三千三百円', 1).state.relationships).toEqual({})
    for (const q of [ff, mm]) expect(play(q, 0, 0, 0, '三千三百円', 0).state.relationships).toEqual({})
  })

  it('the slip: opening a packed umbrella; open_again offers only the two good options', () => {
    for (const q of [fm, mm]) {
      const opts = choiceOf(q, 'open_ask').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('袋から出して')
      expect(choiceOf(q, 'open_again').options).toHaveLength(2)
    }
  })

  it('typed: the price on the tag; wrong amounts are rejected', () => {
    expect(textOf(mm, 'tag')).toContain('三千三百円（税込）')
    for (const q of [fm, mm]) {
      const at = () => new QuestRunner({ ...q, start: 'price_ask' }, fresh())
      for (const ok of ['三千三百円', '三千三百円です', '3300円', '税込みで三千三百円', '三千三百円って書いてあります', '三千三百円だった']) expect(at().submit(ok), ok).toEqual({ correct: true })
      for (const bad of ['三千円', '三千八百円', '百八十グラム', 'はい', '紺です']) expect(at().submit(bad), bad).toEqual({ correct: false })
    }
  })

  it('companion: 藤井さん in the base nodes, ハルト in f-m on every companion node; delivery differs', () => {
    for (const id of ['comp_hello', 'comp_dad', 'comp_name', 'comp_color', 'comp_decide', 'price_ask', 'comp_thanks']) {
      expect(speakerOf(ff, id), id).toBe('fujii')
      expect(speakerOf(mm, id), id).toBe('fujii')
      expect(speakerOf(fm, id), id).toBe('partner')
    }
    for (const id of ['open', 'open_ask', 'c_close']) {
      expect(textOf(fm, id), id).toContain('ハルト')
      expect(textOf(mm, id), id).not.toContain('ハルト')
    }
    expect(textOf(mm, 'shop_send')).toContain('仙台')
    expect(textOf(fm, 'shop_send')).toContain('お持ち帰り')
    for (const q of [ff, mm]) for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      expect(n.text?.raw ?? '').not.toContain('梅酒')
      if (n.type === 'choice') for (const o of n.options) {
        expect(o.text.raw).not.toContain('梅酒')
        expect(o.effects?.relationships).toBeUndefined()
      }
    }
  })

  it('targets sit on nodes with no variant (every profile sees the same sentence)', () => {
    const raw = parseQuestYaml(SRC).nodes
    const targets: Record<string, string[]> = {
      'g-teki': ['shop_teki'],
      'g-mo-ba-mo': ['think_price', 'shop_name'],
      'g-kiri': ['shop_kiri'],
    }
    for (const [g, ids] of Object.entries(targets)) for (const id of ids) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.speaker === undefined || n.speaker === '店の人', id).toBe(true)
      expect(n.teach?.grammar, id).toContain(g)
      for (const q of [fm, ff, mm]) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], `${id} ${g}`).toContain(`grammar:${g}`)
      }
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day202.yaml: the gift shopping is the first slot, away at the 商店街 at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day202.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day202-gift-shopping', location: 'station', away: 'station-shops', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
