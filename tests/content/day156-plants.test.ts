// Scripted playthrough of the real day156-plants quest (content/quests/day156/plants.yaml).
// Day 156, 夜 at home (Tue 4 May; f-f, m-f, m-m): the balcony plants after three days; 山口さん calls up from below
// (slip: one big pour drips onto her balcony); her tips for the ゼラニウム and the バジル. Review only.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'input' && n?.type !== 'choice') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 156,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day156/plants.yaml', 'utf8')
const OTHERS = ['f-f', 'm-f', 'm-m'] as const
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of OTHERS) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const play = (q: CompiledQuest, c: number, water: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'pots', 'spent', 'y_call'])
  r.choose(c)
  walk(r, ['y_water'])
  expect(nodeOf(r)).toBe('water')
  r.choose(water)
  if (water === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['y_slip'])
    expect(nodeOf(r)).toBe('water_again')
    r.choose(c)
  }
  walk(r, ['y_advice'])
  r.choose(c)
  walk(r, ['y_basil'])
  r.choose(c)
  walk(r, ['y_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day156-plants playthrough (f-f, m-f, m-m)', () => {
  it('every option reaches the end; no flags; no grammar target (review only)', () => {
    for (const p of OTHERS) {
      for (const c of [0, 1]) {
        for (const w of [0, 1, 2]) {
          const r = play(profiles[p]!, c, w)
          expect(r.state.flags).toEqual({})
          expect(r.state.taughtToday.filter((t) => t.startsWith('grammar:'))).toEqual([])
        }
      }
    }
  })

  it('slip: one big pour; afterwards only the two careful ways', () => {
    for (const p of OTHERS) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'water').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('一気に')
      const again = choiceOf(q, 'water_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'y_advice' && !o.etiquette && !o.text.raw.includes('一気に'))).toBe(true)
    }
  })

  it('山口さん is below and heard 佐藤さん watering; no ハルト／ユイ', () => {
    const q = profiles['m-f']!
    expect(textOf(q, 'y_water')).toContain('佐藤さん')
    for (const p of OTHERS) expect(JSON.stringify(profiles[p]!.nodes)).not.toMatch(/ハルト|ユイ/)
  })

  it('meets the authoring minimums; not for f-m', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...OTHERS])
    const nodes = Object.values(profiles['f-f']!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day156.yaml: home 夜, after the f-m call, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day156.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day156-plants')
    expect(day.slots[i]).toEqual({ quest: 'day156-plants', location: 'home', time: '夜' })
    expect(i).toBe(2)
    expect(i).toBe(day.slots.length - 2)
  })
})
