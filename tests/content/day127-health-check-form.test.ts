// Scripted playthrough of the real day127-health-check-form quest (content/quests/day127/health-check-form.yaml).
// Day 127, 昼 at the office (Mon 5 Apr, all profiles): tomorrow's health check notice and the 問診票; typed: until when
// to eat (九時); telling 鈴木さん to fudge ④ is the slip; typed: walking (ようにしています); がち target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day127/health-check-form.yaml', 'utf8')
let quest: CompiledQuest
let male: CompiledQuest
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

const play = (mine: number, honest: number, pick: number, fast: string, ex: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'nakamura_hand', 'notice', 'nakamura_fast', 'fujii_q'])
  expect(nodeOf(r)).toBe('fast_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('八時半です')).toEqual({ correct: false })
  expect(r.submit(fast)).toEqual({ correct: true })
  walk(r, ['fujii_dinner', 'form', 'form_think'])
  r.choose(mine)
  walk(r, ['suzuki_skip', 'fujii_veg', 'suzuki_cheat'])
  r.choose(honest)
  if (honest === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['honest_slip'])
    expect(nodeOf(r)).toBe('honest_again')
    r.choose(pick)
  }
  walk(r, ['honest_ok', 'walk_think', 'suzuki_ex'])
  expect(nodeOf(r)).toBe('ex_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('ジムに行っています')).toEqual({ correct: false })
  expect(r.submit(ex)).toEqual({ correct: true })
  walk(r, ['suzuki_wow', 'nakamura_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day127-health-check-form playthrough', () => {
  it.each([
    [0, 0, 0, '九時までです', '毎日歩くようにしています'],
    [1, 1, 0, '夜九時までに食べ終わってください', '階段を使うようにしています'],
    [0, 2, 0, '九時以降は何も食べないでください', '毎日駅まで歩いています'],
    [1, 2, 1, '9時まで', 'なるべく歩くようにしています'],
  ] as const)('mine %i, honest %i, pick %i: targets taught, no flags', (mine, honest, pick, fast, ex) => {
    const r = play(mine, honest, pick, fast, ex)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-gachi', 'g-you-ni-shite-iru', 'g-naide-kudasai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: telling him nobody would know gets a note, then only the two honest replies', () => {
    const opts = choiceOf(quest, 'honest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('誰にも分からない')
    expect(choiceOf(quest, 'honest_again').options).toHaveLength(2)
  })

  it('male players say 僕 to 鈴木さん', () => {
    expect(choiceOf(male, 'honest').options[1]?.text.raw).toContain('僕も')
    expect(choiceOf(male, 'honest_again').options[1]?.text.raw).toContain('僕も')
    expect(choiceOf(quest, 'honest').options[1]?.text.raw).toContain('私も')
  })

  it('canon facts and target lines', () => {
    expect(lineOf('notice').text.raw).toContain('四月六日（火）　午前八時半から')
    expect(lineOf('notice').text.raw).toContain('前日の夜九時以降は、何も食べないでください')
    expect(lineOf('form').text.raw).toContain('運動不足になりがちですか')
    expect(lineOf('form').text.raw).toContain('野菜が不足しがちですか')
    expect(lineOf('suzuki_skip').text.raw).toContain('僕は朝ご飯を抜きがちで')
    expect(lineOf('fujii_veg').text.raw).toContain('野菜が不足しがち')
    expect(lineOf('fujii_dinner').text.raw).toContain('七時から')
    expect(lineOf('suzuki_wow').text.raw).toContain('ようにしている')
  })

  minimums('day127-health-check-form')
})
