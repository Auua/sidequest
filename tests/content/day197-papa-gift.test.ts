// Scripted playthrough of the real day197-papa-gift quest (content/quests/day197/papa-gift.yaml) with QuestRunner.
// Day 197, 夕方 at 駅前のデパート (Mon 14 June; all profiles): the player buys 父's 父の日 present, a 麦わら帽子 in LL.
// An older woman asks the 店員 for another colour and a lighter fan; typed, the player asks for a bigger size (branch:
// can it be adjusted). Asking for the wrapping 「適当に」 is the slip. Targets g-muke and g-wa-arimasen-ka on
// all-profile nodes with no variants. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day197/papa-gift.yaml', 'utf8')
const TARGETS = ['g-muke', 'g-wa-arimasen-ka']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 197,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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

const play = (q: CompiledQuest, hello: 0 | 1, hat: 0 | 1 | 2, size: string, wrap: 0 | 1 | 'slip', card: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'corner', 'n_think', 'n_lady', 'lady_ask', 'staff_lady', 'lady_ask2', 'staff_hello'])
  expect(nodeOf(r)).toBe('c_hello')
  r.choose(hello)
  walk(r, ['staff_show'])
  r.choose(hat)
  walk(r, ['staff_size', 'n_size'])
  expect(nodeOf(r)).toBe('size_q')
  expect(r.submit('小さいサイズはありませんか')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(size)).toEqual({ correct: true })
  if (size.includes('調節')) walk(r, ['staff_adjust'])
  walk(r, ['staff_ll', 'staff_wrap'])
  expect(nodeOf(r)).toBe('c_wrap')
  if (wrap === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_wrap_again')
    r.choose(card)
  } else r.choose(wrap)
  walk(r, ['staff_card'])
  r.choose(card)
  walk(r, ['staff_send', 'n_post', 'staff_pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day197-papa-gift playthrough', () => {
  it.each([
    [0, 0, 'もう少し大きいサイズはありませんか', 0, 0],
    [1, 1, 'LLはありますか', 1, 1],
    [0, 2, 'サイズは調節できますか', 'slip', 0],
    [1, 0, '大きいサイズを見せてください', 'slip', 1],
  ] as const)('hello %s, hat %s, typed %s, wrap %s, card %s: targets taught, no flags', (hello, hat, size, wrap, card) => {
    for (const q of all) {
      const r = play(q, hello, hat, size, wrap, card)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-muke': ['open', 'staff_show', 'staff_wrap'],
      'g-wa-arimasen-ka': ['lady_ask', 'lady_ask2'],
    }
    const [fm, , , mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
    expect(textOf(fm, 'open')).toContain('父の日向けの売り場')
    expect(textOf(fm, 'staff_show')).toContain('年配の方向けの麦わら帽子')
    expect(textOf(fm, 'lady_ask')).toContain('紺色はありませんか')
  })

  it('the present is a 麦わら帽子 in LL, taken home to post', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'staff_wrap')).toContain('LL')
    expect(textOf(fm, 'n_post')).toContain('郵便局')
  })

  it('slip: 「適当でいいです」 gets a note, then only the two real answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_wrap').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_wrap_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
