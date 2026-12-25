// Scripted playthrough of the real day125-sato quest (content/quests/day125/sato.yaml).
// Day 125, 夜 at home (Sat 3 Apr, the storm; all profiles): 佐藤さん checks on the player, offers 藤井さん a meal
// (お互い様); telling 藤井さん's personal details is the slip; Nの中で～がいちばん review. No flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 125,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day125/sato.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
}, 60000)

describe('day125-sato playthrough', () => {
  it.each([
    [0, ['sato_206']],
    [1, ['hanger', 'sato_206']],
  ] as const)('balcony %i; sato +1, no flags, いちばん reviewed', (pick, after) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'sato_hi'])
      r.choose(pick)
      walk(r, [...after])
      r.choose(pick)
      walk(r, ['sato_offer'])
      r.choose(pick)
      walk(r, ['sato_petals', 'sato_ichiban'])
      r.choose(pick)
      walk(r, ['sato_husband', 'sato_miwa', 'sato_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-ichiban')
    }
  })

  it('slip: passing on her personal details gets a note, then only the two kind answers', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'what_like').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('一人暮らし')
      const r = new QuestRunner({ ...q, start: 'what_like' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['sato_slip'])
      expect(nodeOf(r)).toBe('what_again')
      expect(choiceOf(q, 'what_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = new QuestRunner({ ...q, start: 'what_again' }, fresh())
        s.choose(i)
        expect(nodeOf(s)).toBe('sato_offer')
      }
    }
  })

  it('review grammar and canon in the text', () => {
    expect(lineOf(other, 'sato_ichiban').text.raw).toContain('この町の桜の中で、どこがいちばん好き')
    expect(lineOf(other, 'sato_husband').text.raw).toContain('一年の中で、あの季節がいちばん好きだった')
    expect(lineOf(other, 'sato_offer').text.raw).toContain('お互い様')
    expect(lineOf(other, 'sato_miwa').text.raw).toContain('木曜日に美和と')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day125.yaml: home 夜 before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day125.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day125-sato', location: 'home', time: '夜' })
    expect(day.slots[3]).toMatchObject({ review: true })
  })
})
