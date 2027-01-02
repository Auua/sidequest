// Scripted playthrough of the real day149-showroom quest (content/quests/day149/showroom.yaml).
// Day 149, 昼 at 大川商事's showroom (Tue 27 Apr; station away slot, all profiles): the meeting with 松田さん and 井上さん
// (the 受付); 井上さん's notebook of twelve customers (typed: 十二人); calling her phone work unnecessary is the slip;
// targets g-ba-ii (押せばいいだけ, どうすればいいでしょう, どうすればいいか) and g-nakutemo-kamawanai (登録しなくても
// かまいません, 決めなくてもかまいません) on every path. No flags.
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
  day: 149,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day149/showroom.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const TARGETS = ['g-ba-ii', 'g-nakutemo-kamawanai']
const toReact = (r: QuestRunner, count = '十二人です') => {
  walk(r, ['open', 'm_hi', 'i_hi', 'meishi', 'm_flow', 'i_note', 'note_doc'])
  expect(nodeOf(r)).toBe('count_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('三人です')).toEqual({ correct: false })
  expect(r.submit(count)).toEqual({ correct: true })
  walk(r, ['i_phone'])
}
const finish = (r: QuestRunner, sameday: number) => {
  walk(r, ['p_design', 'i_q', 'f_answer', 'i_older', 'p_answer', 'i_relief', 'i_sameday'])
  r.choose(sameday)
  walk(r, ['i_kamawanai', 'm_next', 'out', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day149-showroom playthrough', () => {
  for (const react of [0, 1])
    for (const sameday of [0, 1])
      it(`react ${react}, sameday ${sameday} → the end; both targets; no flags`, () => {
        const r = new QuestRunner(quest, fresh())
        toReact(r, react ? '十二人だよ' : '十二人です')
        r.choose(react)
        finish(r, sameday)
      })

  it('slip: "mail alone is enough" gets a note and a reply from 井上さん, then only the two acknowledgements', () => {
    const opts = choiceOf(quest, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('メールだけで十分')
    const r = new QuestRunner(quest, fresh())
    toReact(r)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    expect(choiceOf(quest, 'react_again').options).toHaveLength(2)
    r.choose(1)
    finish(r, 0)
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 'f_answer').text.raw).toContain('押せばいいだけです')
    expect(lineOf(quest, 'i_older').text.raw).toContain('どうすればいいでしょう')
    expect(lineOf(quest, 'm_next').text.raw).toContain('どうすればいいか')
    expect(lineOf(quest, 'p_answer').text.raw).toContain('登録しなくてもかまいません')
    expect(lineOf(quest, 'i_kamawanai').text.raw).toContain('今日決めなくてもかまいません')
    expect(lineOf(quest, 'i_note').text.raw).toContain('今は、十二人です')
    expect(lineOf(quest, 'm_flow').text.raw).toContain('前の日の午後五時まで')
  })

  it('compiles for every profile, no variants, no partner, meets the authoring minimums', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day149.yaml: the showroom at the station 昼 first; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day149.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day149-showroom', location: 'station', away: 'showroom', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
