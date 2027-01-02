// Scripted playthrough of the real day160-bike-ride quest (content/quests/day160/bike-ride.yaml).
// Day 160, 昼 on the river path (Sat 8 May; station away slot `riverside`, all profiles): the ride with 藤井さん to the
// bridge upstream; her loose helmet strap (かぶり直す), walkers with a dog (the bell is the slip), the map checked again,
// water under the bridge, 熱中症. Targets g-ru-ni-wa, g-naosu, g-adj-adverb on nodes every profile sees. Others: she
// comes at 六時 tonight to cook (day160-cooking); f-m: some other time, ハルト cooks tonight. Sets no flags.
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
  day: 160,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day160/bike-ride.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

const play = (p: Profile, o: { long: number; strap: number; walkers: number; again?: number; water: number; tonight: number }) => {
  const q = quests[p]
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(o.long)
  walk(r, ['strap'])
  r.choose(o.strap)
  walk(r, ['f_strap', 'ride'])
  r.choose(o.walkers)
  if (o.walkers === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(o.again ?? 0)
  }
  walk(r, ['pass', 'f_quiet', 'koinobori', 'fork', 'bridge', 'f_water'])
  r.choose(o.water)
  walk(r, [o.water ? 'w_buy' : 'w_give', 'news', 'f_town', 'f_sendai', 'f_tonight'])
  r.choose(o.tonight)
  walk(r, ['f_six', 'back'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-ru-ni-wa', 'g-naosu', 'g-adj-adverb']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  return q
}

describe('day160-bike-ride playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const k of [0, 1])
      it(`${p}: every fine choice ${k} → the end; all three targets taught; no flags`, () => {
        play(p, { long: k, strap: k, walkers: k, water: k, tonight: k })
      })

  for (const again of [0, 1])
    it(`slip: the bell gets a note and the walker's answer, then only the two apologies (again ${again})`, () => {
      const opts = choiceOf(quests['f-m'], 'walkers').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('ベル')
      expect(choiceOf(quests['f-m'], 'again').options).toHaveLength(2)
      play('f-f', { long: 0, strap: 0, walkers: 2, again, water: 0, tonight: 0 })
    })

  it('targets on nodes every profile sees: the base text, and the f-m variant of back teaches the same point', () => {
    const src = parseQuestYaml(SRC)
    const at: [string, string, string][] = [
      ['f_hi', 'g-ru-ni-wa', '橋まで行くには'],
      ['news', 'g-ru-ni-wa', '熱中症を防ぐには'],
      ['f_town', 'g-ru-ni-wa', '町の道を覚えるには'],
      ['f_strap', 'g-naosu', 'かぶり直しました'],
      ['fork', 'g-naosu', '地図を見直した'],
      ['ride', 'g-adj-adverb', '涼しく感じる'],
      ['f_quiet', 'g-adj-adverb', '静かに通る'],
      ['back', 'g-adj-adverb', '気持ちよく走った'],
    ]
    for (const [id, g, phrase] of at) {
      const n = src.nodes[id]
      if (id !== 'back') expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        const l = lineOf(quests[p], id)
        expect(l.teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(l.text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
  })

  it('others: 藤井さん comes at 六時 to cook; f-m: another time, and ハルト cooks tonight', () => {
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      expect(lineOf(quests[p], 'f_tonight').text.raw).toContain('今晩')
      expect(lineOf(quests[p], 'f_six').text.raw).toContain('六時に行きます')
      for (const n of Object.values(quests[p].nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const fm = quests['f-m']
    expect(lineOf(fm, 'f_tonight').text.raw).toContain('今度')
    expect(lineOf(fm, 'f_six').text.raw).not.toContain('六時')
    expect(lineOf(fm, 'back').text.raw).toContain('ハルトが晩ご飯を作りに来てくれる')
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day160.yaml: the ride at the station (riverside) 昼 first; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day160.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day160-bike-ride', location: 'station', away: 'riverside', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
