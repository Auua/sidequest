// Scripted playthrough of the real day148-waitlist-design quest (content/quests/day148/waitlist-design.yaml).
// Day 148, 昼 at the office (Mon 26 Apr; all profiles): the waiting-list design at the whiteboard with 藤井さん and
// 高橋さん: 先着順 one at a time, 二時間 to answer, then back to a free slot and a notice to reception. Talking plain to
// the senior 高橋さん is the slip. Targets g-futsuukei, g-ukemi-mochinushi, g-to-wa-kagiranai on every path. No flags.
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
  day: 148,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day148/waitlist-design.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const TARGETS = ['g-futsuukei', 'g-ukemi-mochinushi', 'g-to-wa-kagiranai']
const START = ['open', 'f_bugs', 'p_bugs', 't_order', 't_story', 'f_story']
const TIME_REPLY = ['t_two', 't_short', 't_long']

const fromFix = (r: QuestRunner, time: number, nobody: number) => {
  walk(r, ['t_fix', 'board1', 'p_write', 'f_q', 'think', 't_time'])
  r.choose(time)
  walk(r, [TIME_REPLY[time]!, 'board2', 'f_nobody'])
  r.choose(nobody)
  walk(r, ['t_both', 'board3', 't_phone', 'p_tomorrow', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day148-waitlist-design playthrough', () => {
  for (const ask of [0, 1])
    for (const time of [0, 1, 2])
      for (const nobody of [0, 1])
        it(`ask ${ask}, time ${time}, nobody ${nobody} → the end; no flags; all three targets`, () => {
          const r = new QuestRunner(quest, fresh())
          walk(r, START)
          r.choose(ask)
          fromFix(r, time, nobody)
        })

  it('slip: plain form to 高橋さん gets a note and his laugh, then only the two polite questions', () => {
    const opts = choiceOf(quest, 'ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('どう直した？')
    const r = new QuestRunner(quest, fresh())
    walk(r, START)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ask_slip'])
    expect(nodeOf(r)).toBe('ask_again')
    expect(choiceOf(quest, 'ask_again').options).toHaveLength(2)
    r.choose(1)
    fromFix(r, 0, 0)
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 't_story').text.raw).toContain('あとから申し込んだ人に、枠を取られた')
    expect(lineOf(quest, 'f_story').text.raw).toContain('あとから来た人に、席を取られた')
    expect(lineOf(quest, 'think').text.raw).toContain('すぐ読むとは限らない')
    expect(lineOf(quest, 't_phone').text.raw).toContain('使うとは限りません')
    expect(lineOf(quest, 'board1').text.raw).toContain('一人ずつメールを送る（先着順）')
    expect(lineOf(quest, 'board2').text.raw).toContain('二時間、返事がなかったら、次の人に送る')
    expect(lineOf(quest, 'board3').text.raw).toContain('空き枠に戻す')
    expect(lineOf(quest, 'p_tomorrow').text.raw).toContain('明日の二時は、大川商事のショールーム')
    for (const id of ['p_bugs', 'board1', 'p_write', 'board2', 'board3', 'p_tomorrow']) {
      const n = quest.nodes[id]
      expect(n && 'teachIds' in n ? n.teachIds : [], id).toContain('grammar:g-futsuukei')
    }
  })

  it('compiles for every profile, no variants on target nodes, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const src = parseQuestYaml(SRC)
    for (const [id, n] of Object.entries(src.nodes)) if ('teach' in n && n.teach?.grammar?.length) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day148.yaml: office 昼 first, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day148.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day148-waitlist-design', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
