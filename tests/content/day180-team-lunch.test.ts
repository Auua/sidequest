// Scripted playthrough of the real day180-team-lunch quest (content/quests/day180/team-lunch.yaml) with QuestRunner.
// Day 180, 昼 at the office (Fri 28 May; all profiles): lunch at the big desk; 鈴木さん's exam on Sat 19 June 十時;
// asking what happens if he fails is the slip; the player types the date for 中村さん's calendar (a bare 土曜日 → b_sat);
// 高橋さん's 梅田 underground story. Target g-kamoshiremasen on all-profile nodes with no variants, on every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day180/team-lunch.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 180,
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

const play = (q: CompiledQuest, react: 0 | 1, worry: 0 | 2 | 'slip', again: 0 | 1, answer: string, sat: boolean, story: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_rain', 'f_early', 'lunch', 's_news'])
  expect(nodeOf(r)).toBe('c_react')
  r.choose(react)
  walk(r, ['s_place', 't_good', 's_worry'])
  expect(nodeOf(r)).toBe('c_worry')
  if (worry === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['s_slip', 'n_slip'])
    expect(nodeOf(r)).toBe('c_worry_again')
    r.choose(again)
  } else r.choose(worry)
  walk(r, ['f_cards', 'n_tea', 's_mouth'])
  expect(nodeOf(r)).toBe('type_date')
  for (const no of ['はい', '十時です', '十八日です', '六月二十日です']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (sat) walk(r, ['b_sat'])
  walk(r, ['n_cal', 'n_ask', 't_story', 't_lost', 'f_dungeon', 'f_dungeon2'])
  expect(nodeOf(r)).toBe('c_story')
  r.choose(story)
  walk(r, ['t_now', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day180-team-lunch playthrough', () => {
  it.each([
    [0, 0, 0, '六月十九日です', false, 0],
    [1, 2, 0, '十九日の土曜日です', false, 1],
    [0, 'slip', 0, '十九日です', false, 1],
    [1, 'slip', 1, '試験は六月十九日の十時からです', false, 0],
    [0, 2, 0, '土曜日です', true, 0],
  ] as const)('react %s, worry %s/%s, typed %s: g-kamoshiremasen taught on every profile, no flags', (react, worry, again, answer, sat, story) => {
    for (const q of all) {
      const r = play(q, react, worry, again, answer, sat, story)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-kamoshiremasen')
      expect(r.state.taughtToday).toContain('grammar:g-jidoushi-tadoushi')
    }
  })

  it('the target sits on nodes every profile sees, and the quest has no variants or profiles', () => {
    for (const id of ['n_rain', 's_worry', 't_now'])
      for (const q of all) expect(teachIds(q, id), id).toContain('grammar:g-kamoshiremasen')
    for (const q of all) expect(teachIds(q, 'n_tea')).toContain('grammar:g-jidoushi-tadoushi')
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: asking about failing gets a note, then only the two kind replies', () => {
    const opts = choiceOf(all[0]!, 'c_worry').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_worry_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the exam date and time agree across the scene', () => {
    const raw = (id: string) => {
      const n = all[0]?.nodes[id]
      return n && 'text' in n && n.text ? n.text.raw : ''
    }
    expect(raw('s_news')).toContain('六月十九日の土曜日、十時')
    expect(raw('n_cal')).toContain('六月十九日、土曜日、十時')
    expect(raw('close')).toContain('六月十九日')
    expect(raw('s_place')).toContain('九時半')
  })
})
