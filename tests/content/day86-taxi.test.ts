// Scripted playthrough of the real day86-taxi quest (content/quests/day86/taxi.yaml) with QuestRunner.
// Day 86, 夜 (Tue 23 Feb; all profiles): no bus in the rain (そうもない), the taxi rank, the automatic door slip, the typed
// destination (グリーンハイツまでお願いします), the driver (やみそうにない), film talk per day86_film, paying her share;
// f-m with ハルト, other profiles with 中村さん.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day86/taxi.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 86,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const speaker = (q: CompiledQuest, id: string) => {
  const n = node(q, id)
  return 'speaker' in n ? n.speaker : undefined
}
const start = (q: CompiledQuest, id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const DECIDE: [number, string[]][] = [
  [0, []],
  [1, ['waited']],
  [2, ['no_umbrella']],
]

function play(q: CompiledQuest, decide: number, pick: number, flags: StoryState['flags'], talk: string) {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['exit', 'bus_notice', 'no_bus'])
  r.choose(decide)
  walk(r, [...DECIDE[decide]![1], 'rank'])
  r.choose(pick)
  walk(r, ['who_first'])
  expect(nodeOf(r)).toBe('dest')
  expect(r.submit('駅までお願いします')).toEqual({ correct: false })
  expect(r.submit('グリーンハイツまでお願いします')).toEqual({ correct: true })
  walk(r, ['driver_ok'])
  r.choose(pick)
  walk(r, ['driver_road', talk])
  r.choose(pick)
  walk(r, ['fare'])
  r.choose(pick)
  walk(r, ['thanks', 'getoff', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day86-taxi playthrough', () => {
  for (const [d] of DECIDE) {
    it(`f-m, decide option ${d}: そうもない taught, partner +1, flags unchanged`, () => {
      const r = play(fm, d, d % 2, { day86_film: 'mystery' }, 'talk_mystery')
      expect(r.state.flags).toEqual({ day86_film: 'mystery' })
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-sou-mo-nai')
    })
  }

  it('f-f with the drama flag gets the general film talk, no relationship change', () => {
    const r = play(ff, 0, 1, { day86_film: 'drama' }, 'talk_film')
    expect(r.state.relationships).toEqual({})
  })

  it('without day86_film the general film talk is the fallback', () => {
    const r = play(ff, 2, 0, {}, 'talk_film')
    expect(r.state.flags).toEqual({})
  })

  it('every accepted answer goes to driver_ok', () => {
    const n = node(fm, 'dest')
    if (n.type !== 'input') throw new Error('dest')
    expect(n.accept.length).toBeGreaterThan(40)
    for (const a of n.accept) {
      const r = start(fm, 'dest')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('driver_ok')
    }
  })

  it.each(['はい', 'お願いします', '駅までお願いします', 'グリーンハイツに行きます'])('dest rejects %s', (a) => {
    expect(start(fm, 'dest').submit(a)).toEqual({ correct: false })
  })

  it('slip: pulling the door open gets a note, then only the two ways to wait', () => {
    const n = node(fm, 'door')
    if (n.type !== 'choice') throw new Error('door')
    expect(n.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'door')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('door_again')
    const again = node(fm, 'door_again')
    if (again.type !== 'choice') throw new Error('door_again')
    expect(again.options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = start(fm, 'door_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('who_first')
    }
  })

  it('the companion and the money: ハルト refuses it in f-m, 中村さん takes it', () => {
    for (const id of ['no_bus', 'who_first', 'talk_mystery', 'talk_film', 'thanks']) {
      expect(speaker(fm, id)).toBe('partner')
      expect(speaker(ff, id)).toBe('nakamura')
    }
    expect(text(fm, 'thanks')).toContain('コーヒーおごって')
    expect(text(ff, 'thanks')).toContain('ありがたくいただきます')
    expect(text(fm, 'fare')).toContain('千八百円')
    expect(text(fm, 'no_bus')).toContain('来そうもない')
    expect(text(fm, 'driver_ok')).toContain('やみそうにない')
    for (const id of Object.keys(ff.nodes)) expect(text(ff, id)).not.toContain('ハルト')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day86-taxi')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const q of [fm, ff])
      for (const n of Object.values(q.nodes))
        if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
