// Scripted playthrough of the real day128-new-hire-mistake quest (content/quests/day128/new-hire-mistake.yaml).
// Day 128, 夕方 at the office (Tue 6 Apr, all profiles): 藤井さん pushed to the main branch; asking why she didn't
// check is the slip; 高橋さん's revert; the player's December story or 鈴木さん's; Vても始まらない target; fujii +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day128/new-hire-mistake.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 128,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const minimums = (id: string) =>
  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe(id)
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

const play = (react: number, pick: number, story: number, advice: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'fujii_confess', 'fujii_alone'])
  r.choose(react)
  if (react === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(pick)
  }
  walk(r, ['calm', 'takahashi', 'revert', 'fujii_down', 'remember'])
  r.choose(story)
  walk(r, [...(story === 0 ? ['own_story'] : []), 'suzuki_story'])
  r.choose(advice)
  walk(r, ['fujii_promise', 'takahashi_fix', 'bucho', 'fujii_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day128-new-hire-mistake playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 0, 1, 1],
    [2, 0, 0, 1],
    [2, 1, 1, 0],
  ] as const)('react %i, pick %i, story %i, advice %i: target taught, fujii +1', (react, pick, story, advice) => {
    const r = play(react, pick, story, advice)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ fujii: 1 })
    for (const g of ['g-temo-hajimaranai', 'g-you-to-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: asking why she did not check gets a note, then only the two calm replies', () => {
    const opts = choiceOf(quest, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('どうして')
    expect(choiceOf(quest, 'react_again').options).toHaveLength(2)
  })

  it('male players say 僕 in their own story', () => {
    expect(choiceOf(male, 'story').options[0]?.text.raw).toContain('僕なんか')
    expect(choiceOf(quest, 'story').options[0]?.text.raw).toContain('私なんか')
  })

  it('canon facts and target lines', () => {
    expect(lineOf('calm').text.raw).toContain('今さら謝っても始まらない。まず、直そう')
    expect(lineOf('suzuki_story').text.raw).toContain('落ち込んでも始まらない')
    expect(lineOf('suzuki_story').text.raw).toContain('手順書のページを丸ごと消し')
    expect(lineOf('fujii_promise').text.raw).toContain('悩んでいても、始まらなかった')
    expect(lineOf('fujii_confess').text.raw).toContain('メインブランチにプッシュ')
    expect(lineOf('takahashi').text.raw).toContain('ほんま')
    expect(lineOf('remember').text.raw).toContain('十二月')
  })

  minimums('day128-new-hire-mistake')
})
