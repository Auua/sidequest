// Scripted playthrough of the real day175-mama-call quest (content/quests/day175/mama-call.yaml). Day 175, 夜 at home
// (Sun 23 May; all profiles; story ruling 8; C): 母 suggests a 除湿機; おばあちゃん's health check (blood pressure a
// little high; less salt, walk daily; one 梅干し a day); scolding her is the slip; 母 takes up the player's gentle
// suggestion (a walk | TV exercises); 父 (polite): come home after the rainy season (f-m: with ハルト); 陽太くん's tests.
// Target g-tara-dou on nodes every profile sees on every path (mama_dehum, mama_walk | mama_taiso, chichi); review
// g-gachi. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day175/mama-call.yaml', 'utf8')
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
  day: 175,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

/** k: the both-fine choices; obaa: c_obaa option (2 = the slip); again: c_obaa_again option. */
const play = (q: CompiledQuest, k: 0 | 1, obaa: 0 | 1 | 2, again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi'])
  r.choose(k)
  walk(r, ['mama_dehum'])
  r.choose(k)
  walk(r, ['mama_obaa', 'mama_doc', 'mama_ume', 'obaa_on'])
  r.choose(obaa)
  let pick: 0 | 1 = obaa === 1 ? 1 : 0
  if (obaa === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_obaa_again')
    r.choose(again)
    pick = again
  }
  walk(r, [pick === 0 ? 'mama_walk' : 'mama_taiso', 'chichi'])
  r.choose(k)
  walk(r, ['chichi_yota', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-tara-dou')
  expect(r.state.taughtToday).toContain('grammar:g-gachi')
}

describe('day175-mama-call playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [k, obaa, again] of [
      [0, 0, 0],
      [1, 1, 0],
      [0, 2, 0],
      [1, 2, 1],
    ] as const)
      it(`${p}: choices ${k}, grandma ${obaa}${obaa === 2 ? ` (again ${again})` : ''}: the target on every path, no flags`, () => {
        play(quests[p], k, obaa, again)
      })

  it('the slip: only scolding has an etiquette note; the retry offers the two gentle suggestions', () => {
    const opts = choiceOf(quests['f-f'], 'c_obaa').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('食べちゃだめ')
    const again = choiceOf(quests['f-f'], 'c_obaa_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('たらどう？')
  })

  it('g-tara-dou on base lines every profile sees; chichi’s f-m variant teaches it too', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string][] = [
      ['mama_dehum', '除湿機、買ったらどう'],
      ['mama_walk', '散歩したらどう'],
      ['mama_taiso', 'やってみたらどう'],
      ['chichi', '帰ってきたらどうですか'],
    ]
    for (const [id, phrase] of at) {
      const n = src.nodes[id]
      if (id !== 'chichi') expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        expect(lineOf(quests[p], id).teachIds, `${p} ${id}`).toContain('grammar:g-tara-dou')
        expect(lineOf(quests[p], id).text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
    expect(lineOf(quests['f-m'], 'chichi').text.raw).toContain('ハルトさんと一緒に')
    for (const p of ['f-f', 'm-f', 'm-m'] as const)
      for (const n of Object.values(quests[p].nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    expect(lineOf(quests['m-f'], 'mama_doc').teachIds).toContain('grammar:g-gachi')
  })

  it('canon: 父 polite, 陽太くん’s tests from Thursday, rain at the end', () => {
    const q = quests['m-m']
    expect(lineOf(q, 'chichi').text.raw).toMatch(/父です。.*ですよ/)
    expect(lineOf(q, 'chichi_yota').text.raw).toContain('木曜日からテスト')
    expect(lineOf(q, 'mama_obaa').text.raw).toContain('血圧')
    expect(lineOf(q, 'close').text.raw).toContain('雨')
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day175.yaml: the 衣替え at 昼, then 母’s call at 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day175.yaml', 'utf8'))
    expect(day.slots.slice(0, 2)).toEqual([
      { quest: 'day175-summer-clothes', location: 'home', time: '昼' },
      { quest: 'day175-mama-call', location: 'home', time: '夜' },
    ])
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
