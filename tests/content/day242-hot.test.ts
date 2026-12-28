// Scripted playthrough of the real day242-hot quest (content/quests/day242/hot.yaml) with QuestRunner.
// Day 242, 夜 (Thu 29 July; all profiles; home): the 熱帯夜; 佐藤さん over the balcony 仕切り (her filter, 二十八度 and
// the fan's two-hour timer); agreeing she should sleep with the window open and the エアコン off is the slip; 部長's
// 無理するな. Targets g-nakutemo-kamawanai, g-sore-bunmyaku (and g-you-ni-kuyou) on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day242/hot.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 242,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-nakutemo-kamawanai', 'grammar:g-sore-bunmyaku', 'grammar:g-you-ni-kuyou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, greet: 0 | 1, win: 0 | 1 | 'slip0' | 'slip1', lin: 0 | 1, cool: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_sleepless', 'n_towel', 'sato_hi'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(greet)
  walk(r, ['sato_filter', 'sato_window'])
  expect(nodeOf(r)).toBe('c_window')
  if (win === 'slip0' || win === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sato_slip'])
    expect(nodeOf(r)).toBe('c_window_again')
    r.choose(win === 'slip0' ? 0 : 1)
  } else r.choose(win)
  walk(r, ['sato_tip', 'sato_timer', 'n_lin', 'sato_sore'])
  expect(nodeOf(r)).toBe('c_lin')
  r.choose(lin)
  walk(r, ['sato_night', 'n_laptop'])
  expect(nodeOf(r)).toBe('c_cool')
  r.choose(cool)
  walk(r, ['n_fan', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day242-hot playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 'slip0', 1, 0],
    [1, 'slip1', 0, 1],
  ] as const)('greet %s, window %s, lin %s, cool %s: all targets taught; no flags', (greet, win, lin, cool) => {
    for (const q of quests) {
      const r = play(q, greet, win, lin, cool)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: agreeing to the open window; c_window_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_window').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('窓を開けて寝る')
    const again = choiceOf(q, 'c_window_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_greet', 'c_lin', 'c_cool']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: 熱帯夜, 二十八度 with the fan, a two-hour timer, 無理するな, the answer in August, tatoeba lines verbatim', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('熱帯夜')
    expect(textOf(q, 'sato_tip')).toContain('二十八度')
    expect(textOf(q, 'sato_timer')).toContain('タイマーを二時間')
    expect(textOf(q, 'n_laptop')).toContain('無理するな')
    expect(textOf(q, 'n_laptop')).toContain('八月の終わり')
    const raw = parseQuestYaml(SRC).nodes
    const src = (id: string) => { const n = raw[id]; return n && 'source' in n ? n.source : undefined }
    expect(src('n_sleepless')).toBe('tatoeba:187215')
    expect(textOf(q, 'n_sleepless')).toBe('夏の夜は寝苦しい。')
    expect(src('n_fan')).toBe('tatoeba:147460')
    expect(textOf(q, 'n_fan')).toBe('暑かったので扇風機をつけた。')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-nakutemo-kamawanai': ['sato_tip', 'n_laptop'],
      'g-sore-bunmyaku': ['sato_sore', 'sato_night'],
      'g-you-ni-kuyou': ['sato_filter'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day242.yaml: the hot night is the second slot, at home, 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day242.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day242-hot', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
