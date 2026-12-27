// Scripted playthrough of the real day214-team-cake quest (content/quests/day214/team-cake.yaml) with QuestRunner.
// Day 214, 夕方 at the office (Thu 1 July; all profiles): 中村さん's cakes from the 駅前のパン屋 and 藤井さん's new name
// plate. Typed: which cake 藤井さん likes (the strawberry shortcake, canon 172 → accept; another cake → branch; "ask her" →
// branch). Reaching for a cake before the 主役 is the slip. Targets g-jidoushi-te-iru (plus g-kureru, g-naru) on
// all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day214/team-cake.yaml', 'utf8')
const TARGETS = ['g-jidoushi-te-iru', 'g-kureru', 'g-naru']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 214,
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

const play = (q: CompiledQuest, answer: string, reply: string, box: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_back', 'nakamura_box'])
  expect(nodeOf(r)).toBe('ask_cake')
  r.submit(answer)
  walk(r, [reply, 'n_plate', 'nakamura_plate', 'n_fujii_back', 'fujii_plate', 'n_plate_text', 'fujii_cake'])
  expect(nodeOf(r)).toBe('c_box')
  if (box === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_box'])
    expect(nodeOf(r)).toBe('c_box_again')
    r.choose(again)
  } else r.choose(box)
  walk(r, ['fujii_choose', 'nakamura_today', 'suzuki_plate', 'fujii_happy', 'buchou_pay', 'nakamura_receipt', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day214-team-cake playthrough', () => {
  it.each([
    ['ショートケーキ', 'nakamura_right', 0, 0],
    ['いちごのショートケーキだと思う', 'nakamura_right', 1, 0],
    ['チーズケーキかな', 'nakamura_other', 'slip', 0],
    ['レモンのタルト', 'nakamura_other', 0, 0],
    ['本人に聞いてみよう', 'nakamura_ask', 'slip', 1],
    ['分からない', 'nakamura_ask', 1, 0],
  ] as const)('%s → %s, box %s, again %s: all targets taught, no flags', (answer, reply, box, again) => {
    for (const q of quests) {
      const r = play(q, answer, reply, box, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('a wrong guess stays on the question', () => {
    for (const q of quests) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'nakamura_back', 'nakamura_box'])
      for (const a of ['ケーキ', 'モンブラン', 'はい']) {
        r.submit(a)
        expect(nodeOf(r)).toBe('ask_cake')
      }
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-jidoushi-te-iru': ['nakamura_box', 'fujii_plate', 'close'],
      'g-kureru': ['nakamura_plate', 'fujii_cake'],
      'g-naru': ['suzuki_plate', 'fujii_happy', 'close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('the plate and the cake: 「開発部　開発チーム　藤井　葵」; she takes the strawberry shortcake on every path', () => {
    expect(SRC).toContain('名札「開発部　開発チーム　藤井　葵」')
    expect(SRC).toContain('いちごのショートケーキを、いただきます。')
  })

  it('slip: reaching for a cake first gets a note, then only the two "guest of honour first" options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_box').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_box_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('is reviewed or awaiting review', () => {
    expect(['unreviewed', 'ai-checked']).toContain(parseQuestYaml(SRC).review)
  })

  it('day214.yaml: team-cake is the office 夕方 slot after the 朝会, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day214.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day214-honhaizoku', location: 'office', time: '朝' })
    expect(day.slots[1]).toEqual({ quest: 'day214-team-cake', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
