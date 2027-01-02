// Scripted playthrough of the real day89-konbini quest (content/quests/day89/konbini.yaml) with QuestRunner.
// Day 89, 夕方 at the town konbini (Fri 26 Feb; all profiles): the 納品 went fine; the electricity 払込票 (今月中に) and a
// 米寿 card for おじいちゃん (typed: お祝いのカードはありますか; これと、この支払いもお願いします); opening the wrapping is the
// slip; flag `beiju_card` = tsuru | flowers; N中 (一日中, 今月中, 休止中).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day89/konbini.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 89,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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

function allAccepted(q: CompiledQuest, id: string, next: string, branch: number | null = null) {
  const n = node(q, id)
  if (n.type !== 'input') throw new Error(id)
  const list = branch === null ? n.accept : (n.branches?.[branch]?.accept ?? [])
  expect(list.length).toBeGreaterThan(0)
  for (const a of list) {
    const r = start(q, id)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(next)
  }
}

function slip(q: CompiledQuest, id: string, again: string, then: string, banned: string) {
  const c = node(q, id)
  if (c.type !== 'choice') throw new Error(id)
  expect(c.options.filter((o) => o.etiquette).length).toBe(1)
  const r = start(q, id)
  r.choose(2)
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

function minimums() {
  expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
  const nodes = Object.values(fm.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}

function play(q: CompiledQuest, card: number, slipFirst: boolean, pick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'tired', 'bill', 'think', 'card_think'])
  expect(r.submit('カード')).toEqual({ correct: false })
  expect(r.submit('お祝いのカードはありますか')).toEqual({ correct: true })
  walk(r, ['clerk_card', 'cards'])
  if (slipFirst) {
    r.choose(2)
    r.advance()
    expect(nodeOf(r)).toBe('pick_again')
  }
  r.choose(card)
  walk(r, ['till'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('これと、この支払いもお願いします')).toEqual({ correct: true })
  walk(r, ['clerk_pay'])
  r.choose(pick)
  walk(r, ['clerk_receipt', 'clerk_ask'])
  r.choose(pick)
  walk(r, ['clerk_beiju', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day89-konbini playthrough', () => {
  it('both cards (with and without the slip) reach the end, set beiju_card and teach N中', () => {
    for (const q of [fm, mf]) {
      const cases: [number, boolean, string][] = [
        [0, false, 'tsuru'],
        [1, false, 'flowers'],
        [0, true, 'tsuru'],
        [1, true, 'flowers'],
      ]
      for (const [card, slipFirst, flag] of cases) {
        const r = play(q, card, slipFirst, card)
        expect(r.state.flags).toEqual({ beiju_card: flag })
        expect(r.state.taughtToday).toContain('grammar:g-chuu-juu')
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
      }
    }
  })

  it('slip: opening the wrapping gets a note, then only the two cards', () => {
    slip(fm, 'pick', 'pick_again', 'till', '開け')
  })

  it('N中 and the 納品 are in the text', () => {
    expect(text(fm, 'open')).toContain('納品は、無事に終わった')
    expect(text(fm, 'tired')).toContain('一日中')
    expect(text(fm, 'think')).toContain('今月中に')
    expect(text(fm, 'till')).toContain('休止中')
  })

  it('the clerk says madam or sir by player gender', () => {
    const en = (q: CompiledQuest) => {
      const n = node(q, 'pick_again')
      return 'hints' in n ? n.hints.en : ''
    }
    expect(en(fm)).toContain('madam')
    expect(en(mf)).toContain('sir')
  })

  it('every accepted answer goes on', () => {
    allAccepted(fm, 'ask_q', 'clerk_card')
    allAccepted(fm, 'pay_q', 'clerk_pay')
  })

  it.each([
    ['ask_q', 'カード'],
    ['ask_q', 'カードをください'],
    ['pay_q', 'はい'],
    ['pay_q', 'こんにちは'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', minimums)

  it('day89.yaml: the konbini 夕方, then the family LINE 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day89.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day89-konbini', location: 'konbini', time: '夕方' })
    expect(day.slots[1]).toEqual({ quest: 'day89-beiju-invite', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
