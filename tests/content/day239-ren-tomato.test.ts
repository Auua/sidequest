// Scripted playthrough of the real day239-ren-tomato quest (content/quests/day239/ren-tomato.yaml) with QuestRunner.
// Day 239, 夕方 (Mon 26 July; all profiles; the corridor outside ３０４): 蓮くん's ミニトマト from the 保育園. Leaving the
// pot in the shared corridor is the slip. Targets g-ni-wo-yaru, g-ba-ii-desuka (and g-wa-dou-deshou-ka) on nodes with
// no variant. No flags; nakajima +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day239/ren-tomato.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 239,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-ni-wo-yaru', 'grammar:g-ba-ii-desuka', 'grammar:g-wa-dou-deshou-ka']

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, how: 0 | 1, place: 0 | 1 | 'slip0' | 'slip1', time: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'ren_hi', 'nakajima_hi', 'n_pot', 'ren_red', 'ren_how'])
  expect(nodeOf(r)).toBe('c_how')
  r.choose(how)
  walk(r, ['nakajima_water', 'ren_yaru', 'nakajima_place'])
  expect(nodeOf(r)).toBe('c_place')
  if (place === 'slip0' || place === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['nakajima_slip'])
    expect(nodeOf(r)).toBe('c_place_again')
    r.choose(place === 'slip0' ? 0 : 1)
  } else r.choose(place)
  walk(r, ['nakajima_ok', 'nakajima_time', 'n_fujii'])
  expect(nodeOf(r)).toBe('c_time')
  r.choose(time)
  walk(r, ['nakajima_thanks', 'ren_half'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day239-ren-tomato playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 'slip0', 1, 0],
    [1, 'slip1', 0, 1],
  ] as const)('how %s, place %s, time %s, bye %s: all targets taught; nakajima +1; no flags', (how, place, time, bye) => {
    for (const q of quests) {
      const r = play(q, how, place, time, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ nakajima: 1 })
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: leaving the pot in the corridor; c_place_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_place').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('廊下')
    const again = choiceOf(q, 'c_place_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_how', 'c_time', 'c_bye']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('蓮くん says お姉ちゃん to female players and お兄ちゃん to male players', () => {
    PROFILES.forEach((p, i) => {
      const q = quests[i]!
      const word = p.startsWith('m') ? 'お兄ちゃん' : 'お姉ちゃん'
      const other = p.startsWith('m') ? 'お姉ちゃん' : 'お兄ちゃん'
      for (const id of ['ren_hi', 'ren_half']) {
        expect(textOf(q, id), `${p} ${id}`).toContain(word)
        expect(textOf(q, id), `${p} ${id}`).not.toContain(other)
      }
    })
  })

  it('the pot is from the 保育園, by ３０４; 藤井さん\'s note is remembered', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('３０４')
    expect(textOf(q, 'nakajima_hi')).toContain('保育園')
    expect(textOf(q, 'n_fujii')).toContain('ミニトマトは朝たっぷり')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ni-wo-yaru': ['ren_red', 'nakajima_water', 'ren_yaru'],
      'g-ba-ii-desuka': ['ren_how', 'nakajima_time'],
      'g-wa-dou-deshou-ka': ['nakajima_place'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day239.yaml: the home slot is at 夕方, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day239.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day239-ren-tomato', location: 'home', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
