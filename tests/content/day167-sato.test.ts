// Scripted playthrough of the real day167-sato quest (content/quests/day167/sato.yaml).
// Day 167, 夜 at home (Sat 15 May, after the shrine festival; all profiles): tea at 佐藤さん's, the glass 風鈴 with a
// goldfish, 美和さん's Sunday cooking lessons, 梅シロップ in June. Hanging the 風鈴 on the balcony to ring all night is
// the slip. Review points 上に, 〜たり〜たり, Nでも, 〜んですって on nodes every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 167,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day167/sato.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

const GRAMMAR = ['g-ue-ni', 'g-tari-tari-henka', 'g-demo-rei', 'g-n-datte']

const play = (p: Profile, k: number, thanks: number, again = 0) => {
  const r = new QuestRunner(quests[p], fresh())
  walk(r, ['open', 'sato_door'])
  r.choose(k)
  walk(r, ['room', 'sato_back', 'sato_furin', 'sato_ue'])
  r.choose(thanks)
  if (thanks === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['furin_tip', 'tea', 'sato_miwa', 'miwa_why'])
  r.choose(k)
  walk(r, ['sato_nikujaga', 'summer'])
  r.choose(k)
  walk(r, ['sato_syrup', 'sato_bye', 'home'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  for (const g of GRAMMAR) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day167-sato playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const k of [0, 1])
      it(`${p}: fine picks ${k}; no flags; every review point taught`, () => {
        play(p, k, k)
      })

  for (const again of [0, 1])
    it(`slip: the 風鈴 ringing on the balcony all night gets a note, then two fixes (again ${again})`, () => {
      const opts = choiceOf(quests['f-m'], 'thanks').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('一晩中')
      expect(choiceOf(quests['f-m'], 'again').options).toHaveLength(2)
      play('m-m', 0, 2, again)
    })

  it('review points on nodes every profile sees, with no variants', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string, string][] = [
      ['sato_ue', 'g-ue-ni', '違う上に'],
      ['furin_tip', 'g-tari-tari-henka', '吹いたりやんだり'],
      ['sato_door', 'g-demo-rei', 'お茶でも'],
      ['miwa_why', 'g-n-datte', 'んですって'],
    ]
    for (const [id, g, phrase] of at) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        const l = lineOf(quests[p], id)
        expect(l.teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(l.text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
  })

  it('canon: 306 next door, 山口さん below, 美和さん on Sundays, 梅シロップ in June; no partner', () => {
    const q = quests['f-f']
    expect(choiceOf(q, 'go_c').text?.raw).toContain('三〇六')
    expect(lineOf(q, 'slip').text.raw).toContain('山口さん')
    expect(lineOf(q, 'sato_miwa').text.raw).toContain('毎週日曜日の夕方')
    expect(lineOf(q, 'summer').text.raw).toContain('六月')
    for (const p of ALL_PROFILES) for (const n of Object.values(quests[p].nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day167.yaml: 佐藤さん at home 夜, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day167.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day167-sato')
    expect(day.slots[i]).toEqual({ quest: 'day167-sato', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
