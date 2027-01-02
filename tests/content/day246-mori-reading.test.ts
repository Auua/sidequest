// Scripted playthrough of the real day246-mori-reading quest (content/quests/day246/mori-reading.yaml) with QuestRunner.
// Day 246, 昼 (Mon 2 Aug, the 二の丑; all profiles; office): 松田さん's short mail — 森課長 is back from his 出張 and
// has started reading the 提案書; 高橋さん works out that the answer comes around the end of August; 了解しました to a
// client is the slip; 部長 sums up; 藤井さん means to buy うなぎ on the way home. Targets g-ni-yoru-to, g-wake-da on
// nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day246/mori-reading.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 246,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-ni-yoru-to', 'grammar:g-wake-da']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, tell: 0 | 1, reply: 0 | 1 | 'slip0' | 'slip1', fujii: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail', 'n_read', 'takahashi_hi'])
  expect(nodeOf(r)).toBe('c_tell')
  r.choose(tell)
  walk(r, ['takahashi_wake', 'takahashi_work'])
  expect(nodeOf(r)).toBe('c_reply')
  if (reply === 'slip0' || reply === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_reply_again')
    r.choose(reply === 'slip0' ? 0 : 1)
  } else r.choose(reply)
  walk(r, ['n_sent', 'buchou', 'fujii'])
  expect(nodeOf(r)).toBe('c_fujii')
  r.choose(fujii)
  walk(r, ['fujii_reply', 'memo'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day246-mori-reading playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip0', 1],
    [1, 'slip1', 0],
  ] as const)('tell %s, reply %s, fujii %s: all targets taught; no flags', (tell, reply, fujii) => {
    for (const q of quests) {
      const r = play(q, tell, reply, fujii)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: 了解しました to a client; c_reply_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('了解しました')
    const again = choiceOf(q, 'c_reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.etiquette).toBeUndefined()
      expect(o.text.raw).not.toContain('了解')
    }
    for (const id of ['c_tell', 'c_fujii']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: 森課長 back and reading; no decision, no costs, no date in the mail; nothing promised', () => {
    const q = quests[0]!
    expect(textOf(q, 'mail')).toContain('森によりますと')
    expect(textOf(q, 'mail')).toContain('出張から戻りまして')
    expect(textOf(q, 'mail')).not.toMatch(/八月|万円|費用|ご質問/)
    expect(textOf(q, 'takahashi_wake')).toContain('八月の終わりごろ')
    expect(textOf(q, 'n_sent')).toContain('何も約束していない')
    expect(textOf(q, 'fujii')).toContain('二の丑')
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/万円|税別/)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ni-yoru-to': ['mail', 'n_read'],
      'g-wake-da': ['takahashi_wake', 'buchou'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day246.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day246.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day246-mori-reading', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
