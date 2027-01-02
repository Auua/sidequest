// Scripted playthrough of the real day97-beiju quest (content/quests/day97/beiju.yaml) with QuestRunner.
// Day 97, 昼 (Sat 6 Mar; all profiles): おじいちゃん's 米寿 lunch at 和食屋「はなみずき」; the 床の間 seat is the slip;
// typed: ご無沙汰しております, いつまでも元気でいてね; かい／だい and たがる (new); 謙譲語, どんなに〜ても review; `beiju_card`.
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

const SRC = readFileSync('content/quests/day97/beiju.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

function play(q: CompiledQuest, flags: Record<string, string>, pick: number, card: string | null) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['arrive', 'staff', 'room', 'mama'])
  r.choose(pick)
  walk(r, ['oji_hello'])
  expect(nodeOf(r)).toBe('greet_q')
  expect(r.submit('はじめまして')).toEqual({ correct: false })
  expect(r.submit('ご無沙汰しております')).toEqual({ correct: true })
  walk(r, ['oji_reply', 'shota', 'ojii_in'])
  r.choose(pick)
  expect(nodeOf(r)).toBe('ojii_work')
  r.choose(pick)
  walk(r, ['ojii_donna', 'toast', 'keiko_car', 'shota_car', 'obaa_story', 'present'])
  if (card) walk(r, [card])
  expect(nodeOf(r)).toBe('wish_q')
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit('米寿おめでとう。いつまでも元気でいてね')).toEqual({ correct: true })
  walk(r, ['ojii_thanks', 'staff_photo', 'photo'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  return r
}

describe('day97-beiju playthrough', () => {
  it('tsuru, flowers and unset reach the end and teach かい／だい, たがる and the reviews', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, { beiju_card: 'tsuru' }, 0, 'card_tsuru'), play(q, { beiju_card: 'flowers' }, 1, 'card_flowers'), play(q, {}, 0, null)]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-kai-dai', 'grammar:g-tagaru', 'grammar:g-tokubetsu-kenjougo', 'grammar:g-o-suru', 'grammar:g-donna-ni-temo']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(17)
      }
    }
  })

  it('slip: the seat in front of the 床の間 gets a note, then only the two remaining options', () => {
    slip(fm, 'seat', 2, 'seat_again', 'oji_hello', '床の間')
  })

  it('the targets and the ruling-7 facts are in the text', () => {
    expect(text(fm, 'ojii_kai')).toContain('元気かい？')
    expect(text(fm, 'ojii_work')).toContain('どうだい')
    expect(text(fm, 'keiko_car')).toContain('買いたがってる')
    expect(text(fm, 'obaa_story')).toContain('したがる')
    expect(text(fm, 'ojii_donna')).toContain('どんなに忙しくても')
    expect(text(fm, 'staff_photo')).toContain('お撮りしましょうか')
    expect(text(fm, 'ojii_in')).toContain('黄色いちゃんちゃんこ')
    expect(text(fm, 'present')).toContain('みんなから')
    expect(text(fm, 'shota')).toContain('ちゃん')
    expect(text(mf, 'shota')).toContain('くん')
    expect(text(mf, 'oji_hello')).toContain('くん')
    for (const id of Object.keys(fm.nodes)) expect(text(fm, id)).not.toContain('健太')
  })

  it('every accepted answer goes on', () => {
    allAccepted(fm, 'greet_q', 'oji_reply')
    allAccepted(fm, 'wish_q', 'ojii_thanks')
  })

  it.each([
    ['greet_q', 'はじめまして'],
    ['greet_q', 'こんにちは'],
    ['wish_q', 'うん'],
    ['wish_q', 'ありがとう'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => minimums(SRC, fm))
})
