// Scripted playthrough of the real day137-tea quest (content/quests/day137/tea.yaml).
// Day 137, 昼 at the office (Thu 15 Apr; all profiles): the 三時 tea break: 中村さん's 静岡 tea, the カタログギフト
// (sets catalog_gift), Amount＋は (二キロは, 一万歩は, 三十分は, 三日は, 三時間は), typed steps (六千歩), the GW plans;
// agreeing that 中村さん should lose weight is the slip.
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
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (): StoryState => ({
  day: 137,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day137/tea.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day137-tea playthrough', () => {
  it.each([
    [0, '六千歩です', 'dishes'],
    [1, '今日はまだ6000歩', 'meat'],
  ] as const)('pick %i, typed %s; catalog_gift = %s; Amount＋は taught', (pick, steps, gift) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'nakamura_gift'])
    r.choose(pick)
    walk(r, ['nakamura_shincha', 'pour', 'nakamura_wedding'])
    r.choose(pick)
    walk(r, ['nakamura_ok', 'nakamura_diet'])
    r.choose(pick)
    walk(r, ['takahashi_steps', 'steps_check'])
    expect(nodeOf(r)).toBe('steps_q')
    expect(r.submit('一万歩')).toEqual({ correct: false })
    expect(r.submit(steps)).toEqual({ correct: true })
    walk(r, ['takahashi_walk', 'gw_topic', 'takahashi_gw', 'fujii_gw', 'suzuki_gw'])
    r.choose(pick)
    walk(r, ['nakamura_end', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ catalog_gift: gift })
    expect(r.state.taughtToday).toContain('grammar:g-ryou-wa')
  })

  it('slip: agreeing she should lose weight gets a note, then only the two good answers', () => {
    const opts = choiceOf(quest, 'diet').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('やせたほうがいい')
    const r = new QuestRunner({ ...quest, start: 'diet' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['diet_slip'])
    expect(nodeOf(r)).toBe('diet_again')
    expect(choiceOf(quest, 'diet_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'diet_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('takahashi_steps')
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 'nakamura_diet').text.raw).toContain('少なくとも二キロはやせよう')
    expect(lineOf(quest, 'takahashi_steps').text.raw).toContain('一万歩は歩く')
    expect(lineOf(quest, 'takahashi_gw').text.raw).toContain('三十分は待ちました')
    expect(lineOf(quest, 'fujii_gw').text.raw).toContain('三日は帰ってきなさい')
    expect(lineOf(quest, 'suzuki_gw').text.raw).toContain('三時間は勉強します')
    expect(lineOf(quest, 'nakamura_shincha').text.raw).toContain('今月の終わりごろから')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day137.yaml: office 昼 first, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day137.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day137-tea', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
