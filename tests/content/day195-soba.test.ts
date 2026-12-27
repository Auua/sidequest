// Scripted playthrough of the real day195-soba quest (content/quests/day195/soba.yaml) with QuestRunner.
// Day 195, 昼 (Sat 12 June; all profiles): lunch at the old そば屋 in front of 月見寺's 山門 (canon 189 planned lunch, so
// the slot is 昼). The queue, 何名様, the uncleared table (slip), the 山菜, the typed order (any dish on the お品書き),
// そば湯 and the train home. Target g-nan-nani on nodes with no variant; g-joshi-wa repeated.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day195/soba.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 195,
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

const play = (q: CompiledQuest, queue: number, count: number, seat: number, order: string, eat: number, train: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'comp_queue'])
  r.choose(queue)
  walk(r, ['menu', 'wonder', 'staff_count'])
  r.choose(count)
  walk(r, ['inside'])
  r.choose(seat)
  if (seat === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['seat_slip'])
    expect(nodeOf(r)).toBe('seat_again')
    r.choose(0)
  }
  walk(r, ['seated', 'staff_sansai', 'order_ask', 'comp_order'])
  expect(nodeOf(r)).toBe('order')
  expect(r.submit('ラーメンをください')).toEqual({ correct: false })
  expect(r.submit(order)).toEqual({ correct: true })
  walk(r, ['order_ok', 'soba_come', 'comp_eat'])
  r.choose(eat)
  walk(r, ['sobayu'])
  r.choose(train)
  walk(r, ['staff_train', 'out', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day195-soba playthrough', () => {
  it.each([
    [0, 0, 0, 'ざるそばをください', 0, 0],
    [1, 1, 2, '天ざるでお願いします', 1, 1],
    [0, 1, 1, '同じものをください', 1, 0],
  ])('queue %i, count %i, seat %i, order %s, eat %i, train %i: g-nan-nani taught; no flags', (queue, count, seat, order, eat, train) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, queue, count, seat, order, eat, train)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-nan-nani', 'g-joshi-wa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('f-m: ハルト’s romance option adds partner +1; other profiles get none', () => {
    expect(play(fm, 0, 0, 0, '天ざる', 0, 0).state.relationships).toEqual({ partner: 1 })
    expect(play(fm, 0, 0, 0, '天ざる', 1, 0).state.relationships).toEqual({})
    for (const q of [ff, mm]) expect(play(q, 0, 0, 0, '天ざる', 0, 0).state.relationships).toEqual({})
  })

  it('the slip: sitting at the uncleared table; seat_again offers only the two good options', () => {
    const opts = choiceOf(mm, 'seat').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('どんぶりを端に寄せて')
    expect(choiceOf(mm, 'seat_again').options).toHaveLength(2)
  })

  it('typed: every dish on the お品書き is orderable; "the same" too; a bare そば is not', () => {
    const at = () => new QuestRunner({ ...mm, start: 'order' }, fresh())
    for (const ok of ['ざるそばをください', '天ざるにします', 'かけそばで', '山菜そばをお願いします', '私も山菜そばで', 'ざるで', '同じのをお願いします']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['そばをください', 'うどん', 'はい', 'お茶をください']) expect(at().submit(bad), bad).toEqual({ correct: false })
    const menu = textOf(mm, 'menu')
    for (const item of ['ざるそば　八百円', '天ざる　千四百円', 'かけそば　七百円', '山菜そば　九百円']) expect(menu).toContain(item)
  })

  it('companion: 藤井さん in the base nodes, ハルト in f-m on every companion node', () => {
    for (const id of ['comp_queue', 'comp_order', 'comp_eat', 'close']) {
      expect(speakerOf(ff, id), id).toBe('fujii')
      expect(speakerOf(mm, id), id).toBe('fujii')
      expect(speakerOf(fm, id), id).toBe('partner')
    }
    expect(textOf(fm, 'comp_order')).toContain('天ざる')
    expect(textOf(mm, 'comp_order')).toContain('山菜そば')
    for (const q of [ff, mm]) for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice') {
      expect(n.text?.raw ?? '').not.toContain('ハルト')
      if (n.type === 'choice') for (const o of n.options) expect(o.effects?.relationships).toBeUndefined()
    }
  })

  it('targets sit on nodes with no variant (every profile sees the same sentence)', () => {
    const raw = parseQuestYaml(SRC).nodes
    const targets: Record<string, string[]> = {
      'g-nan-nani': ['wonder', 'staff_count', 'order_ask', 'sobayu'],
      'g-joshi-wa': ['staff_train', 'out'],
    }
    for (const [g, ids] of Object.entries(targets)) for (const id of ids) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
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

  it('day195.yaml: the そば屋 is the third slot, away at 昼 (lunch, as canon 189 planned)', () => {
    const day = parseDayYaml(readFileSync('content/days/day195.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day195-soba', location: 'station', away: 'soba-ya', time: '昼' })
    expect(day.slots[3]).toMatchObject({ review: true })
  })
})
