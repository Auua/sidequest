// Scripted playthrough of the real day143-study-group quest (content/quests/day143/study-group.yaml).
// Day 143, 夕方 at the office (Wed 21 Apr; all profiles): 鈴木さん's study group for the June cloud exam with 高橋さん,
// the player and 藤井さん: 週に二回 (月曜と水曜の六時から), どうすれば覚えられるか, 一日に十問 / 三十分やれば; reacting
// to 藤井さん's basic question with surprise is the slip; the practice question (typed: バックアップ; 冗長化 branch).
// Target g-ba on every path (review g-kikan-ni-kaisuu, g-te-naide). No flags.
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
  day: 143,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day143/study-group.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const toQuiz = (r: QuestRunner, pick: number) => {
  walk(r, ['open', 's_thanks', 't_hi'])
  r.choose(pick)
  walk(r, ['s_role', 'f_join', 's_plan', 's_worry'])
  r.choose(pick)
  walk(r, ['t_advice', 'f_q'])
}

describe('day143-study-group playthrough', () => {
  it.each([
    [0, 'バックアップ'],
    [1, 'バックアップです'],
  ] as const)('pick %i, typed %s → the end; no flags; g-ba taught', (pick, answer) => {
    const r = new QuestRunner(quest, fresh())
    toQuiz(r, pick)
    r.choose(pick)
    walk(r, ['s_explain', 't_ok'])
    expect(nodeOf(r)).toBe('quiz')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('ログイン')).toEqual({ correct: false })
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['t_right', 's_note', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-ba', 'g-kikan-ni-kaisuu', 'g-te-naide']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('冗長化 is a branch: 高橋さん names the exam word, then the same ending', () => {
    const r = new QuestRunner({ ...quest, start: 'quiz' }, fresh())
    expect(r.submit('冗長化です')).toEqual({ correct: true })
    walk(r, ['quiz_alt', 't_right', 's_note', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('slip: surprise at 藤井さん\'s question gets a note and 高橋さん\'s word, then only the two kind answers', () => {
    const opts = choiceOf(quest, 'answer_f').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('そんなことも知らない')
    const r = new QuestRunner(quest, fresh())
    toQuiz(r, 0)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('answer_again')
    expect(choiceOf(quest, 'answer_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'answer_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('s_explain')
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 's_worry').text.raw).toContain('どうすれば覚えられるか')
    expect(lineOf(quest, 't_advice').text.raw).toContain('三十分やれば')
    expect(lineOf(quest, 't_advice').text.raw).toContain('一日に十問')
    expect(lineOf(quest, 't_ok').text.raw).toContain('説明できれば')
    expect(lineOf(quest, 's_plan').text.raw).toContain('週に二回、月曜と水曜の六時から')
    expect(lineOf(quest, 's_explain').text.raw).toContain('買わないで')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day143.yaml: bike commute 朝, study group office 夕方, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day143.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day143-study-group', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
