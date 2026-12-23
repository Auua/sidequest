// Scripted playthrough of the real day37-goals quest (content/quests/day37/goals.yaml) with QuestRunner.
// Day 37, 今年の目標: the one-on-one with 部長 about this year's goals; ことにする／ことにしている. Sets work_goal.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day37/goals.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 37,
  completedToday: [],
  taughtToday: [],
  flags,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day37-goals playthrough', () => {
  it('good path (tests goal, ことにしました, coffee): work_goal = tests', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'buchou_open'])
    expect(nodeOf(r)).toBe('goal')
    r.choose(0)
    walk(r, ['goal_tests', 'decide', 'buchou_own'])
    r.choose(0)
    walk(r, ['buchou_private'])
    expect(nodeOf(r)).toBe('private_goal')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('今年は毎週ジムに行くことにしました')).toEqual({ correct: true })
    walk(r, ['buchou_gym', 'buchou_habit'])
    r.choose(0)
    walk(r, ['habit_coffee', 'buchou_close', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ work_goal: 'tests' })

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(taught).toEqual(expect.arrayContaining(['word:一対一', 'word:自動化', 'word:朝会', 'word:続ける', 'word:習慣', 'grammar:g-koto-ni-suru']))
    expect(taught).not.toContain('word:検索')
    expect(taught).not.toContain('word:具体的')
  })

  it.each([
    [1, 'goal_speed', 'speed', 'word:検索'],
    [2, 'goal_mentor', 'mentoring', 'word:指導係'],
  ])('goal option %i goes to %s and sets work_goal = %s', (i, line, flag, word) => {
    const r = start('goal')
    r.choose(i)
    expect(nodeOf(r)).toBe(line)
    r.advance()
    expect(nodeOf(r)).toBe('decide')
    expect(r.state.flags).toEqual({ work_goal: flag })
    expect(r.state.taughtToday).toContain(word)
  })

  it('slip: only 特にありません gets a note, then only the three goals, each setting its flag', () => {
    const goal = choiceOf('goal')
    const slip = goal.options.findIndex((o) => o.etiquette)
    expect(goal.options[slip]?.text.raw).toContain('特にありません')
    expect(goal.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('goal')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('goal_again')
    expect(r.state.flags.work_goal).toBeUndefined()
    const again = choiceOf('goal_again')
    expect(again.options.map((o) => [o.next, o.effects?.flags?.work_goal, o.etiquette])).toEqual([
      ['goal_tests', 'tests', undefined],
      ['goal_speed', 'speed', undefined],
      ['goal_mentor', 'mentoring', undefined],
    ])
  })

  it('a plan said without ことにする branches to private_plain, which echoes it with ことにした', () => {
    for (const a of ['毎週ジムに行こうと思っています', 'ジムに行くつもりです', '毎週ジムに行きます', 'ジムに行くと決めました']) {
      const r = start('private_goal')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('private_plain')
      r.advance()
      expect(nodeOf(r)).toBe('buchou_habit')
    }
    expect(lineText('private_plain')).toContain('行くことにした')
  })

  it('the grammar lines show ことにする and ことにしている', () => {
    expect(lineText('decide')).toContain('することにしよう')
    expect(lineText('decide')).toContain('もらうことにした')
    expect(lineText('buchou_own')).toContain('終わらせることにした')
    expect(lineText('buchou_habit')).toContain('歩くことにしている')
    expect(lineText('habit_phone')).toContain('見ないことにしている')
  })

  it('both reactions and both habits are fine', () => {
    for (const o of choiceOf('react').options) expect([o.etiquette, o.next]).toEqual([undefined, 'buchou_private'])
    expect(choiceOf('habit').options.map((o) => [o.etiquette, o.next])).toEqual([
      [undefined, 'habit_coffee'],
      [undefined, 'habit_phone'],
    ])
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('private_goal')
    for (const [list, next] of [[n.accept, 'buchou_gym'], [n.branches?.[0]?.accept ?? [], 'private_plain']] as const) {
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('private_goal')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each(['はい', 'いいえ', '特にありません', 'ジムが好きです', 'ジムに行くことになりました'])('private_goal rejects %s', (answer) => {
    expect(start('private_goal').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 37, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day37-goals')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day37.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day37-goals')).toBe(0)
    expect(ids.indexOf('day37-goals')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day37-goals')).toMatchObject({ location: 'office', time: '昼' })
  })
})
