// Scripted playthrough of the real day116-yozakura quest (content/quests/day116/yozakura.yaml) with QuestRunner.
// Day 116, 夜 at 中央公園 (Thu 25 Mar, all profiles): the first night of the ちょうちん; f-m with ハルト (今日は下見), the
// other profiles with 美和さん; the slip (stepping over the rope round the roots); まるで～ようだ review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day116/yozakura.yaml', 'utf8')
const quests = new Map<Profile, CompiledQuest>()
const fresh = (): StoryState => ({
  day: 116,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests.set(p, await compileFixture(SRC, p))
}, 60000)

const q = (p: Profile): CompiledQuest => {
  const r = quests.get(p)
  if (!r) throw new Error(p)
  return r
}
const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (p: Profile, id: string) => {
  const n = q(p).nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (p: Profile, id: string) => {
  const n = q(p).nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (p: Profile, photo: number) => {
  const r = new QuestRunner(q(p), fresh())
  walk(r, ['open', 'entrance', 'greet', 'board', 'trees', 'talk_bloom', 'dream', 'talk_more'])
  r.choose(photo)
  walk(r, ['photo_ok', 'staff', 'staff_mankai', 'drinks', 'talk_end', 'walk_home', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day116-yozakura playthrough', () => {
  it.each(ALL_PROFILES.flatMap((p) => [0, 1].map((i) => [p, i] as const)))('%s, photo option %i: まるで taught; no flags', (p, i) => {
    const r = play(p, i)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-maru-de')
  })

  it.each([...ALL_PROFILES])('%s: slip over the rope gets a note, the sign, then only the two hands-off options', (p) => {
    expect(choiceOf(p, 'photo').options.filter((o) => o.etiquette).length).toBe(1)
    const r = new QuestRunner({ ...q(p), start: 'photo' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip', 'sign'])
    const again = choiceOf(p, 'photo_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('またいで'))).toBe(false)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...q(p), start: 'photo_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('photo_ok')
    }
  })

  it('f-m walks with ハルト: a scouting trip, not their 花見', () => {
    expect(lineOf('f-m', 'open').text.raw).toContain('ハルト')
    for (const id of ['greet', 'talk_bloom', 'talk_more', 'photo_slip', 'talk_end']) expect(lineOf('f-m', id).speaker).toBe('partner')
    expect(lineOf('f-m', 'talk_bloom').text.raw).toContain('今日は下見な')
    expect(lineOf('f-m', 'talk_bloom').text.raw).toContain('三日か四日')
    expect(lineOf('f-m', 'walk_home').text.raw).toContain('ハルトとは、駅の改札で別れた')
    for (const id of ['open', 'greet', 'talk_more', 'talk_end', 'walk_home']) expect(lineOf('f-m', id).text.raw).not.toContain('美和')
  })

  it.each(['f-f', 'm-f', 'm-m'] as const)('%s walks with 美和さん; no partner lines', (p) => {
    expect(lineOf(p, 'open').text.raw).toContain('美和さん')
    for (const id of ['greet', 'talk_bloom', 'talk_more', 'photo_slip', 'talk_end']) expect(lineOf(p, id).speaker).toBe('sato-musume')
    for (const n of Object.values(q(p).nodes)) {
      if (n.type === 'line' || n.type === 'choice') {
        expect(n.speaker).not.toBe('partner')
        expect(n.type === 'line' ? n.text.raw : '').not.toContain('ハルト')
      }
    }
    expect(lineOf(p, 'walk_home').text.raw).toContain('美和さんとは')
  })

  it('canon facts and target lines', () => {
    for (const p of ALL_PROFILES) {
      expect(lineOf(p, 'trees').text.raw).toContain('一、二分咲き')
      expect(lineOf(p, 'dream').text.raw).toContain('まるで夢の中にいるようだ')
      expect(lineOf(p, 'drinks').text.raw).toContain('まるでカイロみたいだ')
      expect(lineOf(p, 'board').text.raw).toContain('夜十時まで')
      expect(lineOf(p, 'sign').text.raw).toContain('ロープの中に入らないでください')
    }
  })

  it('compiles for every profile and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const nodes = Object.values(q(p).nodes)
      expect(q(p).id).toBe('day116-yozakura')
      expect(nodes.length).toBeGreaterThanOrEqual(12)
      expect(nodes.length).toBeLessThanOrEqual(30)
      for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    }
  })
})
