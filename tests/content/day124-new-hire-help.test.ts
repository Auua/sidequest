// Scripted playthrough of the real day124-new-hire-help quest (content/quests/day124/new-hire-help.yaml) with QuestRunner.
// Day 124, 朝 at the office (Fri 2 Apr, all profiles): tools on 藤井さん's laptop (Git, the editor, the VPN); taking her
// keyboard is the slip; 高橋さん sends the VPN file; typed: when the two leave for the spot (三時); にとって and
// Vないことはない (targets), てあげる／てもらう review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day124/new-hire-help.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 124,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (help: number, pick: number, answer: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'fujii_hi', 'first_pc', 'fujii_nervous', 'suzuki_ask', 'fujii_can'])
  r.choose(help)
  if (help === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['help_slip'])
    expect(nodeOf(r)).toBe('help_again')
    r.choose(pick)
  }
  walk(r, ['help_ok', 'git', 'fujii_git', 'suzuki_editor', 'vpn'])
  r.choose(pick)
  walk(r, ['takahashi', 'taka_send', 'fujii_thanks', 'suzuki_time', 'hurry', 'fujii_q'])
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('四時です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['fujii_after', 'learn', 'tests_pass', 'fujii_end', 'suzuki_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day124-new-hire-help playthrough', () => {
  it.each([
    [0, 0, '三時です'],
    [1, 1, '三時に出ます'],
    [2, 0, '今日は三時から場所取りです'],
    [2, 1, '三時'],
  ] as const)('help %i, pick %i, typed %s: targets taught, no flags', (help, pick, answer) => {
    const r = play(help, pick, answer)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-ni-totte', 'g-nai-koto-wa-nai', 'g-te-ageru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: taking her keyboard gets a note, then only the two helpful replies', () => {
    const opts = choiceOf('help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('貸して')
    expect(choiceOf('help_again').options).toHaveLength(2)
  })

  it('canon facts and target lines', () => {
    expect(lineOf('first_pc').text.raw).toContain('藤井さんにとって、初めての会社のパソコン')
    expect(lineOf('learn').text.raw).toContain('私にとっても、教えるのは勉強になる')
    expect(lineOf('fujii_can').text.raw).toContain('できないことはないですけど')
    expect(lineOf('fujii_git').text.raw).toContain('分からないことはない')
    expect(lineOf('hurry').text.raw).toContain('間に合わないことはない')
    expect(lineOf('takahashi').text.raw).toContain('ほんま')
    expect(lineOf('suzuki_time').text.raw).toContain('十時の朝会')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day124-new-hire-help')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
