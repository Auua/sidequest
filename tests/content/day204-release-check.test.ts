// Scripted playthrough of the real day204-release-check quest (content/quests/day204/release-check.yaml) with QuestRunner.
// Day 204, 夕方 at the office (Mon 21 June; all profiles): the go-live checklist for Fri 25 June with 高橋さん (written
// style): backup 六時半, switch-over 七時 from the office, showroom 九時, first booking 十時; ロールバック explained (とは); item 六
// (if the screen stops); writing it as 井上さん's mistake is the slip. Targets g-beki, g-to-wa (and g-no-question) on
// all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day204/release-check.yaml', 'utf8')
const TARGETS = ['g-beki', 'g-to-wa', 'g-no-question']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 204,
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

const play = (q: CompiledQuest, stop: 0 | 1 | 'slip', again: 0 | 1, reply: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_start', 'list_top', 'list_mid', 'fujii_ask', 't_rollback', 't_note', 'note', 'n_think'])
  expect(nodeOf(r)).toBe('c_stop')
  if (stop === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_stop'])
    expect(nodeOf(r)).toBe('c_stop_again')
    r.choose(again)
  } else r.choose(stop)
  walk(r, ['t_both', 'list_six', 'buchou_read'])
  expect(nodeOf(r)).toBe('c_buchou')
  r.choose(reply)
  walk(r, ['buchou_ok', 'suzuki_photos', 'n_leave', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day204-release-check playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('stop %s, again %s, reply %s: all targets taught, no flags', (stop, again, reply) => {
    for (const q of quests) {
      const r = play(q, stop, again, reply)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-beki': ['t_start', 'list_top', 't_both'],
      'g-to-wa': ['fujii_ask', 'note'],
      'g-no-question': ['n_leave'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('the checklist keeps the go-live times (controller rulings)', () => {
    for (const s of ['当日の六時半：データのバックアップ', '七時：本番切り替え（高橋、会社から）', '九時：ショールームに到着（高橋、{player}）', '十時：本番で最初のご予約'])
      expect(SRC).toContain(s)
  })

  it('slip: writing it as 井上さん\'s mistake gets a note, then only the two good options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_stop').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_stop_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day204.yaml: release-check is the office 夕方 slot after suzuki-party, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day204.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day204-release-check', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
