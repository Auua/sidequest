// Scripted playthrough of the real day182-mama-call quest (content/quests/day182/mama-call.yaml). Day 182, 夜 at home
// (Sun 30 May; all profiles; story ruling 8; C): 母: だから言ったでしょ; brushing off her advice is the slip; the 除湿機
// is lent to 藤井さん; おばあちゃん's morning テレビ体操; 陽太くん's tests over; 父 (polite) back from the 田んぼ. Target
// g-te-iru on nodes every profile sees on every path; review g-shi. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day182/mama-call.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const fresh = (): StoryState => ({
  day: 182,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
/** Picks a choice; if it is an etiquette slip, passes the feedback. */
const pick = (r: QuestRunner, at: string, i: number) => {
  expect(nodeOf(r)).toBe(at)
  r.choose(i)
  if (r.view().kind === 'feedback') r.advance()
}

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

/** The target is taught on base nodes (no variants) in every profile. */
const taughtEverywhere = (ids: string[], g: string) => {
  const src = parseQuestYaml(SRC)
  for (const id of ids) {
    const n = src.nodes[id]
    expect(n && 'variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) expect(lineOf(quests[p], id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
  }
}

const minimums = () => {
  for (const p of ALL_PROFILES) {
    const nodes = Object.values(quests[p].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(Object.values(quests[p].nodes).some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }
}

/** said: c_said option (2 = the slip); again: c_said_again option; k: the both-fine choices. */
const play = (q: CompiledQuest, said: 0 | 1 | 2, again: 0 | 1, k: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi'])
  pick(r, 'c_dehum', k)
  walk(r, ['mama_said'])
  pick(r, 'c_said', said)
  if (said === 2) {
    walk(r, ['slip'])
    pick(r, 'c_said_again', again)
  }
  walk(r, ['mama_glad', 'mama_now'])
  pick(r, 'c_now', k)
  walk(r, ['mama_lend', 'mama_obaa', 'mama_obaa2'])
  pick(r, 'c_obaa', k)
  walk(r, ['mama_yota'])
  pick(r, 'c_yota', k)
  walk(r, ['mama_chichi', 'chichi'])
  pick(r, 'c_chichi', k)
  walk(r, ['chichi_bye', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-te-iru')
  expect(r.state.taughtToday).toContain('grammar:g-shi')
}

describe('day182-mama-call playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [said, again, k] of [
      [0, 0, 0],
      [1, 0, 1],
      [2, 0, 1],
      [2, 1, 0],
    ] as const)
      it(`${p}: said ${said}${said === 2 ? ` (again ${again})` : ''}, choices ${k}`, () => play(quests[p], said, again, k))

  it('the slip: only brushing off 母 has an etiquette note; the retry thanks her', () => {
    const q = quests['f-m']
    const opts = choiceOf(q, 'c_said').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('言われたから買ったわけじゃない')
    expect(choiceOf(q, 'c_said_again').options).toHaveLength(2)
    expect(lineOf(q, 'mama_said').source).toBe('tatoeba:2269390')
  })

  it('g-te-iru on base lines every profile sees; g-shi reviewed', () => {
    taughtEverywhere(['mama_obaa', 'mama_chichi', 'chichi', 'close'], 'g-te-iru')
    taughtEverywhere(['mama_obaa2'], 'g-shi')
    expect(lineOf(quests['f-f'], 'mama_obaa').text.raw).toContain('テレビ体操をしている')
  })

  it('canon: 父 polite; 陽太くん’s tests over, results next week; no 父の日 yet', () => {
    const q = quests['m-m']
    expect(lineOf(q, 'chichi').text.raw).toMatch(/^父です。.*ましたよ|^父です。.*ますよ/)
    expect(lineOf(q, 'chichi_bye').text.raw).toContain('くださいね')
    expect(lineOf(q, 'mama_yota').text.raw).toMatch(/金曜日で全部終わった.*来週/)
    for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw).not.toContain('父の日')
  })

  it('meets the authoring minimums', minimums)

  it('day182.yaml: 母 at 夜 before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day182.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day182-mama-call', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
