// Scripted playthrough of the real day208-celebrate quest (content/quests/day208/celebrate.yaml) with QuestRunner.
// Day 208, 夜 at まるや (Fri 25 June; all profiles): go-live and 鈴木さん's pass together; his 生ビール (the team's first
// toast; he had one alone on Saturday); 部長's toast and 森課長's call; 走り通した; pressing another drink is the slip;
// 藤井さん borrows the word cards; 部長 pays. Targets g-toosu and g-to-iu-koto-wo on all-profile nodes with no
// variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day208/celebrate.yaml', 'utf8')
const TARGETS = ['g-toosu', 'g-to-iu-koto-wo']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 208,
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

const play = (q: CompiledQuest, drink: 0 | 1 | 2, cheer: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'staff_order', 'suzuki_nama', 'nakamura_tease', 'suzuki_first'])
  r.choose(drink)
  walk(r, ['buchou_toast', 'buchou_mori', 't_suzuki', 'suzuki_reply', 'n_red'])
  expect(nodeOf(r)).toBe('c_cheer')
  if (cheer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['nakamura_slip'])
    expect(nodeOf(r)).toBe('c_cheer_again')
    r.choose(a)
  } else r.choose(cheer)
  walk(r, ['suzuki_oolong', 'fujii_next', 'suzuki_yes', 'nakamura_tanaka', 't_inoue', 'buchou_player'])
  r.choose(a)
  walk(r, ['n_bill', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day208-celebrate playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [2, 'slip', 0],
    [0, 'slip', 1],
  ] as const)('drink %s, cheer %s, reply %s: both targets taught, no flags', (drink, cheer, a) => {
    for (const q of quests) {
      const r = play(q, drink, cheer, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-toosu': ['t_suzuki', 'suzuki_reply', 'buchou_player'],
      'g-to-iu-koto-wo': ['buchou_mori', 'nakamura_tanaka'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('slip: pressing another drink gets a note, then only the two kind replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_cheer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_cheer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day208.yaml: celebrate is the second slot, station away izakaya 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day208.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day208-celebrate', location: 'station', away: 'izakaya', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
