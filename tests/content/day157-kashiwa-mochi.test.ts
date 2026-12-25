// Scripted playthrough of the real day157-kashiwa-mochi quest (content/quests/day157/kashiwa-mochi.yaml) with QuestRunner.
// Day 157, 昼 at 佐藤さん's (Wed 5 May, こどもの日, all profiles): 柏餅 with 中島さん, 蓮くん and 美和さん from 十時 (佐藤さん's
// LINE); 美和 forgets the steamer; agreeing that she is clumsy is the slip; typed: four each (二十枚 for five). Targets
// g-ga-suru, g-zutsu, g-ppanashi on all-profile lines with no variants, on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day157/kashiwa-mochi.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 157,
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
const choose = (r: QuestRunner, id: string, i: number) => {
  expect(nodeOf(r)).toBe(id)
  r.choose(i)
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const toTyped = (q: CompiledQuest, miwa: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'door', 'smell', 'sato_hi', 'ren_hi', 'naka_hi', 'knead', 'wash'])
  choose(r, 'c_task', pick)
  walk(r, ['steam1', 'sato_story'])
  choose(r, 'c_tell', pick)
  walk(r, ['fire', 'miwa_sorry'])
  if (miwa === 'slip') {
    choose(r, 'c_miwa', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['miwa_slip'])
    choose(r, 'c_miwa_again', pick)
  } else choose(r, 'c_miwa', miwa)
  walk(r, ['knead2'])
  expect(nodeOf(r)).toBe('count')
  return r
}
const play = (q: CompiledQuest, miwa: 0 | 1 | 'slip', typed: string, pick: 0 | 1) => {
  const r = toTyped(q, miwa, pick)
  expect(r.submit(typed).correct).toBe(true)
  walk(r, ['count_ok', 'wrap', 'ren_leaf'])
  choose(r, 'c_leaf', pick)
  walk(r, ['steam2', 'eat', 'taste', 'invite'])
  choose(r, 'c_invite', pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS: Record<string, string[]> = {
  'g-ga-suru': ['smell', 'steam1', 'steam2', 'taste'],
  'g-zutsu': ['knead', 'knead2', 'count_ok'],
  'g-ppanashi': ['wash', 'fire'],
}

describe('day157-kashiwa-mochi playthrough', () => {
  it.each([
    [0, '四つずつです', 0],
    [1, '一人四つずつ', 1],
    ['slip', '四つずつ', 0],
    ['slip', '四個ずつ', 1],
  ] as const)('miwa %s, typed %s, picks %s: all three targets taught, no flags', (miwa, typed, pick) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, miwa, typed, pick)
      expect(r.state.flags).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the typed count rejects other numbers and a bare reply', () => {
    for (const bad of ['五つずつ', '三つずつ', '二十個', '五人', 'はい']) {
      const r = toTyped(fm, 0, 0)
      expect(r.submit(bad).correct, bad).toBe(false)
      expect(nodeOf(r), bad).toBe('count')
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) {
          const n = q.nodes[id]
          expect(n && 'teachIds' in n ? n.teachIds : [], `${id} ${g}`).toContain(`grammar:${g}`)
        }
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
    expect(lineOf(fm, 'open').text.raw).toContain('みんな十時に来てね')
    expect(lineOf(fm, 'wash').text.raw).toContain('出しっぱなし')
    expect(lineOf(fm, 'fire').text.raw).toContain('つけっぱなし')
    expect(lineOf(fm, 'count_ok').text.raw).toContain('四つずつ')
    expect(lineOf(fm, 'invite').text.raw).toContain('今日まで')
  })

  it('蓮くん says お姉ちゃん to female players and お兄ちゃん to male players', () => {
    for (const id of ['ren_hi', 'ren_leaf']) {
      expect(lineOf(fm, id).text.raw).toContain('お姉ちゃん')
      expect(lineOf(ff, id).text.raw).toContain('お姉ちゃん')
      expect(lineOf(mm, id).text.raw).toContain('お兄ちゃん')
    }
  })

  it('slip: agreeing that 美和 is clumsy gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'c_miwa').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('不器用')
    const again = choiceOf(fm, 'c_miwa_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('不器用')
  })

  it('meets the authoring minimums; the slot is home 昼 before the review', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day157.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day157-kashiwa-mochi', location: 'home', time: '昼' })
    expect(day.slots[day.slots.length - 1]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
