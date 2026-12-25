// Scripted playthrough of the real day156-haruto-after quest (content/quests/day156/haruto-after.yaml).
// Day 156, 夜 at home (Tue 4 May; f-m only): ハルト's call after the visit. 母's verdict (slip: teasing that she said
// nothing), 父's printed match photo, Saturday's cooking per haruto_gift (knife / apron / bento_box; unset → bento_box).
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
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 156,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day156/haruto-after.yaml', 'utf8')
let q: CompiledQuest

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 120000)

const play = (flags: Record<string, string>, tell: number, gift: string) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'h_hi'])
  r.choose(tell % 2)
  walk(r, ['h_relief', 'mama_call'])
  expect(nodeOf(r)).toBe('tell')
  r.choose(tell)
  if (tell === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('h_again')
    r.choose(0)
  }
  walk(r, ['h_mama', 'h_react', 'dad', 'h_dad'])
  r.choose(tell % 2)
  walk(r, ['h_next', gift])
  r.choose(0)
  walk(r, ['h_secret', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day156-haruto-after playthrough (f-m only)', () => {
  it.each([
    [{ haruto_gift: 'knife' }, 'h_knife'],
    [{ haruto_gift: 'apron' }, 'h_apron'],
    [{ haruto_gift: 'bento_box' }, 'h_bento'],
    [{}, 'h_bento'],
  ] as const)('haruto_gift %o → %s; partner +2 on the kind path; flags unchanged', (flags, gift) => {
    for (const tell of [0, 1, 2]) {
      const r = play({ ...flags }, tell, gift)
      expect(r.state.relationships.partner).toBe(2)
      expect(r.state.flags).toEqual({ ...flags })
    }
  })

  it('slip: teasing that 母 said nothing; afterwards only the two that tell him straight', () => {
    const opts = choiceOf(q, 'tell').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('特に何も言ってなかった')
    const again = choiceOf(q, 'h_again').options
    expect(again).toHaveLength(2)
    expect(again.every((o) => o.next === 'h_mama' && !o.etiquette)).toBe(true)
  })

  it("canon: 母's verdict, 父's printed photo, Saturday's cooking", () => {
    expect(textOf(q, 'h_mama')).toContain('三回とも')
    expect(textOf(q, 'dad')).toContain('印刷して、居間に飾った')
    expect(textOf(q, 'h_next')).toContain('土曜日、何か作る')
    expect(teachOf(q, 'h_mama')).toEqual([])
  })

  it('meets the authoring minimums; f-m only', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day156.yaml: home 夜, after the souvenirs, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day156.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day156-haruto-after')
    expect(day.slots[i]).toEqual({ quest: 'day156-haruto-after', location: 'home', time: '夜' })
    expect(i).toBe(1)
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
