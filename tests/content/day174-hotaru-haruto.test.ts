// Scripted playthrough of the real day174-hotaru-haruto quest (content/quests/day174/hotaru-haruto.yaml). Day 174, 夜
// on the 土手 (Sat 22 May; profile f-m; story ruling 7): ハルト's LINE (Tatoeba), いつもの改札 at 七時十分, the 町内会's
// sign and the 会長; catching a firefly is the slip; his childhood story; his hand in the dark; a firefly on his
// shoulder; 九時. No target of its own; repeats g-zu-ni-wa-irarenai on glow and close. partner +1. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day174/hotaru-haruto.yaml', 'utf8')
let q: CompiledQuest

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
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const fresh = (): StoryState => ({
  day: 174,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

/** catchOpt: c_catch option (1 = the slip); again: c_catch_again option; k: the other choices. */
const play = (catchOpt: 0 | 1 | 2, again: 0 | 1, k: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_invite'])
  r.choose(k)
  walk(r, ['h_time', 'gate', 'walk', 'sign', 'kaicho', 'glow', 'h_wow'])
  expect(nodeOf(r)).toBe('c_catch')
  r.choose(catchOpt)
  if (catchOpt === 1) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_catch_again')
    r.choose(again)
  }
  walk(r, ['h_memory', 'dark'])
  r.choose(k)
  walk(r, ['shoulder'])
  r.choose(k)
  walk(r, ['kaicho_nine', 'h_next', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ partner: 1 })
  expect(r.state.taughtToday).toContain('grammar:g-zu-ni-wa-irarenai')
}

describe('day174-hotaru-haruto playthrough', () => {
  for (const [c, again, k] of [
    [0, 0, 0],
    [2, 0, 1],
    [1, 0, 0],
    [1, 1, 1],
  ] as const)
    it(`catch ${c}${c === 1 ? ` (again ${again})` : ''}, choices ${k}: partner +1, no flags`, () => {
      play(c, again, k)
    })

  it('f-m only; the LINE opening is a document from ハルト, the invite from Tatoeba', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(lineOf('open').speaker).toBe('partner')
    expect(src.nodes.h_invite).toMatchObject({ style: 'document', source: 'tatoeba:8823633' })
    expect(lineOf('h_time').text.raw).toMatch(/七時十分.*いつもの改札/)
  })

  it('the slip: only catching one has an etiquette note; the retry offers two', () => {
    const opts = choiceOf('c_catch').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.text.raw).toContain('捕まえて')
    expect(choiceOf('c_catch_again').options).toHaveLength(2)
  })

  it('news 174: no lights, no catching; 二十八度; 九時', () => {
    expect(lineOf('sign').text.raw).toMatch(/ライトやフラッシュ.*とらないで/)
    expect(lineOf('gate').text.raw).toContain('二十八度')
    expect(lineOf('kaicho_nine').text.raw).toContain('九時')
  })

  it('repeats g-zu-ni-wa-irarenai on base lines with no variants', () => {
    const src = parseQuestYaml(SRC)
    for (const [id, phrase] of [
      ['glow', 'ため息をつかずにはいられなかった'],
      ['close', '思わずにはいられなかった'],
    ] as const) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      expect(lineOf(id).teachIds).toContain('grammar:g-zu-ni-wa-irarenai')
      expect(lineOf(id).text.raw).toContain(phrase)
    }
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day174.yaml: both firefly quests from the station to the riverside at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day174.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day174-hotaru-haruto')
    expect(day.slots[i]).toEqual({ quest: 'day174-hotaru-haruto', location: 'station', away: 'riverside', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
