// Scripted playthrough of the real day192-fujii-key quest (content/quests/day192/fujii-key.yaml) with QuestRunner.
// Day 192, 夜 at home (Wed 9 June; all profiles): 藤井さん can't find her room key in the rain; typed: みどり管理's
// number is on the entrance's 掲示板; the key turns up in her raincoat's inside pocket. Laughing at her is the slip.
// Targets g-arimashita-hakken, g-basho-desu (and g-gimonshi-ka repeated) on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day192/fujii-key.yaml', 'utf8')
const TARGETS = ['g-arimashita-hakken', 'g-basho-desu', 'g-gimonshi-ka']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 192,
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

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', a: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'notice', 'bell', 'fujii_lost'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['corridor', 'bag', 'fujii_bike'])
  r.choose(a)
  walk(r, ['fujii_spare'])
  expect(nodeOf(r)).toBe('number_q')
  for (const wrong of ['部屋です', 'わかりません']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_board', 'jingle', 'fujii_found', 'fujii_why', 'yamaguchi_door', 'fujii_report', 'yamaguchi_bell'])
  r.choose(a)
  walk(r, ['fujii_decide', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day192-fujii-key playthrough', () => {
  it.each([
    [0, 0, '入り口の掲示板です'],
    [1, 1, '掲示板に書いてありました'],
    ['slip', 0, '番号は入り口の掲示板です'],
    ['slip', 1, '一階の掲示板'],
  ] as const)('react %s, choices %s, typed %s: all targets taught, no flags', (react, a, typed) => {
    for (const q of quests) {
      const r = play(q, react, a, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-arimashita-hakken': ['fujii_bike', 'fujii_found', 'fujii_report'],
      'g-basho-desu': ['fujii_spare', 'fujii_board', 'fujii_report', 'fujii_decide'],
      'g-gimonshi-ka': ['fujii_lost', 'yamaguchi_bell'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('slip: laughing at her gets a note, then only the two apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
