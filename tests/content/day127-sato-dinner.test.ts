// Scripted playthrough of the real day127-sato-dinner quest (content/quests/day127/sato-dinner.yaml).
// Day 127, 夜 at 佐藤さん's (Mon 5 Apr, all profiles): dinner with 藤井さん and 美和さん; telling 藤井さん's April Fool
// scare is the slip; typed: seconds (yes → more, no → enough); Vようとする target, と言ってもいい review; fujii +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day127/sato-dinner.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 127,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  await compileFixture(SRC, 'm-f') // the male profile still compiles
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

const play = (work: number, pick: number, answer: string, via: 'more' | 'enough') => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'fujii_door', 'sato_welcome', 'miwa_hi', 'table', 'sato_nine', 'fujii_pot', 'miwa_pot', 'sato_pot', 'sato_ask'])
  r.choose(work)
  if (work === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['work_slip'])
    expect(nodeOf(r)).toBe('work_again')
    r.choose(pick)
  }
  walk(r, ['fujii_work', 'sato_family'])
  expect(nodeOf(r)).toBe('seconds')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('大丈夫です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [via, 'sato_onigiri', 'wash', 'sato_stop', 'fujii_mother', 'miwa_leave', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day127-sato-dinner playthrough', () => {
  it.each([
    [0, 0, 'いただきます', 'more'],
    [1, 0, '少しだけお願いします', 'more'],
    [2, 0, 'もうおなかいっぱいです', 'enough'],
    [2, 1, 'ありがとうございます。十分いただきました', 'enough'],
  ] as const)('work %i, pick %i, typed %s: targets taught, fujii +1', (work, pick, answer, via) => {
    const r = play(work, pick, answer, via)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ fujii: 1 })
    for (const g of ['g-you-to-suru', 'g-to-ittemo-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: the April Fool story gets a note, then only the two kind replies', () => {
    const opts = choiceOf(quest, 'work').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('エイプリルフール')
    expect(choiceOf(quest, 'work_again').options).toHaveLength(2)
  })

  it('canon facts and target lines', () => {
    expect(lineOf('fujii_pot').text.raw).toContain('自分で料理しようとしたんですけど、まだ鍋がなくて')
    expect(lineOf('wash').text.raw).toContain('藤井さんが皿を洗おうとすると、佐藤さんが止めた')
    expect(lineOf('miwa_leave').text.raw).toContain('美和さんが帰ろうとした時、窓の外で、雨が降ってきた')
    expect(lineOf('sato_family').text.raw).toContain('家族と言ってもいい')
    expect(lineOf('sato_pot').text.raw).toContain('お互い様')
    expect(lineOf('sato_nine').text.raw).toContain('九時までに')
    expect(lineOf('sato_onigiri').text.raw).toContain('おにぎり')
  })

  minimums('day127-sato-dinner')
})
