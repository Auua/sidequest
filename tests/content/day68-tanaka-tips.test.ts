// Scripted playthrough of the real day68-tanaka-tips quest (content/quests/day68/tanaka-tips.yaml) with QuestRunner.
// Day 68, 夜 at the ラーメン屋 (story ruling 6): 田中先輩's tips for meeting a partner's parents; 普通形じゃないか,
// 普通形よね, といい. Reads no flags; sets tanaka_knows = yes | no (f-m only).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day68/tanaka-tips.yaml', 'utf8')
let fm: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 68,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = fm) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const tail = (r: QuestRunner) => {
  walk(r, ['t_tips1'])
  r.choose(1)
  walk(r, ['t_time', 't_temiyage'])
  r.choose(0)
  walk(r, ['t_good', 't_cake', 't_father', 't_close', 'close'])
  expect(r.view().kind).toBe('end')
}

describe('day68-tanaka-tips playthrough', () => {
  it('f-m: she asks seriously, 田中先輩 guesses, she admits it (tanaka_knows = yes)', () => {
    const r = new QuestRunner(fm, fresh())
    walk(r, ['open', 't_sneeze'])
    r.choose(0)
    walk(r, ['t_ii', 'ramen', 't_story'])
    r.choose(0)
    walk(r, ['t_guess'])
    r.choose(0)
    walk(r, ['t_guess_yes'])
    tail(r)
    expect(r.state.flags).toEqual({ tanaka_knows: 'yes' })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:手土産', 'word:緊張', 'grammar:g-ja-nai-ka', 'grammar:g-yo-ne', 'grammar:g-to-ii-tara-ii']))
  })

  it('f-m: "someday" sets tanaka_knows = no', () => {
    const r = new QuestRunner({ ...fm, start: 'admit' }, fresh())
    r.choose(1)
    walk(r, ['t_guess_no'])
    expect(nodeOf(r)).toBe('t_tips1')
    expect(r.state.flags).toEqual({ tanaka_knows: 'no' })
  })

  it('other profiles: no guess, no flag; all three targets on their path', () => {
    for (const opt of [0, 1]) {
      const r = new QuestRunner(alone, fresh())
      walk(r, ['open', 't_sneeze'])
      r.choose(1)
      walk(r, ['t_ii', 'ramen', 't_story'])
      r.choose(opt)
      tail(r)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ja-nai-ka', 'grammar:g-yo-ne', 'grammar:g-to-ii-tara-ii']))
    }
    expect(choiceOf('ask', alone).options.map((o) => o.next)).toEqual(['t_tips1', 't_tips1'])
    expect(choiceOf('ask').options.map((o) => o.next)).toEqual(['t_guess', 't_guess'])
  })

  it('slip: only arriving half an hour early gets a note, then only the two good options', () => {
    const quiz = choiceOf('quiz')
    expect(quiz.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = quiz.options.findIndex((o) => o.etiquette)
    expect(quiz.options[slip]?.text.raw).toContain('三十分早く')
    const r = new QuestRunner({ ...fm, start: 'quiz' }, fresh())
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('quiz_again')
    expect(choiceOf('quiz_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['t_time', undefined],
      ['t_time', undefined],
    ])
  })

  it('the other choices are both fine', () => {
    for (const id of ['med', 'idea', 'admit']) expect(choiceOf(id).options.every((o) => !o.etiquette)).toBe(true)
    expect(choiceOf('med').options.map((o) => o.next)).toEqual(['t_ii', 't_ii'])
    expect(choiceOf('idea').options.map((o) => o.next)).toEqual(['t_good', 't_good'])
  })

  it('the grammar lines show じゃない, よね and といい', () => {
    expect(lineText('t_ii')).toContain('いいじゃない！')
    expect(lineText('t_good')).toContain('それ、いいじゃない！')
    expect(lineText('t_close')).toContain('大丈夫じゃない？')
    expect(lineText('t_close', alone)).toContain('大丈夫じゃない？')
    expect(lineText('t_sneeze')).toContain('つらいよね')
    expect(lineText('t_tips1')).toContain('緊張するよね')
    expect(lineText('t_temiyage')).toContain('手土産は大事よね')
    expect(lineText('t_time')).toContain('時間をつぶすといいよ')
    expect(lineText('t_close')).toContain('うまくいくといいね')
    expect(lineText('close', alone)).toContain('うまくいくといいな')
    expect(lineText('close')).toContain('ハルト')
    expect(lineText('close', alone)).not.toContain('ハルト')
  })

  it('is compiled for every profile; the day 68 slot is ramen 夜', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day68-tanaka-tips')
    expect(Object.keys(fm.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day68.yaml', 'utf8'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day68-tanaka-tips')).toMatchObject({ location: 'ramen', time: '夜' })
  })
})
