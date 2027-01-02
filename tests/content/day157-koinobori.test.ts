// Scripted playthrough of the real day157-koinobori quest (content/quests/day157/koinobori.yaml) with QuestRunner.
// Day 157, 夕方 on the 川沿いの土手 (Wed 5 May, こどもの日, all profiles): the about 二百 鯉のぼり with 中島さん and 蓮くん on
// their last day; 蓮くん's questions (why a carp; the waterfall and the dragon, 登竜門); photos from the middle of the path
// are the slip. The day's targets are repeated on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day157/koinobori.yaml', 'utf8')
let fm: CompiledQuest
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

const play = (q: CompiledQuest, photo: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'ren_wow', 'naka_explain', 'sight', 'ren_mouth'])
  if (photo === 'slip') {
    choose(r, 'c_photo', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip'])
    choose(r, 'c_photo_again', pick)
  } else choose(r, 'c_photo', photo)
  walk(r, ['ren_why'])
  choose(r, 'c_why', pick)
  walk(r, ['dragon', 'dragon_note', 'ren_dragon'])
  choose(r, 'c_dragon', pick)
  walk(r, ['naka_zutsu', 'ren_find', 'naka_thanks'])
  choose(r, 'c_thanks', pick)
  walk(r, ['last', 'ren_bye'])
  choose(r, 'c_promise', pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS: Record<string, string> = { 'g-ga-suru': 'sight', 'g-ppanashi': 'ren_mouth', 'g-zutsu': 'naka_zutsu' }

describe('day157-koinobori playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('photo %s, picks %s: ends, no flags, the day targets repeated', (photo, pick) => {
    for (const q of [fm, mm]) {
      const r = play(q, photo, pick)
      expect(r.state.flags).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the repeated targets sit on lines with no variants; the facts of news 149 and 157', () => {
    const src = SRC.split('\n')
    for (const [g, id] of Object.entries(TARGETS)) {
      for (const q of [fm, mm]) {
        const n = q.nodes[id]
        expect(n && 'teachIds' in n ? n.teachIds : [], id).toContain(`grammar:${g}`)
      }
      const start = src.findIndex((l) => l === `  ${id}:`)
      const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
      expect(block.some((l) => l.includes('variants:')), id).toBe(false)
    }
    expect(lineOf(fm, 'naka_explain').text.raw).toContain('二百')
    expect(lineOf(fm, 'last').text.raw).toContain('今日まで')
    expect(lineOf(fm, 'last').text.raw).toContain('明日の朝')
    expect(lineOf(fm, 'open').text.raw).toContain('紙の鯉のぼり')
    expect(lineOf(fm, 'dragon').text.raw).toContain('竜')
    expect(lineOf(fm, 'close').text.raw).toContain('菖蒲湯')
  })

  it('蓮くん says お姉ちゃん to female players and お兄ちゃん to male players', () => {
    for (const id of ['ren_why', 'ren_bye']) {
      expect(lineOf(fm, id).text.raw).toContain('お姉ちゃん')
      expect(lineOf(mm, id).text.raw).toContain('お兄ちゃん')
    }
  })

  it('slip: photos from the middle of the path get a note, then only the two careful options', () => {
    const opts = choiceOf(fm, 'c_photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('真ん中')
    const again = choiceOf(fm, 'c_photo_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('真ん中')
  })

  it('meets the authoring minimums; the slot is the station 夕方, away riverside', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day157.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day157-koinobori', location: 'station', away: 'riverside', time: '夕方' })
  })
})
