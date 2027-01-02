// Scripted playthrough of the real day253-handover quest (content/quests/day253/handover.yaml). Day 253, 夕方 at the
// office (Mon 9 August; all profiles): 藤井さん hands over her tests before her last office day (Tue 10); a sticky note
// she forgot to write up (the deadline splits over two lines at the largest text size): もっと早く言えばよかった;
// 一覧に書いてからでないと; 高橋さん: 松田さんに相談してからでないと. Asking why she did not say so is the slip.
// Targets g-ba-yokatta, g-te-kara-de-nai-to. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day253/handover.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 253,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, react: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_ask', 'memo', 'fujii_memo'])
  expect(nodeOf(r)).toBe('c_memo')
  r.choose(a)
  walk(r, ['fujii_quiet', 'fall', 'fujii_note', 'fujii_confess', 'fujii_regret'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['fujii_write', 'list', 'takahashi_come', 'takahashi_read', 'takahashi_regret', 'takahashi_fix'])
  expect(nodeOf(r)).toBe('c_end')
  r.choose(a)
  walk(r, ['fujii_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day253-handover playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, react %s: both targets taught, no flags', (a, react) => {
    for (const q of quests) {
      const r = play(q, a, react)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ba-yokatta', 'g-te-kara-de-nai-to']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-ba-yokatta': ['fujii_regret', 'takahashi_regret'],
      'g-te-kara-de-nai-to': ['fujii_write', 'takahashi_fix'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'fujii_regret')).toContain('もっと早く言えばよかった')
    expect(textOf(fm, 'takahashi_regret')).toContain('見ればよかった')
    expect(textOf(fm, 'fujii_write')).toContain('書いてからでないと')
    expect(textOf(fm, 'takahashi_fix')).toContain('相談してからでないと')
  })

  it('the facts: off from the 12th, Thursday 5 August, the split deadline, 松田さん first, nothing promised', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'memo')).toContain('八月十二日（木）〜十六日（月）')
    expect(textOf(q, 'memo')).toContain('八月五日（木）のテスト：全部通過')
    expect(textOf(q, 'fujii_ask')).toContain('明日は最後の日')
    expect(textOf(q, 'fujii_confess')).toContain('「午後二時」と「十一分までに」の二行')
    expect(textOf(q, 'list')).toContain('見つけた日：八月五日（木）')
    expect(textOf(q, 'takahashi_fix')).toContain('お盆明け')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/約束します|来月には|森課長/)
  })

  it('slip: asking why she did not say so gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day253.yaml slot before the review', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day253.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day253-handover')
    expect(day.slots[i]).toEqual({ quest: 'day253-handover', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
    expect(i).toBe(day.slots.length - 2)
  })
})
