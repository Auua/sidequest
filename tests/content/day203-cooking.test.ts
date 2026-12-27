// Scripted playthrough of the real day203-cooking quest (content/quests/day203/cooking.yaml) with QuestRunner.
// Day 203, 夕方 (Sun 20 June, 父の日, 三十二度; all profiles): 藤井さん brings cucumbers from 仙台 (turning them down is the
// slip); そうめん (typed: 二分 on the packet), a cucumber salad, 梅シロップ at 1 : 4. Base: her father's umbrella arrived
// (day202-gift-shopping); f-m: she phoned him, and ハルト's photo of his father with the umbrella closes. Target g-ka-nanika
// on nodes with no variant.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day203/cooking.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 203,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const play = (q: CompiledQuest, veg: number, time: string, dress: number, end: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'think', 'knock', 'fujii_veg'])
  r.choose(veg)
  if (veg === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['veg_slip'])
    expect(nodeOf(r)).toBe('veg_again')
    r.choose(1)
  }
  walk(r, ['fujii_dad', 'plan', 'packet'])
  expect(nodeOf(r)).toBe('fujii_ask')
  expect(r.submit('三分です')).toEqual({ correct: false })
  expect(r.submit(time)).toEqual({ correct: true })
  walk(r, ['boil', 'fujii_dress'])
  r.choose(dress)
  walk(r, ['table', 'fujii_eat', 'fujii_next'])
  r.choose(end)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day203-cooking playthrough', () => {
  it.each([
    [0, '二分です', 0, 0],
    [1, '2分', 1, 1],
    [2, 'ゆで時間は二分', 0, 1],
  ])('veg %i, time %s, dress %i, end %i: g-ka-nanika taught; no flags', (veg, time, dress, end) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, veg, time, dress, end)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-ka-nanika')
    }
  })

  it('the slip: turning the cucumbers down; veg_again offers two apologies', () => {
    const opts = choiceOf(mm, 'c_veg').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('いらない')
    expect(choiceOf(mm, 'veg_again').options).toHaveLength(2)
  })

  it('typed: the boiling time on the packet', () => {
    expect(textOf(mm, 'packet')).toContain('ゆで時間　二分')
    const at = () => new QuestRunner({ ...mm, start: 'fujii_ask' }, fresh())
    for (const ok of ['二分', '2分', 'にふん', '二分間', '二分ぐらい', '二分って書いてあります']) expect(at().submit(ok), ok).toEqual({ correct: true })
    for (const bad of ['三分', '二十分', '十二分', '二時間', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('profiles: base hears the umbrella arrived; f-m does not, and ends on ハルト’s photo', () => {
    for (const q of [ff, mm]) {
      expect(textOf(q, 'fujii_dad')).toContain('傘、今朝ちゃんと届いた')
      expect(textOf(q, 'close')).not.toContain('ハルト')
    }
    expect(textOf(fm, 'fujii_dad')).not.toContain('傘')
    expect(textOf(fm, 'close')).toContain('ハルト')
    expect(textOf(fm, 'close')).toContain('紺の傘')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    for (const id of ['think', 'plan', 'fujii_next']) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.variants, id).toBeUndefined()
      expect(n.teach?.grammar, id).toContain('g-ka-nanika')
      for (const q of [fm, ff, mm]) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain('grammar:g-ka-nanika')
      }
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day203.yaml: the cooking slot is at home at 夕方, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day203.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day203-cooking', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
