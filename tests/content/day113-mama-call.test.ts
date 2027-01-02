// Scripted playthrough of the real day113-mama-call quest (content/quests/day113/mama-call.yaml).
// Day 113, 昼 at home (Mon 22 Mar, 振替休日; all profiles): 母 about the wedding day (by car, 母 drives; leave at 十時),
// arriving at 十一時 sharp is the slip; typed: not bought yet, looking today; what to wear (variants by player gender);
// the お守り (reads omamori_sakura). くて／で review on every path. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day113/mama-call.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 113,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  male = await compileFixture(SRC, 'm-f')
}, 60000)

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
const start = (q: CompiledQuest, id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day113-mama-call playthrough', () => {
  it.each([
    [0, 'まだ。今日見に行く', { omamori_sakura: false }, 'oma_one'],
    [1, '今日の夕方、駅ビルに見に行く', { omamori_sakura: true }, 'oma_both'],
    [0, 'まだ買っていない', {}, 'oma_one'],
  ] as const)('pick %i, typed %s; no flags set, くて／で taught', (pick, typed, flags, oma) => {
    for (const q of [quest, male]) {
      const r = new QuestRunner(q, fresh({ ...flags }))
      walk(r, ['ring'])
      r.choose(pick)
      walk(r, ['mama_open', 'mama_car', 'mama_near'])
      r.choose(pick)
      walk(r, ['mama_train', 'mama_time'])
      r.choose(pick)
      walk(r, ['mama_time_ok', 'mama_wear'])
      expect(nodeOf(r)).toBe('wear_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('もう買った')).toEqual({ correct: false })
      expect(r.submit(typed)).toEqual({ correct: true })
      walk(r, ['mama_white', 'mama_shoes'])
      r.choose(pick)
      walk(r, ['mama_photo', 'mama_omamori', oma, 'mama_keep'])
      r.choose(pick)
      walk(r, ['mama_bye', 'after'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({ ...flags })
      expect(r.state.taughtToday).toContain('grammar:g-kute-de')
    }
  })

  it('slip: arriving at eleven sharp gets a note, then only the two early options', () => {
    for (const q of [quest, male]) {
      const opts = choiceOf(q, 'arrive').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('十一時ちょうど')
      const r = start(q, 'arrive')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['arrive_slip'])
      expect(nodeOf(r)).toBe('arrive_again')
      expect(choiceOf(q, 'arrive_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'arrive_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('mama_time_ok')
      }
    }
  })

  it('canon and gendered advice in the text', () => {
    expect(lineOf(quest, 'mama_car').text.raw).toContain('運転はお母さん')
    expect(lineOf(quest, 'mama_near').text.raw).toContain('近くて便利')
    expect(lineOf(quest, 'mama_time_ok').text.raw).toContain('十時に家を出ましょう')
    expect(lineOf(quest, 'mama_white').text.raw).toMatch(/花嫁さんの色で.*暗くて/)
    expect(lineOf(quest, 'mama_shoes').text.raw).toContain('低くて、歩きやすい')
    expect(lineOf(male, 'mama_white').text.raw).toContain('明るくて上品な色')
    expect(lineOf(male, 'mama_shoes').text.raw).toContain('シャツは白で')
    expect(lineOf(quest, 'oma_both').text.raw).toContain('鈴')
    expect(lineOf(quest, 'mama_keep').text.raw).toContain('結婚式で帰ってくる時まで')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day113.yaml: home 昼, first slot, before the dress and the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day113.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day113-mama-call', location: 'home', time: '昼' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
