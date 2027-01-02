// Scripted playthrough of the real day174-hotaru quest (content/quests/day174/hotaru.yaml). Day 174, 夜 on the 土手
// (Sat 22 May; profiles f-f, m-f, m-m; story ruling 7): fireflies with 藤井さん; the 町内会's sign and the 会長 (lights
// trouble them); a flash photo is the slip; a firefly on her sleeve; home at 九時. No target of its own; repeats
// g-zu-ni-wa-irarenai on glow and f_sendai. fujii +1. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const PROFILES = ['f-f', 'm-f', 'm-m'] as const satisfies readonly Profile[]
const SRC = readFileSync('content/quests/day174/hotaru.yaml', 'utf8')
const quests = {} as Record<(typeof PROFILES)[number], CompiledQuest>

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
  day: 174,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

/** go: c_go option; photo: c_photo option (1 = the slip, then again); again: c_photo_again option; k: later choices. */
const play = (q: CompiledQuest, go: 0 | 1, photo: 0 | 1 | 2, again: 0 | 1, k: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_door'])
  r.choose(go)
  if (go === 1) walk(r, ['f_light'])
  walk(r, ['walk', 'sign', 'kaicho', 'kaicho_river', 'kaicho_light', 'f_first', 'glow'])
  expect(nodeOf(r)).toBe('c_photo')
  r.choose(photo)
  let shot = photo === 0
  if (photo === 1) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_photo_again')
    r.choose(again)
    shot = again === 0
  }
  walk(r, [shot ? 'f_photo' : 'f_eyes', 'f_sendai', 'sleeve'])
  r.choose(k)
  walk(r, ['f_away', 'kaicho_nine', 'f_thanks'])
  r.choose(k)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ fujii: 1 })
  expect(r.state.taughtToday).toContain('grammar:g-zu-ni-wa-irarenai')
  return r
}

describe('day174-hotaru playthrough', () => {
  for (const p of PROFILES)
    for (const [go, photo, again, k] of [
      [0, 0, 0, 0],
      [1, 2, 0, 1],
      [0, 1, 0, 1],
      [1, 1, 1, 0],
    ] as const)
      it(`${p}: go ${go}, photo ${photo}${photo === 1 ? ` (again ${again})` : ''}, choices ${k}: fujii +1, no flags`, () => {
        play(quests[p], go, photo, again, k)
      })

  it('the slip: only the flash option has an etiquette note; the retry offers the other two', () => {
    const opts = choiceOf(quests['f-f'], 'c_photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.text.raw).toContain('フラッシュをつければ')
    expect(choiceOf(quests['f-f'], 'c_photo_again').options).toHaveLength(2)
  })

  it('news 174 and canon: the sign bans lights and catching; 九時; 藤井さん from 仙台; no partner', () => {
    const q = quests['m-f']
    expect(lineOf(q, 'sign').text.raw).toMatch(/ライトやフラッシュ.*とらないで/)
    expect(lineOf(q, 'f_door').text.raw).toContain('七時半')
    expect(lineOf(q, 'kaicho_nine').text.raw).toContain('九時')
    expect(lineOf(q, 'f_sendai').text.raw).toContain('仙台')
    for (const p of PROFILES)
      for (const n of Object.values(quests[p].nodes)) {
        if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
        if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, p).not.toMatch(/ハルト|ユイ/)
      }
  })

  it('repeats g-zu-ni-wa-irarenai on base lines with no variants', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    for (const [id, phrase] of [
      ['glow', '声を上げずにはいられなかった'],
      ['f_sendai', '話さずにはいられません'],
    ] as const) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of PROFILES) {
        expect(lineOf(quests[p], id).teachIds).toContain('grammar:g-zu-ni-wa-irarenai')
        expect(lineOf(quests[p], id).text.raw).toContain(phrase)
      }
    }
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-f'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day174.yaml: the fireflies with 藤井さん from the station to the riverside at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day174.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day174-hotaru')
    expect(day.slots[i]).toEqual({ quest: 'day174-hotaru', location: 'station', away: 'riverside', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
