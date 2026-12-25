// Scripted playthrough of the real day155-back quest (content/quests/day155/back.yaml).
// Day 155, 夜 in town (Mon 3 May; all profiles): in at 二十二時十分; f-m parts with ハルト at いつもの改札 (partner +1);
// others walk past the taxi queue; 佐藤さん's note; the corridor at night (slip: rolling the suitcase fast); the key
// (っけ); typed LINE to 母 (home) and the おにぎり; the suitcase half-opened (開けかけて).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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
const teachOf = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 155,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day155/back.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const fromWalk = (r: QuestRunner, corridor: number, home: string, ate: string) => {
  walk(r, ['walk', 'letter', 'note'])
  expect(nodeOf(r)).toBe('corridor')
  r.choose(corridor)
  if (corridor === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['corridor_slip'])
    expect(nodeOf(r)).toBe('corridor_again')
    r.choose(0)
  }
  walk(r, ['door', 'room'])
  expect(nodeOf(r)).toBe('line_mama')
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit(home)).toEqual({ correct: true })
  walk(r, ['mama_reply'])
  expect(r.submit('まだ食べてない')).toEqual({ correct: false })
  expect(r.submit(ate)).toEqual({ correct: true })
  walk(r, ['mama_last', 'unpack', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day155-back playthrough', () => {
  it('other profiles: walk home past the taxi queue; every corridor choice; targets taught; no flags', () => {
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const c of [0, 1, 2]) {
        const r = new QuestRunner(profiles[p]!, fresh())
        walk(r, ['arrive'])
        expect(choiceOf(profiles[p]!, 'gate').options.every((o) => o.next === 'walk')).toBe(true)
        r.choose(c % 2)
        fromWalk(r, c, c ? '今、家に着いた' : 'ただいま', c ? '食べた。おいしかった' : 'ごちそうさま')
        expect(r.state.flags).toEqual({})
        expect(r.state.taughtToday).toContain('grammar:g-kke')
        expect(r.state.taughtToday).toContain('grammar:g-kakeru')
      }
    }
  })

  it('f-m: they part at いつもの改札; ハルト thanks her and will call tomorrow; partner +1', () => {
    const q = profiles['f-m']!
    for (const o of [0, 1]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['arrive'])
      expect(textOf(q, 'gate')).toContain('いつもの改札')
      r.choose(o)
      walk(r, ['h_thanks', 'h_call'])
      fromWalk(r, 1, '無事に着いた', '全部食べた')
      expect(r.state.relationships.partner).toBe(1)
    }
    expect(textOf(q, 'h_thanks')).toContain('ありがとな')
    expect(textOf(q, 'h_call')).toContain('明日、電話する')
    expect(textOf(q, 'arrive')).toContain('ハルトと二人で')
  })

  it('the arrival is 二十二時十分 in every profile; others never see ハルト', () => {
    for (const p of ALL_PROFILES) expect(textOf(profiles[p]!, 'arrive')).toContain('二十二時十分')
    const fmOnly = new Set(['h_thanks', 'h_call'])
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const [id, n] of Object.entries(profiles[p]!.nodes)) if (!fmOnly.has(id)) expect(JSON.stringify(n), `${p} ${id}`).not.toContain('ハルト')
    }
  })

  it('slip: one etiquette option at the corridor; afterwards only the two quiet ones', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      expect(choiceOf(q, 'corridor').options.filter((o) => o.etiquette).length).toBe(1)
      const again = choiceOf(q, 'corridor_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'door' && !o.etiquette)).toBe(true)
    }
  })

  it('targets on nodes every profile sees, with the same text', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      expect(teachOf(q, 'door')).toContain('grammar:g-kke')
      expect(textOf(q, 'door')).toContain('どのポケットに入れたっけ')
      expect(teachOf(q, 'unpack')).toContain('grammar:g-kakeru')
      expect(textOf(q, 'unpack')).toContain('開けかけて')
      for (const id of ['door', 'unpack']) expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
    }
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ['f-m', 'f-f'] as const) {
      const nodes = Object.values(profiles[p]!.nodes)
      expect(nodes.length).toBeGreaterThanOrEqual(12)
      expect(nodes.length).toBeLessThanOrEqual(30)
      for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    }
  })

  it('day155.yaml: home 夜 with spawn station, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day155.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day155-back')
    expect(day.slots[i]).toEqual({ quest: 'day155-back', location: 'home', time: '夜', spawn: 'station' })
    expect(i).toBe(day.slots.length - 2)
  })
})
