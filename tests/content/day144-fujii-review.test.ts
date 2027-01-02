// Scripted playthrough of the real day144-fujii-review quest (content/quests/day144/fujii-review.yaml).
// Day 144, 昼 at the office (Thu 22 Apr; all profiles): 藤井さん's first code review of the player's waiting-list mail
// code: she ran it on staging (試してはいけない), found a mail going to a customer who had left the list (入れてみたら…
// 届いていた) and a missing empty-list test (動かしてみたら、エラーが出た); brushing her off is the slip; typed permission
// for her comment (どうぞ／書いてもいいですよ). Targets g-tewa-ikenai, g-tara-ta, g-nakanaka-zehi on every path. No flags.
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
const fresh = (): StoryState => ({
  day: 144,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day144/fujii-review.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const TARGETS = ['g-tewa-ikenai', 'g-tara-ta', 'g-nakanaka-zehi']
const finish = (r: QuestRunner, fix: number) => {
  expect(nodeOf(r)).toBe('f_comment')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('だめです')).toEqual({ correct: false })
  expect(r.submit(fix === 0 ? 'どうぞ' : 'はい、書いてもいいですよ')).toEqual({ correct: true })
  walk(r, ['f_write', 'f_empty', 'try', 't_pass'])
  r.choose(fix)
  walk(r, ['t_good', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of [...TARGETS, 'g-te-naide']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day144-fujii-review playthrough', () => {
  it.each([0, 1])('react %i → the end; no flags; all three targets taught', (pick) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'f_come', 'f_rule', 'f_found', 'look'])
    r.choose(pick)
    walk(r, ['f_relief'])
    finish(r, pick)
  })

  it('slip: brushing off the finding gets a note and 藤井さん shrinks, then only the two thanks', () => {
    const opts = choiceOf(quest, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('大丈夫ですよ')
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'f_come', 'f_rule', 'f_found', 'look'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    expect(choiceOf(quest, 'react_again').options).toHaveLength(2)
    r.choose(1)
    walk(r, ['f_relief'])
    finish(r, 0)
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 'f_rule').text.raw).toContain('本番のデータで試してはいけない')
    const c = quest.nodes.f_comment
    if (c?.type !== 'input') throw new Error('f_comment is not an input')
    expect(c.text.raw).toContain('書いてもいいですか')
    expect(lineOf(quest, 'f_found').text.raw).toContain('入れてみたら')
    expect(lineOf(quest, 'look').text.raw).toContain('見てみたら、本当だった')
    expect(lineOf(quest, 'try').text.raw).toContain('動かしてみたら、赤いエラーが出た')
    expect(lineOf(quest, 'f_relief').text.raw).toContain('なかなか決められなくて')
    expect(lineOf(quest, 't_good').text.raw).toContain('ぜひ見てあげてください')
    expect(lineOf(quest, 'f_bye').text.raw).toContain('ぜひ、もう一度見させてください')
    expect(lineOf(quest, 't_pass').text.raw).toContain('未来の自分は他人')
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

  it('day144.yaml: office 昼 first, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day144.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day144-fujii-review', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
