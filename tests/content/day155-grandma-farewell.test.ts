// Scripted playthrough of the real day155-grandma-farewell quest (content/quests/day155/grandma-farewell.yaml).
// Day 155, 朝 at the 実家 (Mon 3 May; all profiles): the last morning. おばあちゃん finishes a 巾着 from her old 浴衣 with
// her 梅干し inside (slip: 「お店で売ってるのに」); she checks the train time; packing; 母's half-said wish (come home in the
// summer). f-m: ハルト folds his futon, a jar for him too, 陽太くん's LINE about the shooting lessons.
// Targets: g-ta-mono-da (oba_memory, oba_ume), g-kke (oba_time, packing), g-kakeru (mama_stop, engawa, mama_back).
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

const SRC = readFileSync('content/quests/day155/grandma-farewell.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

const play = (q: CompiledQuest, pick: { greet: number; thanks: number; time: number; ask: number; reply: number }) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['wake', 'mama_morning', 'mama_stop', 'engawa', 'oba_hello'])
  r.choose(pick.greet)
  walk(r, ['oba_cloth', 'oba_memory', 'oba_done', 'oba_gift', 'oba_ume'])
  expect(nodeOf(r)).toBe('thanks')
  r.choose(pick.thanks)
  if (pick.thanks === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['oba_slip'])
    expect(nodeOf(r)).toBe('oba_again')
    r.choose(1)
  }
  walk(r, ['oba_happy'])
  r.choose(pick.time)
  walk(r, ['oba_time_ok', 'breakfast', 'packing', 'mama_back'])
  r.choose(pick.ask)
  walk(r, ['mama_say'])
  r.choose(pick.reply)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day155-grandma-farewell playthrough', () => {
  it('every profile: the kind path and the slip path reach the end; no flags; all three targets taught', () => {
    for (const p of ALL_PROFILES) {
      for (const thanks of [0, 1, 2]) {
        const r = play(profiles[p]!, { greet: thanks % 2, thanks, time: thanks % 2, ask: 1 - (thanks % 2), reply: thanks % 2 })
        expect(r.state.flags).toEqual({})
        for (const g of ['g-ta-mono-da', 'g-kke', 'g-kakeru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
      }
    }
  })

  it('slip: one etiquette option; afterwards only the two thanks', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'thanks').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('お店で売ってる')
      const again = choiceOf(q, 'oba_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'oba_happy' && !o.etiquette)).toBe(true)
    }
  })

  it('f-m: ハルト folds his futon, gets a jar too, 陽太くん reminds him of the promise; others never see ハルト', () => {
    const q = profiles['f-m']!
    expect(textOf(q, 'wake')).toContain('ハルトが布団をたたむ')
    expect(textOf(q, 'oba_happy')).toContain('ハルトさんの分も')
    expect(textOf(q, 'breakfast')).toContain('シュートを教えてくれる約束')
    expect(textOf(q, 'mama_say')).toContain('ハルトさんと二人で')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      for (const [id, n] of Object.entries(profiles[p]!.nodes)) expect(JSON.stringify(n), `${p} ${id}`).not.toContain('ハルト')
    }
  })

  it('targets on nodes every profile sees, with the same text', () => {
    const targets: [string, string, RegExp][] = [
      ['oba_memory', 'g-ta-mono-da', /花火を見に行ったものよ/],
      ['oba_ume', 'g-ta-mono-da', /すっぱい顔をしたものよ/],
      ['oba_time', 'g-kke', /何時だったっけ/],
      ['packing', 'g-kke', /どこに置いたっけ/],
      ['mama_stop', 'g-kakeru', /言いかけて/],
      ['engawa', 'g-kakeru', /縫いかけの巾着/],
      ['mama_back', 'g-kakeru', /言いかけていた/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, g, re] of targets) {
        expect(teachOf(q, id), `${p} ${id}`).toContain(`grammar:${g}`)
        expect(textOf(q, id), `${p} ${id}`).toMatch(re)
        expect(textOf(q, id)).toBe(textOf(profiles['f-f']!, id))
      }
    }
  })

  it('the train time agrees with canon (十九時, leaving at 六時)', () => {
    const opts = choiceOf(profiles['m-m']!, 'oba_time').options.map((o) => o.text.raw)
    expect(opts[0]).toContain('七時')
    expect(opts[0]).toContain('六時')
    expect(opts[1]).toContain('十九時')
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

  it('day155.yaml: away jikka 朝, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day155.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day155-grandma-farewell', location: 'away', away: 'jikka', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
