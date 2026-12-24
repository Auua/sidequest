// Scripted playthrough of the real day88-yamaguchi-return quest (content/quests/day88/yamaguchi-return.yaml) with QuestRunner.
// Day 88, 夕方 at home (Thu 25 Feb; all profiles): 山口さん brings strawberries as thanks (つい三パックも買ってしまって);
// asking the price is the slip; tea at her flat (typed お邪魔します); つい〜てしまう; the marathon per
// `marathon_next_year` (run | volunteer | unset); yamaguchi +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day88/yamaguchi-return.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 88,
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

function play(q: CompiledQuest, flags: Record<string, string>, marathon: string[], pick: number) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'yama_hi', 'bag', 'yama_tsui'])
  r.choose(pick)
  walk(r, ['yama_tea'])
  r.choose(pick)
  expect(r.submit('こんばんは')).toEqual({ correct: false })
  expect(r.submit('お邪魔します')).toEqual({ correct: true })
  walk(r, ['room', 'yama_plants', 'yama_ask'])
  r.choose(pick)
  walk(r, ['yama_laugh'])
  for (const id of marathon) {
    expect(nodeOf(r)).toBe(id)
    const v = r.view()
    if (v.kind === 'choice') r.choose(pick)
    else r.advance()
  }
  walk(r, ['yama_work'])
  r.choose(pick)
  walk(r, ['yama_kanji', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  expect(r.state.relationships).toEqual({ yamaguchi: 1 })
  return r
}

describe('day88-yamaguchi-return playthrough', () => {
  it('run, volunteer and unset reach the end, teach つい〜てしまう, yamaguchi +1', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, { marathon_next_year: 'run' }, ['yama_run', 'run_reply', 'yama_run2'], 0),
        play(q, { marathon_next_year: 'volunteer' }, ['yama_vol'], 1),
        play(q, {}, [], 0),
      ]) {
        expect(r.state.taughtToday).toContain('grammar:g-tsui-te-shimau')
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
      }
    }
  })

  it('slip: asking what the strawberries cost gets a note, then only the two remaining options', () => {
    slip(fm, 'receive', 'receive_again', 'yama_tea', 'おいくら')
  })

  it('つい〜てしまう is in the text', () => {
    expect(text(fm, 'yama_tsui')).toContain('つい三パックも買ってしまって')
    expect(text(fm, 'yama_plants')).toContain('つい買ってしまう')
    expect(text(fm, 'yama_ask')).toContain('ついやってしまう')
    expect(text(fm, 'close')).toContain('つい三つも食べてしまった')
  })

  it('every accepted answer goes on', () => {
    allAccepted(fm, 'enter_q', 'room')
  })

  it.each(['はい', 'こんばんは', 'お邪魔しました'])('enter_q rejects %s', (a) => {
    expect(start(fm, 'enter_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', minimums)

  it('day88.yaml: the handover 昼, then 山口さん at home 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day88.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day88-handover', location: 'office', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day88-yamaguchi-return', location: 'home', time: '夕方' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
