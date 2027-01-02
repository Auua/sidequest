// Scripted playthrough of the real day244-bon-odori quest (content/quests/day244/bon-odori.yaml) with QuestRunner. Day
// 244, 夜 at the 盆踊り in the 駅前 square (Sat 31 July; all profiles): with 佐藤さん, 中島さん and 蓮くん; the 会長さん
// teaches the steps (typed: 手を二回); crossing the ring is the slip; 輪を大きくしよう; 中島さん: 手をつなぎなさい.
// Targets g-kai-dai, g-nasai, g-ku-suru on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day244/bon-odori.yaml', 'utf8')
const TARGETS = ['g-kai-dai', 'g-nasai', 'g-ku-suru']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 244,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_obi'])
  expect(nodeOf(r)).toBe('c_obi')
  r.choose(a)
  walk(r, ['sato_ok', 'ren_hi', 'naka_nasai', 'kaicho_hi', 'kaicho_ren', 'ren_where', 'kaicho_ask'])
  expect(nodeOf(r)).toBe('c_danced')
  r.choose(a)
  walk(r, ['kaicho_soka', 'steps'])
  expect(nodeOf(r)).toBe('q_clap')
  expect(r.submit('三回')).toEqual({ correct: false })
  expect(r.submit('三歩')).toEqual({ correct: false })
  expect(r.submit('二回たたきます')).toEqual({ correct: true })
  walk(r, ['kaicho_ok'])
  expect(nodeOf(r)).toBe('c_join')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('join_slip')
  }
  r.choose(a)
  walk(r, ['dance', 'kaicho_big', 'ren_dance', 'naka_photo', 'sato_kashira', 'nine', 'kaicho_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day244-bon-odori playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: all targets taught, no flags', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees', () => {
    const where: Record<string, string[]> = {
      'g-kai-dai': ['kaicho_hi', 'kaicho_ren', 'kaicho_ask', 'kaicho_bye'],
      'g-nasai': ['naka_nasai'],
      'g-ku-suru': ['kaicho_big'],
    }
    const [fm, , mf] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          if (id !== 'kaicho_hi') expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'kaicho_hi')).toContain('来てくれたのかい')
    expect(textOf(mf, 'kaicho_hi')).toContain('来てくれたのかい')
    expect(textOf(mf, 'kaicho_hi')).not.toContain('お嬢さん')
    expect(textOf(fm, 'kaicho_ren')).toContain('どこから来たんだい')
    expect(textOf(fm, 'kaicho_ask')).toContain('踊ったことはあるかい')
    expect(textOf(fm, 'q_clap')).toContain('何回たたくんだい')
    expect(textOf(fm, 'naka_nasai')).toContain('手をつなぎなさい')
    expect(textOf(fm, 'kaicho_big')).toContain('輪を大きくしよう')
    expect(textOf(fm, 'ren_hi')).toContain('お姉ちゃん')
    expect(textOf(mf, 'ren_hi')).toContain('お兄ちゃん')
  })

  it('かい／だい only from the 会長さん, never in the player options', () => {
    const fm = all[0] as CompiledQuest
    for (const [id, n] of Object.entries(fm.nodes)) {
      if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, id).not.toMatch(/(かい|だい)[？?]/)
      const t = textOf(fm, id)
      if (/[^ら](かい|んだい)？/.test(t)) expect(n && 'speaker' in n ? n.speaker : '', id).toBe('会長さん')
    }
  })

  it('slip: crossing the ring gets a note, then only the two ways round', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_join').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('輪の中を通って')
    expect(choiceOf(fm, 'join_slip').options.map((o) => o.next)).toEqual(['dance', 'dance'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day244.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day244.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day244-bon-odori', location: 'station', away: 'station-shops', time: '夜' })
  })
})
