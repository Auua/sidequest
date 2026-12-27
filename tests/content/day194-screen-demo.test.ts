// Scripted playthrough of the real day194-screen-demo quest (content/quests/day194/screen-demo.yaml) with QuestRunner.
// Day 194, 夕方 at the office (Fri 11 June; all profiles): the player shows 高橋さん the waiting count and the input
// screen on the test environment; he plays someone covering reception and asks a newcomer's questions. Typed: his
// 「もう保存されましたか」 — not yet. Telling him 「見ればわかりますよ」 is the slip. Targets g-ka-question,
// g-sou-desuka, g-ja-arimasen on all-profile nodes with no variants. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day194/screen-demo.yaml', 'utf8')
const TARGETS = ['g-ka-question', 'g-sou-desuka', 'g-ja-arimasen']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 194,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, a: 0 | 1, button: 0 | 1 | 'slip', saved: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'takahashi_role', 'fujii_green', 'list', 'tq_machi'])
  expect(nodeOf(r)).toBe('c_machi')
  r.choose(a)
  walk(r, ['tq_zero'])
  r.choose(a)
  walk(r, ['tq_button'])
  expect(nodeOf(r)).toBe('c_button')
  if (button === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_button_again')
    r.choose(a)
  } else r.choose(button)
  walk(r, ['screen', 'fujii_caller', 'tq_saved'])
  expect(nodeOf(r)).toBe('saved_q')
  expect(r.submit('はい、保存されました')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(saved)).toEqual({ correct: true })
  walk(r, ['saved', 'tq_orange', 'fujii_orange'])
  r.choose(a)
  walk(r, ['tq_names', 'fujii_names', 'takahashi_out', 'fujii_release', 'takahashi_release'])
  r.choose(a)
  walk(r, ['fujii_sou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day194-screen-demo playthrough', () => {
  it.each([
    [0, 0, 'いいえ、まだです'],
    [1, 1, 'まだ保存されていません'],
    [0, 'slip', '保存ボタンを押してください'],
    [1, 'slip', 'まだです。右下の保存ボタンを押してください'],
  ] as const)('choices %s, button %s, typed %s: targets taught, no flags', (a, button, saved) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, button, saved)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-ka-question': ['tq_machi', 'tq_zero', 'tq_button', 'tq_saved', 'tq_orange', 'tq_names', 'fujii_release'],
      'g-sou-desuka': ['tq_zero', 'tq_orange', 'tq_names', 'fujii_sou'],
      'g-ja-arimasen': ['fujii_orange', 'fujii_names'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
    expect(textOf(fm, 'fujii_orange')).toContain('赤じゃありません')
  })

  it('slip: 「見ればわかりますよ」 gets a note, then only the two real answers', () => {
    const opts = choiceOf(fm, 'c_button').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_button_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
