// Scripted playthrough of the real day160-cooking quest (content/quests/day160/cooking.yaml).
// Day 160, 夜 at home (Sat 8 May; f-f, m-f, m-m): 藤井さん cooks her mother's 油麩丼 at the player's with the 油麩 from
// 仙台; the eggs (typed: 二個, from the recipe card); seasoning before she tastes is the slip; a word for her mother
// (typed). fujii +1 on eat. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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

const SRC = readFileSync('content/quests/day160/cooking.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-m')
}, 60000)

const play = (taste: number, eat: number, egg = '二個', msg = 'とてもおいしかったです', again = 0) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'f_hi', 'f_fu', 'recipe'])
  expect(nodeOf(r)).toBe('egg_q')
  expect(r.submit('三個')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(egg)).toEqual({ correct: true })
  walk(r, ['egg_ok', 'cut', 'f_mama', 'simmer'])
  r.choose(taste)
  if (taste === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['f_taste', 'egg', 'serve'])
  r.choose(eat)
  walk(r, ['f_home'])
  expect(nodeOf(r)).toBe('msg_q')
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit(msg)).toEqual({ correct: true })
  walk(r, ['f_sent', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships.fujii).toBe(1)
  expect(r.state.taughtToday).toContain('grammar:g-adj-adverb')
}

describe('day160-cooking playthrough', () => {
  for (const k of [0, 1])
    it(`taste ${k}, eat ${k} → the end; fujii +1`, () => {
      play(k, k, k ? '二つです' : '二個', k ? 'ごちそうさまでした' : 'とてもおいしかったです')
    })

  for (const again of [0, 1])
    it(`slip: seasoning first gets a note and her answer, then only two apologies (again ${again})`, () => {
      const opts = choiceOf(quest, 'taste').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('しょうゆ')
      expect(choiceOf(quest, 'again').options).toHaveLength(2)
      play(2, 0, '卵は二個です', 'レシピをありがとうございます', again)
    })

  it('the recipe shows what the typed answer expects; canon in the text', () => {
    expect(lineOf(quest, 'recipe').style).toBe('document')
    expect(lineOf(quest, 'recipe').text.raw).toContain('卵　二個')
    expect(lineOf(quest, 'recipe').text.raw).toContain('薄く切る')
    expect(lineOf(quest, 'f_fu').text.raw).toContain('油麩というのは')
    expect(lineOf(quest, 'f_hi').text.raw).toContain('油麩丼')
  })

  it('others only, no variants, no partner; meets the authoring minimums', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ['f-f', 'm-f'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day160.yaml: ride 昼, then ハルト (f-m) and 藤井さん (others) at home 夜; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day160.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day160-bike-ride', 'day160-haruto-cooks', 'day160-cooking', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day160-cooking', location: 'home', time: '夜' })
  })
})
