// Scripted playthrough of the real day62-mama-call quest (content/quests/day62/mama-call.yaml) with QuestRunner.
// Day 62, 夜 at home (Sat 30 Jan, all profiles): 母 phones about the trip photos; f-m teasing about the skis; 母's
// birthday on Tuesday stays a secret (ruling 5); 父 is told; snapping at ちゃんと食べてる？ is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day62/mama-call.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (): StoryState => ({
  day: 62,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const choiceIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineIn = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day62-mama-call playthrough', () => {
  it('main path (f-m): photos, the skis tease, eating, the birthday, 父 in on the secret', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['ring'])
    r.choose(0)
    walk(r, ['mama_hi', 'obaachan'])
    r.choose(0)
    walk(r, ['trip_reply', 'tease'])
    r.choose(0)
    walk(r, ['tease_after'])
    r.choose(0)
    walk(r, ['eat_ok', 'birthday'])
    r.choose(1)
    walk(r, ['home_reply', 'chichi'])
    r.choose(0)
    walk(r, ['chichi_ok'])
    r.choose(1)
    walk(r, ['bye', 'after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-te-oku', 'grammar:g-joshi-mo']))
  })

  it('the other options rejoin: second hello, trip, birthday reply', () => {
    const h = start('hello')
    h.choose(1)
    expect(nodeOf(h)).toBe('mama_hi')
    const t = start('trip_q')
    t.choose(1)
    expect(nodeOf(t)).toBe('trip_reply')
    const b = start('home_q')
    b.choose(0)
    walk(b, ['bday_reply'])
    expect(nodeOf(b)).toBe('chichi')
  })

  it('slip: snapping at 母 gets a note, then only the two kind replies', () => {
    const r = start('eat')
    expect(choiceIn(quest, 'eat').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('eat_again')
    const again = choiceIn(quest, 'eat_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('子どもじゃない'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('eat_ok')
  })

  it('f-m: 母 teases about the two pairs of skis and she still does not tell; alone: 父 got his skis out', () => {
    expect(lineIn(quest, 'tease').text.raw).toContain('二組')
    expect(choiceIn(quest, 'tease_reply').options.map((o) => o.text.raw).join()).toContain('今度ちゃんと話す')
    expect(lineIn(alone, 'tease').text.raw).toContain('物置')
    for (const q of [quest, alone]) {
      for (const id of Object.keys(q.nodes)) {
        const n = q.nodes[id]
        if (n?.type === 'line' || n?.type === 'input') expect(n.text.raw, id).not.toContain('ハルト')
        if (n?.type === 'choice') for (const o of n.options) expect(o.text.raw, id).not.toContain('ハルト')
      }
    }
    const r = new QuestRunner({ ...alone, start: 'tease_reply' }, fresh())
    r.choose(1)
    expect(nodeOf(r)).toBe('tease_after')
  })

  it('ruling 5: the present stays a secret from 母 on every path', () => {
    for (const q of [quest, alone]) {
      for (const id of ['mama_back', 'home_q']) for (const o of choiceIn(q, id).options) expect(o.text.raw, id).not.toContain('プレゼント')
      for (const id of Object.keys(q.nodes)) {
        const n = q.nodes[id]
        if (n?.type === 'line' && n.speaker === 'mama') expect(n.text.raw, id).not.toContain('プレゼント')
      }
    }
    expect(lineIn(quest, 'chichi_ok').text.raw).toContain('内緒にしておきます')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day62-mama-call')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)
})
