// Scripted playthrough of the real day200-post quest (content/quests/day200/post.yaml) with QuestRunner.
// Day 200, 夕方 at 駅前の郵便局 (Thu 17 June; all profiles): 父's present by ゆうパック for Saturday morning. A box from
// the counter, the message card (male variant 息子からの), the 送り状, 母's LINE (Saturday afternoon out); a vague
// 「たぶん」 to the safety question is the slip. Typed: the delivery slot (土曜日の午前中; other days or slots → b_other).
// Targets g-particle-no, g-chuu-juu and g-te-kara-de-nai-to on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day200/post.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-particle-no': ['clerk_box', 'card', 'n_form', 'clerk_size'],
  'g-chuu-juu': ['clerk_cutoff', 'n_today'],
  'g-te-kara-de-nai-to': ['clerk_close', 'desk'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 200,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, req: 0 | 1, safety: 0 | 1 | 'slip', typed: string, other: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'called'])
  r.choose(req)
  walk(r, ['clerk_box', 'clerk_close', 'desk', 'card', 'n_form', 'n_mama', 'back'])
  expect(nodeOf(r)).toBe('c_safety')
  if (safety === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_safety'])
    expect(nodeOf(r)).toBe('c_safety_again')
    r.choose(0)
  } else r.choose(safety)
  walk(r, ['clerk_size'])
  expect(nodeOf(r)).toBe('slot_q')
  for (const wrong of ['はい', 'わかりました', 'いいえ']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (other) walk(r, ['b_other'])
  walk(r, ['clerk_cutoff', 'n_today', 'pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day200-post playthrough', () => {
  it.each([
    [0, 0, '土曜日の午前中でお願いします', false],
    [1, 1, '午前中にお願いします', false],
    [0, 'slip', 'どようびのごぜんちゅう', false],
    [1, 0, '日曜日の午前中', true],
    [0, 'slip', '土曜日の午後でお願いします', true],
    [1, 1, '特にありません', true],
  ] as const)('request %s, safety %s, typed %s: every target is taught, no flags', (req, safety, typed, other) => {
    for (const q of quests) {
      const r = play(q, req, safety, typed, other)
      expect(r.state.flags).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('each target sits on its nodes in every profile', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${g} on ${id}`).toContain(`grammar:${g}`)
  })

  it('the card says 娘からの for female players and 息子からの for male players', () => {
    PROFILES.forEach((p, i) => {
      const t = textOf(quests[i]!, 'card')
      expect(t).toContain(p.startsWith('f') ? '娘からの' : '息子からの')
    })
  })

  it('the slip gets a note, then only the two clear answers', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_safety').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_safety_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
