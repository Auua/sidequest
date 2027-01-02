// Scripted playthrough of the real day110-farewell-others quest (content/quests/day110/farewell-others.yaml).
// Day 110, 夕方 at the office (Fri 19 Mar; all profiles): the April schedule goes to 部長 (お送りします), 総務's 西村さん
// says goodbye before moving to the 本社 (saying you'd like to go too is the slip), typed "please drop in"
// (お待ちしています), 中村さん guesses 高橋さん is kind (んじゃない？; typed reply, "we won't know till we meet" branches).
// んじゃない？ is taught on every path for every profile (ruling 6). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day110/farewell-others.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 110,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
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
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (q: CompiledQuest, pick: number, visit: string, guess: string, fair: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail', 'buchou_ok', 'nishimura_come', 'nishimura_hello'])
  r.choose(pick)
  walk(r, ['nishimura_gift', 'nishimura_drop'])
  expect(nodeOf(r)).toBe('visit_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(visit)).toEqual({ correct: true })
  walk(r, ['nishimura_bye', 'nakamura_sales', 'nakamura_takahashi'])
  expect(nodeOf(r)).toBe('guess_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(guess)).toEqual({ correct: true })
  walk(r, fair ? ['nakamura_fair', 'nakamura_kokorozuyoi', 'six', 'close'] : ['nakamura_kokorozuyoi', 'six', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day110-farewell-others playthrough', () => {
  it.each([
    [0, 'お待ちしています', '優しい人なんじゃないですか', false],
    [1, 'ぜひ寄ってください', 'そう思います', false],
    [0, 'その時は、お待ちしております', '会ってみないとわかりません', true],
  ])('greet %i, visit %s, guess %s; no flags; んじゃない？, お〜する, たら taught', (pick, visit, guess, fair) => {
    for (const q of [quest, other]) {
      const r = play(q, pick, visit, guess, fair)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-n-ja-nai', 'g-o-suru', 'g-tara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: wanting to go to the 本社 too gets a note, 部長 answers (たら), then only the two thanks', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'greet').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('本社に行ってみたい')
      const r = start(q, 'greet')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['greet_slip'])
      expect(nodeOf(r)).toBe('greet_again')
      expect(choiceOf(q, 'greet_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'greet_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('nishimura_gift')
      }
    }
  })

  it('んじゃない？ and the facts of the scene are in the text', () => {
    expect(lineOf(other, 'nakamura_takahashi').text.raw).toContain('優しい人なんじゃない？')
    expect(lineOf(other, 'nakamura_kokorozuyoi').text.raw).toContain('心強いんじゃない？')
    expect(lineOf(other, 'nishimura_hello').text.raw).toContain('本社に異動')
    expect(lineOf(other, 'mail').text.raw).toContain('四月の予定表をお送りします')
  })

  it('f-m: tomorrow with ハルト; other profiles: alone, no partner anywhere', async () => {
    expect(lineOf(quest, 'close').text.raw).toContain('ハルトと')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'close').text.raw).toContain('一人で')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day110-farewell-others')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day110.yaml: office 夕方 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day110.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day110-farewell-others', location: 'office', time: '夕方' })
  })
})
