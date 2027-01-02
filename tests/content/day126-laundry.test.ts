// Scripted playthrough of the real day126-laundry quest (content/quests/day126/laundry.yaml).
// Day 126, 朝, the coin laundry (Sun 4 Apr, clear after the storm; all profiles): the down coat from the cleaners, every
// machine busy, taking a machine before those waiting is the slip; 藤井さん and the change machine (typed; offering to
// lend coins branches). Target あんまり～から on every path. No flags.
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 126,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day126/laundry.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

describe('day126-laundry playthrough', () => {
  it.each([
    [0, '入り口に両替機がありますよ', ['fujii_dryer']],
    [1, '百円玉、貸しましょうか', ['fujii_decline', 'fujii_dryer']],
  ] as const)('pick %i, typed %s; no flags, あんまり～から taught', (pick, bill, after) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'coat', 'tag', 'bags', 'full', 'owner', 'man'])
      r.choose(pick)
      walk(r, ['load', 'fujii_in', 'fujii_hi', 'fujii_bill'])
      expect(nodeOf(r)).toBe('bill_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(bill)).toEqual({ correct: true })
      walk(r, [...after, 'owner_dryer', 'bench', 'fujii_plan'])
      r.choose(pick)
      walk(r, ['fujii_box', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-anmari-kara')
    }
  })

  it('slip: taking the free machine before those waiting gets a note, then only the two apologies', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'turn').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('すぐ自分の洗濯物')
      const r = new QuestRunner({ ...q, start: 'turn' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['turn_slip'])
      expect(nodeOf(r)).toBe('turn_again')
      expect(choiceOf(q, 'turn_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = new QuestRunner({ ...q, start: 'turn_again' }, fresh())
        s.choose(i)
        expect(nodeOf(s)).toBe('load')
      }
    }
  })

  it('target and canon in the text', () => {
    expect(lineOf(other, 'owner').text.raw).toContain('あんまり風が強かったから')
    expect(lineOf(other, 'man').text.raw).toContain('あんまり風がうるさかったから')
    expect(lineOf(other, 'fujii_dryer').text.raw).toContain('あんまり混んでいるから')
    expect(lineOf(other, 'tag').text.raw).toContain('仕上がり　四月四日（日）')
    expect(lineOf(other, 'fujii_hi').text.raw).toContain('洗濯機がまだない')
    expect(lineOf(other, 'owner_dryer').text.raw).toContain('十分で百円')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day126.yaml: station away coin-laundry 朝, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day126.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day126-laundry', location: 'station', away: 'coin-laundry', time: '朝' })
  })
})
