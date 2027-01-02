// Scripted playthrough of the real day201-good-luck quest (content/quests/day201/good-luck.yaml) with QuestRunner.
// Day 201, 夕方 at the office (Fri 18 June; all profiles): the eve of 鈴木さん's exam; typed: it starts at 十時;
// 中村さん's キットカット (きっと勝つ) with messages on the box, 高橋さん's トンカツ; writing that everyone expects him to
// pass is the slip; 部長 sends him home before six. Targets g-to-ittemo, g-nai-koto-wa-nai, g-desho-daro on
// all-profile nodes with no variants. No flags; no one says 落ちる／すべる.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day201/good-luck.yaml', 'utf8')
const TARGETS = ['g-to-ittemo', 'g-nai-koto-wa-nai', 'g-desho-daro']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 201,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, msg: 0 | 1 | 'slip', again: 0 | 1, take: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'calendar'])
  expect(nodeOf(r)).toBe('buchou_time')
  for (const wrong of ['九時からです', '十時半からです', '十一時です']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['buchou_sleep', 'suzuki_book', 'suzuki_sec', 'buchou_ok', 'nakamura_kitkat', 'nakamura_omamori', 'n_box'])
  walk(r, ['fujii_msg', 'takahashi_way', 'nakamura_pen'])
  expect(nodeOf(r)).toBe('c_msg')
  if (msg === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_msg_again')
    r.choose(again)
  } else r.choose(msg)
  walk(r, ['suzuki_thanks', 'buchou_home', 'buchou_rest', 'suzuki_mail'])
  expect(nodeOf(r)).toBe('c_take')
  r.choose(take)
  walk(r, ['suzuki_alarm', 'takahashi_beer', 'suzuki_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day201-good-luck playthrough', () => {
  it.each([
    [0, 0, 0, '十時からです'],
    [1, 0, 1, '明日の十時からです'],
    ['slip', 0, 0, '10時です'],
    ['slip', 1, 1, '試験は十時からだと思います'],
  ] as const)('message %s, again %s, take %s, typed %s: all targets taught, no flags', (msg, again, take, typed) => {
    for (const q of quests) {
      const r = play(q, msg, again, take, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-ittemo': ['suzuki_book', 'nakamura_omamori', 'buchou_rest'],
      'g-nai-koto-wa-nai': ['suzuki_sec', 'buchou_ok'],
      'g-desho-daro': ['buchou_sleep', 'nakamura_kitkat', 'nakamura_pen', 'buchou_rest'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('no one says 落ちる or すべる before the exam', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    for (const w of ['落ち', 'すべ', '滑']) expect(body.includes(w), w).toBe(false)
  })

  it('slip: the pressure message gets a note, then only the two kind messages', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_msg').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_msg_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day201.yaml: good-luck is the office 夕方 slot before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day201.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day201-good-luck', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
