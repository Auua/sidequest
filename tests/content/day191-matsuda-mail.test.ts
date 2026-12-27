// Scripted playthrough of the real day191-matsuda-mail quest (content/quests/day191/matsuda-mail.yaml) with QuestRunner.
// Day 191, 昼 at the office (Tue 8 June; all profiles): the input screen's button colours by mail to 松田さん. Typed: the
// proposal 緑はどうでしょうか (branches どうですか → soften, 緑にします → decide). Writing 「井上」 without 様 is the slip.
// 松田さん proposes orange for 取り消し; 十六日（水）二時 for 井上さん's look. Target g-wa-dou-deshou-ka on all-profile
// nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day191/matsuda-mail.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 191,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

const play = (q: CompiledQuest, typed: string, after: string[], name: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'takahashi_color', 'draft'])
  expect(nodeOf(r)).toBe('mail_q')
  for (const w of ['赤はどうでしょうか', '緑', 'わかりません']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, after)
  expect(nodeOf(r)).toBe('c_name')
  if (name === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_name_again')
    r.choose(a)
  } else r.choose(name)
  walk(r, ['mail', 'sent', 'fujii_ask'])
  r.choose(a)
  walk(r, ['fujii_note', 'reply', 'takahashi_orange'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day191-matsuda-mail playthrough', () => {
  it.each([
    ['緑はどうでしょうか', [], 0, 0],
    ['御社の緑はいかがでしょうか', [], 1, 1],
    ['緑はどうですか', ['soften'], 'slip', 0],
    ['緑にします', ['decide'], 'slip', 1],
  ] as const)('typed %s: the target is taught, no flags', (typed, after, name, a) => {
    for (const q of all) {
      const r = play(q, typed, [...after], name, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-wa-dou-deshou-ka')
    }
  })

  it('the target sits on all-profile nodes with no variants', () => {
    for (const id of ['mail', 'fujii_ask', 'reply', 'soften', 'decide'])
      for (const q of all) expect(teachIds(q, id), id).toContain('grammar:g-wa-dou-deshou-ka')
    expect(SRC).not.toContain('variants:')
  })

  it('slip: 「井上」 without 様 gets a note, then only the two 様 forms', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_name').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_name_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
