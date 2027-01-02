// Scripted playthrough of the real day118-grandma quest (content/quests/day118/grandma.yaml) with QuestRunner.
// Day 118, 夜 at home (Sat 27 Mar, all profiles): おばあちゃん's first video call from her new tablet (lying flat: the
// ceiling and her chin); handing over to 父 is the slip; the wedding (she goes too, by car); めったに～ない (target).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day118/grandma.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 118,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

const play = (tell: number, pick: number, answer: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'ring', 'oba_hello', 'view'])
  r.choose(tell)
  if (tell === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tell_slip'])
    expect(nodeOf(r)).toBe('tell_again')
    r.choose(pick)
  }
  walk(r, ['oba_fix', 'view2', 'oba_tablet', 'oba_metta'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['oba_wedding', 'oba_clothes'])
  r.choose(pick)
  walk(r, ['oba_mine'])
  r.choose(pick)
  walk(r, ['oba_wind', 'sakura', 'oba_spring', 'oba_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day118-grandma playthrough', () => {
  it.each([
    [0, 0, 'うん、行くよ'],
    [1, 1, 'もちろん行きます'],
    [2, 0, 'おばあちゃんも行くの'],
    [2, 1, '出席するよ'],
  ])('tell %i, pick %i, %s: めったに taught, no flags', (tell, pick, answer) => {
    const r = play(tell, pick, answer)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-mettani-nai')
    expect(r.state.taughtToday).toContain('grammar:g-te-kuru-iku')
  })

  it('slip: asking for 父 gets a note, then only the two ways of guiding her', () => {
    const opts = choiceOf('tell').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お父さんに代わって')
    expect(choiceOf('tell_again').options).toHaveLength(2)
  })

  it('wedding_q: going goes on; asking whether she goes too branches to the same reply', () => {
    const n = inputOf('wedding_q')
    for (const a of n.accept) {
      const r = start('wedding_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('oba_wedding')
    }
    expect(n.branches?.[0]?.next).toBe('oba_wedding')
  })

  it.each(['うん', 'はい', '行かない', '行けない', 'まだわからない'])('wedding_q rejects %s', (a) => {
    expect(start('wedding_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('view').text.raw).toContain('天井')
    expect(lineOf('oba_fix').text.raw).toContain('めったに触らない')
    expect(lineOf('oba_metta').text.raw).toContain('めったに自分から電話しない')
    expect(lineOf('oba_clothes').text.raw).toContain('めったに行かない')
    expect(lineOf('oba_wedding').text.raw).toContain('お父さんとお母さんと、車で行く')
    expect(lineOf('oba_bye').text.raw).toContain('赤いボタン')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day118-grandma')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
