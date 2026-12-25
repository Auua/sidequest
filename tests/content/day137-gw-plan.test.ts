// Scripted playthrough of the real day137-gw-plan quest (content/quests/day137/gw-plan.yaml).
// Day 137, 夜 at home (Thu 15 Apr; all profiles): 母's call about Golden Week (typed: 一日から三日まで; 明日予約する);
// だって～もん／もの on lines every profile sees; 「おばあちゃん、年だね」 is the slip. Other profiles: 陽太くん's first
// match; f-m variants: 母 invites ハルト to stay at the 実家, and he says yes by LINE. No flags.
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

const SRC = readFileSync('content/quests/day137/gw-plan.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

describe('day137-gw-plan playthrough', () => {
  it.each([
    [0, '一日から三日まで', '明日予約する'],
    [1, '土曜日から月曜日まで', '明日の夜ネットで予約する'],
  ] as const)('pick %i, typed %s / %s; every profile; だって～もん taught; no flags', (pick, dates, book) => {
    for (const q of [fm, ff, mf]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['ring'])
      r.choose(pick)
      walk(r, ['mama_open', 'calendar'])
      expect(nodeOf(r)).toBe('dates_q')
      expect(r.submit('一日から五日まで')).toEqual({ correct: false })
      expect(r.submit(dates)).toEqual({ correct: true })
      walk(r, ['mama_short', 'player_datte', 'mama_laugh', 'mama_datte'])
      r.choose(pick)
      walk(r, ['mama_reason'])
      r.choose(pick)
      walk(r, ['mama_stay', 'mama_book'])
      expect(nodeOf(r)).toBe('book_q')
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit(book)).toEqual({ correct: true })
      walk(r, ['mama_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-datte-mon')
    }
  })

  it('slip: 「おばあちゃん、年だね」 gets a note, then only the two kind answers', () => {
    const opts = choiceOf(fm, 'grandma').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('年だね')
    const r = new QuestRunner({ ...fm, start: 'grandma' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['grandma_slip'])
    expect(nodeOf(r)).toBe('grandma_again')
    expect(choiceOf(fm, 'grandma_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...fm, start: 'grandma_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('mama_reason')
    }
  })

  it('だって～もん on every profile; ハルト only in f-m', async () => {
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'player_datte').text.raw, p).toContain('だって、次の日は仕事だったんだもん')
      expect(lineOf(q, 'mama_datte').text.raw, p).toMatch(/^だって、おばあちゃんが.*言うんだもの。$/)
      const partner = Object.values(q.nodes).some((n) => (n.type === 'line' || n.type === 'choice') && JSON.stringify(n).includes('ハルト'))
      expect(partner, p).toBe(p === 'f-m')
    }
    expect(lineOf(fm, 'mama_stay').text.raw).toContain('泊まってもらえば')
    expect(lineOf(fm, 'close').text.raw).toContain('実家（ハルトも）')
    expect(lineOf(ff, 'mama_reason').text.raw).toContain('サッカー部')
    expect(lineOf(mf, 'mama_datte').text.raw).toContain('くんは、いつ来るの')
    expect(lineOf(ff, 'mama_datte').text.raw).toContain('ちゃんは、いつ来るの')
  }, 60000)

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(fm)
    minimums(ff)
  })

  it('day137.yaml: home 夜 after the tea, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day137.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day137-gw-plan', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
