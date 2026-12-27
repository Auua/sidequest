// Scripted playthrough of the real day213-fujii-last quest (content/quests/day213/fujii-last.yaml) with QuestRunner.
// Day 213, 夕方 at the office (Wed 30 June; all profiles): the last day of 藤井さん's 試用期間. Her report to 人事 (today),
// 部長's announcement for tomorrow's 十時 朝会, and her quiet question (もう結果は出ましたか); the player keeps 部長's
// confidence (hinting that 部長 praised her is the slip). Targets g-mou-mada, g-nakute-wa-naranai, g-kamoshiremasen on
// all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day213/fujii-last.yaml', 'utf8')
const TARGETS = ['g-mou-mada', 'g-nakute-wa-naranai', 'g-kamoshiremasen']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 213,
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

const play = (q: CompiledQuest, answer: 0 | 1 | 'slip', again: 0 | 1, dept: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_test', 'fujii_report', 'suzuki_ask', 'fujii_notyet', 'buchou_back', 'buchou_news', 'suzuki_guess', 'nakamura_guess', 'n_quiet', 'n_tidy', 'fujii_ask'])
  expect(nodeOf(r)).toBe('c_answer')
  if (answer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_hint', 'n_slip'])
    expect(nodeOf(r)).toBe('c_answer_again')
    r.choose(again)
  } else r.choose(answer)
  walk(r, ['fujii_tomorrow', 'fujii_dept'])
  expect(nodeOf(r)).toBe('c_dept')
  r.choose(dept)
  walk(r, ['fujii_thanks', 'fujii_sent', 'fujii_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day213-fujii-last playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 0],
    ['slip', 1, 1],
  ] as const)('answer %s, again %s, dept %s: all targets taught, no flags', (answer, again, dept) => {
    for (const q of quests) {
      const r = play(q, answer, again, dept)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-mou-mada': ['suzuki_ask', 'fujii_notyet', 'fujii_ask', 'fujii_sent'],
      'g-nakute-wa-naranai': ['fujii_report', 'n_quiet'],
      'g-kamoshiremasen': ['suzuki_guess', 'fujii_tomorrow', 'fujii_dept'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('keeps the confidence: no result and no 本配属 news today; the announcement is at tomorrow 十時', () => {
    const body = SRC.split('\nnodes:')[1]!
    for (const w of ['本配属', '合格', '開発チームに残', '決まりました']) expect(body.includes(w), w).toBe(false)
    expect(body).toContain('明日の十時の朝会で、お知らせがある。')
  })

  it('slip: hinting at 部長\'s praise gets a note, then only the two honest answers', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_answer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_answer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_dept').options) expect(o.etiquette).toBeUndefined()
  })

  it('is reviewed or awaiting review', () => {
    expect(['unreviewed', 'ai-checked']).toContain(parseQuestYaml(SRC).review)
  })

  it('day213.yaml: fujii-last is the office 夕方 slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day213.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day213-fujii-last', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
