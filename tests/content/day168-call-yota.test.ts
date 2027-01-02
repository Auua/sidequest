// Scripted playthrough of the real day168-call-yota quest (content/quests/day168/call-yota.yaml).
// Day 168, 夜 at home (Sun 16 May; all profiles): 陽太くん's video call on 健太さん's phone about his first 定期テスト
// (from 27 May), English words, football paused, the 学業 お守り; the parents' lecture is the slip; a typed cheer.
// f-m: he asks about ハルト's shooting promise; others: the summer holidays. Review 数量＋も, Nでも. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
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
  day: 168,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day168/call-yota.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

const play = (p: Profile, k: number, advice: number, cheer: string, again = 0) => {
  const r = new QuestRunner(quests[p], fresh())
  walk(r, ['open', 'yota_hi', 'yota_test'])
  r.choose(k)
  walk(r, ['yota_eigo'])
  r.choose(advice)
  if (advice === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['yota_soccer', 'yota_omamori'])
  r.choose(k)
  walk(r, ['kenta', 'yota_summer'])
  r.choose(k)
  walk(r, ['yota_yay'])
  expect(nodeOf(r)).toBe('cheer_q')
  expect(r.submit('うん')).toEqual({ correct: false })
  expect(r.submit('おやすみ')).toEqual({ correct: false })
  expect(r.submit(cheer)).toEqual({ correct: true })
  walk(r, ['yota_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  for (const g of ['g-ryou-mo', 'g-demo-rei']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day168-call-yota playthrough', () => {
  const cheers = ['テスト、がんばってね', '応援してるよ']
  for (const p of ALL_PROFILES)
    for (const k of [0, 1])
      it(`${p}: fine picks ${k}; typed ${cheers[k]}; no flags`, () => {
        play(p, k, k, cheers[k]!)
      })

  for (const again of [0, 1])
    it(`slip: the parents' lecture gets a note and a pout, then two apologies (again ${again})`, () => {
      const opts = choiceOf(quests['f-m'], 'advice').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('勉強しなきゃだめ')
      expect(choiceOf(quests['f-m'], 'again').options).toHaveLength(2)
      play('m-f', 0, 2, 'がんばって', again)
    })

  it('{player}ちゃん／くん by player gender; ハルト only in f-m', () => {
    for (const p of ALL_PROFILES) {
      const q = quests[p]
      const suffix = p.startsWith('f') ? 'ちゃん' : 'くん'
      expect(lineOf(q, 'yota_hi').text.raw).toContain(`{player}${suffix}`)
      expect(lineOf(q, 'yota_bye').text.raw).toContain(`{player}${suffix}`)
      if (p === 'f-m') {
        expect(lineOf(q, 'yota_summer').text.raw).toContain('シュート')
        expect(choiceOf(q, 'summer_c').options[0]?.text.raw).toContain('教えてもらおう')
      } else {
        expect(lineOf(q, 'yota_summer').text.raw).toContain('夏休み')
        for (const n of Object.values(q.nodes)) {
          if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
          if (n.type === 'choice') for (const o of n.options) expect(o.text.raw, p).not.toMatch(/ハルト|ユイ/)
        }
      }
    }
  })

  it('review points on nodes every profile sees, with no variants; canon facts', () => {
    const src = parseQuestYaml(SRC)
    for (const [id, g, phrase] of [
      ['yota_eigo', 'g-ryou-mo', '二十個も'],
      ['kenta', 'g-demo-rei', '焼き肉でも'],
    ] as const) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of ALL_PROFILES) {
        expect(lineOf(quests[p], id).teachIds).toContain(`grammar:${g}`)
        expect(lineOf(quests[p], id).text.raw).toContain(phrase)
      }
    }
    const q = quests['f-f']
    expect(lineOf(q, 'yota_test').text.raw).toContain('二十七日から')
    expect(lineOf(q, 'yota_omamori').text.raw).toContain('学業のお守り')
    expect(lineOf(q, 'close').text.raw).toContain('五月二十七日')
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-m'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day168.yaml: laundry 昼, then the call at home 夜, then review', () => {
    const day = parseDayYaml(readFileSync('content/days/day168.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day168-laundry' })
    expect(day.slots[1]).toEqual({ quest: 'day168-call-yota', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
