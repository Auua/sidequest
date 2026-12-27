// Scripted playthrough of the real day184-cool-biz quest (content/quests/day184/cool-biz.yaml) with QuestRunner.
// Day 184, 朝 at the office (Tue 1 June; all profiles): クールビズ from today; 部長 in short sleeves with no tie; telling
// him he looks tired is the slip; 部長's quiz (何が変わった); 高橋さん: who looks coolest; 鈴木さん takes his tie off.
// Targets g-ni-mieru, g-totemo-amari and g-ga-new-info on all-profile nodes, every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day184/cool-biz.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 184,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

const play = (q: CompiledQuest, react: 0 | 2 | 'slip', again: 0 | 1, quiz: 0 | 1, suzuki: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'notice', 'n_cool', 'buchou_in'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(again)
  } else r.choose(react)
  walk(r, ['n_young', 'buchou_wife', 'buchou_quiz'])
  expect(nodeOf(r)).toBe('c_quiz')
  r.choose(quiz)
  walk(r, ['buchou_answer', 't_who', 'f_who', 'buchou_easy', 'n_suzuki'])
  expect(nodeOf(r)).toBe('c_suzuki')
  r.choose(suzuki)
  walk(r, ['s_habit', 'buchou_off', 's_off', 'f_same', 't_osaka', 'buchou_water', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS = ['grammar:g-ni-mieru', 'grammar:g-totemo-amari', 'grammar:g-ga-new-info']

describe('day184-cool-biz playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [2, 0, 1, 1],
    ['slip', 0, 0, 1],
    ['slip', 1, 1, 0],
  ] as const)('react %s/%s, quiz %s, suzuki %s: all three targets taught on every profile, no flags', (react, again, quiz, suzuki) => {
    for (const q of all) {
      const r = play(q, react, again, quiz, suzuki)
      expect(r.state.flags).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    for (const q of all) {
      for (const id of ['n_young', 'buchou_wife', 't_who']) expect(teachIds(q, id), id).toContain('grammar:g-ni-mieru')
      for (const id of ['n_cool', 'buchou_easy', 'f_same']) expect(teachIds(q, id), id).toContain('grammar:g-totemo-amari')
      for (const id of ['buchou_quiz', 'buchou_answer', 't_who', 'f_who']) expect(teachIds(q, id), id).toContain('grammar:g-ga-new-info')
    }
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: "you look tired" gets a note, then only the two kind greetings', () => {
    const opts = choiceOf(all[0]!, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the notice agrees with news 184 (until September, 二十八度, no ties or jackets)', () => {
    const n = all[0]?.nodes.notice
    const raw = n && 'text' in n && n.text ? n.text.raw : ''
    expect(raw).toContain('九月三十日まで')
    expect(raw).toContain('二十八度')
    expect(raw).toContain('ネクタイ・上着は不要')
  })
})
