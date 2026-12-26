// Scripted playthrough of the real day181-sato-ume quest (content/quests/day181/sato-ume.yaml). Day 181, 夕方 at home
// (Sat 29 May; all profiles; story ruling 7; C): 佐藤さん's 梅 (和歌山の農園, 青梅 二キロ, next Friday); 梅シロップ together
// on Sat 5 June 十時 at ３０６; 「行けたら、行きます」 is the slip; a spare 四リットル jar. Target g-kara-tsukurareru on
// sato_recipe and sato_koori (every path, no variants); review g-mieru-kikoeru. Sets no flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day181/sato-ume.yaml', 'utf8')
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
  day: 181,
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

/** k: both-fine choices; ume: c_ume option; inv: c_invite option (2 = the slip); again: c_invite_again option. */
const play = (q: CompiledQuest, k: 0 | 1, ume: 0 | 1, inv: 0 | 1 | 2, again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_hi'])
  pick(r, 'c_greet', k)
  walk(r, ['sato_tsuyu', 'sato_ume'])
  pick(r, 'c_ume', ume)
  if (ume === 1) walk(r, ['sato_aoume'])
  walk(r, ['sato_invite'])
  pick(r, 'c_invite', inv)
  if (inv === 2) {
    walk(r, ['sato_slip'])
    pick(r, 'c_invite_again', again)
  }
  walk(r, ['sato_jar'])
  pick(r, 'c_jar', k)
  walk(r, ['sato_spare', 'sato_recipe'])
  pick(r, 'c_sugar', k)
  walk(r, ['sato_koori', 'sato_steps', 'sato_wait'])
  pick(r, 'c_end', k)
  walk(r, ['sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ sato: 1 })
  expect(r.state.taughtToday).toContain('grammar:g-kara-tsukurareru')
  expect(r.state.taughtToday).toContain('grammar:g-mieru-kikoeru')
}

describe('day181-sato-ume playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [k, ume, inv, again] of [
      [0, 0, 0, 0],
      [1, 1, 1, 0],
      [0, 1, 2, 0],
      [1, 0, 2, 1],
    ] as const)
      it(`${p}: choices ${k}, ume ${ume}, invite ${inv}${inv === 2 ? ` (again ${again})` : ''}: the target on every path, sato +1`, () => {
        play(quests[p], k, ume, inv, again)
      })

  it('the slip: only 「行けたら、行きます」 has an etiquette note; the retry says ぜひ', () => {
    const opts = choiceOf(quests['f-f'], 'c_invite').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('行けたら、行きます')
    const again = choiceOf(quests['f-f'], 'c_invite_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('ぜひ')
  })

  it('g-kara-tsukurareru on base lines every profile sees; g-mieru-kikoeru reviewed', () => {
    taughtEverywhere(['sato_recipe', 'sato_koori'], 'g-kara-tsukurareru')
    taughtEverywhere(['sato_hi', 'close'], 'g-mieru-kikoeru')
    expect(lineOf(quests['m-m'], 'sato_recipe').text.raw).toContain('から作られている')
    expect(lineOf(quests['m-m'], 'sato_koori').text.raw).toContain('砂糖から作られる')
  })

  it('canon: 青梅 二キロ next Friday; Sat 5 June 十時 at ３０６; the spare jar', () => {
    const q = quests['m-f']
    expect(lineOf(q, 'sato_ume').text.raw).toMatch(/和歌山.*青梅を二キロ.*金曜日/)
    expect(lineOf(q, 'sato_invite').text.raw).toContain('土曜日の十時')
    expect(choiceOf(q, 'c_invite').text?.raw).toContain('六月五日')
    expect(lineOf(q, 'sato_spare').text.raw).toContain('四リットル')
    expect(lineOf(q, 'close').text.raw).toContain('３０６')
    expect(lineOf(q, 'sato_tsuyu').source).toBe('tatoeba:121515')
  })

  it('meets the authoring minimums', minimums)

  it('day181.yaml: 佐藤さん at 夕方 before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day181.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day181-sato-ume', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
