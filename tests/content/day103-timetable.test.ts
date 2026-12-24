// Scripted playthrough of the real day103-timetable quest (content/quests/day103/timetable.yaml) with QuestRunner.
// Day 103, 夜 at the town station (Fri 12 Mar, all profiles): the 春のダイヤ改正 poster (from Sat 13 Mar: mornings every
// five minutes), where to read it (slip: stopping in front of the gates), the 駅員's pocket timetables (駅ごとに), and the
// typed choice of Monday's train: 八時十分 (accept), 八時五分 (early_ok) or 八時十五分 (late_hmm); ごとに.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day103/timetable.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 103,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (where: number, answer: string, detour: string[]) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'poster'])
  r.choose(where)
  walk(r, ['ekiin', 'table', 'think'])
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [...detour, 'plan', 'ekiin_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day103-timetable playthrough', () => {
  it('beside a pillar, 八時十分: straight to the plan; ごとに taught; no flags', () => {
    const r = play(0, '八時十分の電車に乗ります', [])
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-goto-ni')
  })

  it('asking the 駅員, 八時五分: the early_ok detour', () => {
    play(1, '八時五分にします', ['early_ok'])
  })

  it('八時十五分: the late_hmm detour', () => {
    play(0, '8時15分の電車にします', ['late_hmm'])
  })

  it('slip: stopping at the gates gets a note, then only the two good places', () => {
    expect(choiceOf('where').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('where')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['where_slip'])
    const again = choiceOf('where_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('立ち止まって'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('where_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('ekiin')
    }
  })

  it('every accepted answer goes to its target', () => {
    const n = inputOf('which_q')
    const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
    for (const [answers, target] of groups) {
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('which_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(target)
        }
      }
    }
  })

  it.each(['8時10分', 'はちじじゅっぷんのでんしゃ', '８時１０分の電車に乗ります'])('which_q takes %s', (a) => {
    const r = start('which_q')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('plan')
  })

  it.each(['八時十二分', '八時', '九時', 'はい', '電車', '八時二十分'])('which_q rejects %s', (a) => {
    expect(start('which_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('poster').text.raw).toContain('三月十三日（土）')
    expect(lineOf('poster').text.raw).toContain('五分ごとに')
    expect(lineOf('ekiin').text.raw).toContain('駅ごとに')
    expect(lineOf('think').text.raw).toContain('八時十二分')
    expect(lineOf('ekiin_bye').text.raw).toContain('五分ごとに')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day103-timetable')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
