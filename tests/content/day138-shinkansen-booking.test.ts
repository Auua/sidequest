// Scripted playthrough of the real day138-shinkansen-booking quest (content/quests/day138/shinkansen-booking.yaml).
// Day 138, 夜 at home (Fri 16 Apr, all profiles): booking the Golden Week 新幹線 before the drink at まるや: the 七時
// 指定席 (自由席 gets a reality check; holding two trains is the slip), the seat, the return 三日 十五時, 母 asks the
// arrival time (typed; the departure time branches). The popular trains are full: 七時 there, 十九時 back.. f-m: two seats side by side, ハルト pays his own. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day138/shinkansen-booking.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 138,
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day138-shinkansen-booking playthrough', () => {
  it.each([
    [0, '十時十分に着く'],
    [1, '七時の新幹線'],
    [2, 'うん、取れたよ。10時10分に着くよ'],
  ])('pick %i, arrival %s → the end; no flags, g-baai-wa and g-tame-ni taught', (pick, arrival) => {
    for (const q of [fm, mm]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'site', 'think'])
      r.choose(pick)
      if (pick === 2) {
        expect(r.view().kind).toBe('feedback')
        r.advance()
        expect(nodeOf(r)).toBe('pick_again')
        r.choose(1)
      }
      if (pick !== 0) walk(r, ['jiyu_no'])
      walk(r, ['seatmap'])
      r.choose(pick % 2)
      walk(r, ['ret', 'summary'])
      expect(nodeOf(r)).toBe('mama_q')
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('十二時')).toEqual({ correct: false })
      expect(r.submit(arrival)).toEqual({ correct: true })
      if (arrival.startsWith('七時')) walk(r, ['mama_dep'])
      walk(r, ['mama_ok', 'after', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-baai-wa', 'g-tame-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: holding seats on two trains gets a note, then only the two other options', () => {
    const opts = choiceOf(mm, 'pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('両方')
    expect(choiceOf(mm, 'pick_again').options.map((o) => o.text.raw)).toEqual(opts.slice(0, 2).map((o) => o.text.raw))
  })

  it('canon: 七時発 → 十時十分着, back 三日 十九時発 → 二十二時十分着; the notice says 満席の場合は', () => {
    expect(lineOf(mm, 'site').text.raw).toContain('満席の場合は')
    expect(lineOf(mm, 'think').text.raw).toContain('食べるために')
    for (const q of [fm, mm]) {
      expect(lineOf(q, 'summary').text.raw).toContain('七時発　十時十分着')
      expect(lineOf(q, 'summary').text.raw).toContain('五月三日（月）十九時発　二十二時十分着')
    }
    expect(lineOf(mm, 'summary').text.raw).toContain('お一人様')
    expect(lineOf(fm, 'summary').text.raw).toContain('二名様')
  })

  it('f-m: two seats side by side and ハルト pays his own; other profiles: no partner', () => {
    expect(lineOf(fm, 'seatmap').text.raw).toContain('二人で並んで')
    expect(lineOf(fm, 'after').speaker).toBe('partner')
    expect(lineOf(fm, 'after').text.raw).toContain('自分で払う')
    expect(lineOf(fm, 'after').text.raw).toContain('いつもの改札')
    expect(lineOf(fm, 'close').text.raw).toContain('二万九千八百円')
    for (const id of ['open', 'seatmap', 'mama_ok', 'after', 'close']) expect(lineOf(mm, id).text.raw).not.toContain('ハルト')
    expect(lineOf(mm, 'after').speaker).toBeUndefined()
    for (const o of choiceOf(mm, 'seat').options) expect(o.text.raw).not.toContain('ハルト')
  })

  it('all profiles, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles ?? ALL_PROFILES).toEqual(ALL_PROFILES)
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day138.yaml: the booking at home in the evening, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day138.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day138-shinkansen-booking', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
