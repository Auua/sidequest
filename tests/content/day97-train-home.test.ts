// Scripted playthrough of the real day97-train-home quest (content/quests/day97/train-home.yaml) with QuestRunner.
// Day 97, 朝 (Sat 6 Mar; all profiles): the 七時 新幹線 home for the 米寿; someone in her seat (typed); 父 phones
// (talking in the seat is the slip); typed arrival time 十一時半; the card per `beiju_card`; 父 at the 改札.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 97,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string, flags: Record<string, string> = {}) =>
  new QuestRunner({ ...q, start: id }, fresh(flags))

function allAccepted(q: CompiledQuest, id: string, next: string) {
  const n = node(q, id)
  if (n.type !== 'input') throw new Error(id)
  expect(n.accept.length).toBeGreaterThan(0)
  for (const a of n.accept) {
    const r = start(q, id)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(next)
  }
}

/** The slip option `pick` gets a note, then the `_again` choice offers only the two others. */
function slip(q: CompiledQuest, id: string, pick: number, again: string, then: string, banned: string) {
  const c = node(q, id)
  if (c.type !== 'choice') throw new Error(id)
  expect(c.options.filter((o) => o.etiquette).length).toBe(1)
  const r = start(q, id)
  r.choose(pick)
  expect(r.view().kind).toBe('feedback')
  r.advance()
  expect(nodeOf(r)).toBe(again)
  const a = node(q, again)
  if (a.type !== 'choice') throw new Error(again)
  expect(a.options).toHaveLength(2)
  expect(a.options.some((o) => o.text.raw.includes(banned))).toBe(false)
  r.choose(1)
  expect(nodeOf(r)).toBe(then)
}

function minimums(src: string, q: CompiledQuest) {
  expect(parseQuestYaml(src).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}

const SRC = readFileSync('content/quests/day97/train-home.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

function play(q: CompiledQuest, flags: Record<string, string>, phone: 0 | 2, card: string | null, gate: number) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['wake', 'station', 'ticket', 'ticket_note', 'board'])
  expect(nodeOf(r)).toBe('seat_q')
  expect(r.submit('どいてください')).toEqual({ correct: false })
  expect(r.submit('すみません、そこは私の席だと思うんですが')).toEqual({ correct: true })
  walk(r, ['seat_man', 'sit'])
  r.choose(phone)
  walk(r, [phone === 0 ? 'deck' : 'line_back'])
  expect(nodeOf(r)).toBe('arrive_q')
  expect(r.submit('十二時に着く')).toEqual({ correct: false })
  expect(r.submit('乗れたよ。11時半に着く')).toEqual({ correct: true })
  walk(r, ['papa_ok'])
  if (card) walk(r, [card])
  walk(r, ['window', 'announce', 'off'])
  r.choose(gate)
  walk(r, ['papa_car', 'drive'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  return r
}

describe('day97-train-home playthrough', () => {
  it('every phone choice and card flag reaches the end', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, { beiju_card: 'tsuru' }, 0, 'card_tsuru', 0),
        play(q, { beiju_card: 'flowers' }, 2, 'card_flowers', 1),
        play(q, {}, 0, null, 1),
      ]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-te-oku', 'grammar:g-ni-noru-wo-oriru', 'grammar:g-tokoro-desu']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(17)
      }
    }
  })

  it('slip: talking on the phone in the seat gets a note, then only the two remaining options', () => {
    slip(fm, 'phone', 1, 'phone_again', 'line_back', '座ったまま')
    const r = start(fm, 'phone_again')
    r.choose(0)
    expect(nodeOf(r)).toBe('deck')
  })

  it('the ruling-6 facts are in the text', () => {
    expect(text(fm, 'ticket')).toContain('七時発')
    expect(text(fm, 'ticket')).toContain('十一時半着')
    expect(text(fm, 'ticket_note')).toContain('ネットで予約しておいた')
    expect(text(fm, 'wake')).toContain('送別会')
    expect(text(fm, 'off')).toContain('十一時半')
    expect(text(fm, 'drive')).toContain('はなみずき')
  })

  it('every accepted answer goes on', () => {
    allAccepted(fm, 'seat_q', 'seat_man')
    allAccepted(fm, 'arrive_q', 'papa_ok')
  })

  it.each([
    ['seat_q', 'どいてください'],
    ['seat_q', '起きてください'],
    ['seat_q', 'はい'],
    ['arrive_q', '十二時に着く'],
    ['arrive_q', 'お昼前に着く'],
    ['arrive_q', 'うん'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => minimums(SRC, fm))
})
