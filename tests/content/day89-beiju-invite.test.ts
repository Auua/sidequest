// Scripted playthrough of the real day89-beiju-invite quest (content/quests/day89/beiju-invite.yaml) with QuestRunner.
// Day 89, 夜, the family group LINE (Fri 26 Feb; all profiles): おじいちゃん's 米寿 party Sat 6 Mar 十二時 near the 実家;
// "he's getting old" is the slip; typed: 土曜の朝に行くね, 楽しみにしてるね; ぶりに; なら review; the card per `beiju_card`.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day89/beiju-invite.yaml', 'utf8')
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

function play(q: CompiledQuest, flags: Record<string, string>, card: boolean, pick: number) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['home', 'mama_date', 'obaachan'])
  r.choose(pick)
  walk(r, ['mama_ojii', 'buri', 'think'])
  expect(r.submit('金曜の夜に行く')).toEqual({ correct: false })
  expect(r.submit('土曜の朝に行くね')).toEqual({ correct: true })
  walk(r, ['mama_nara', 'papa', 'mama_gift'])
  if (card) {
    expect(nodeOf(r)).toBe('gift_card')
    r.choose(pick)
    walk(r, ['mama_good'])
  }
  walk(r, ['ojii_intro', 'ojii_voice'])
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit('私も楽しみにしてるね')).toEqual({ correct: true })
  walk(r, ['mama_close', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  return r
}

describe('day89-beiju-invite playthrough', () => {
  it('tsuru, flowers and unset reach the end and teach ぶりに and なら', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, { beiju_card: 'tsuru' }, true, 0),
        play(q, { beiju_card: 'flowers' }, true, 1),
        play(q, {}, false, 0),
      ]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-buri-ni', 'grammar:g-nara']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
      }
    }
  })

  it('slip: "he is getting old" gets a note, then only the two remaining options', () => {
    slip(fm, 'reply1', 'reply1_again', 'mama_ojii', 'もう年')
  })

  it('the target grammar and the party details are in the text', () => {
    expect(text(fm, 'buri')).toContain('一年ちょっとぶりだ')
    expect(text(fm, 'ojii_voice')).toContain('久しぶりに会える')
    expect(text(fm, 'mama_nara')).toContain('新幹線なら')
    expect(text(fm, 'mama_date')).toContain('三月六日の土曜日')
    expect(text(fm, 'mama_date')).toContain('十二時')
    expect(text(fm, 'think')).toContain('送別会')
    expect(fm.presentation).toBe('phone')
  })

  it('every accepted answer goes on', () => {
    allAccepted(fm, 'plan_q', 'mama_nara')
    allAccepted(fm, 'reply_q', 'mama_close')
  })

  it.each([
    ['plan_q', '金曜の夜'],
    ['plan_q', 'うん'],
    ['reply_q', 'うん'],
    ['reply_q', '元気だよ'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', minimums)
})
