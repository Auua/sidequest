// Scripted playthrough of the real day166-izakaya quest (content/quests/day166/izakaya.yaml) with QuestRunner. Day 166,
// 夜 at まるや (Fri 14 May; all profiles): 中村さん's party for 藤井さん at the end of her 研修; the typed drink order;
// drinking before the toast is the slip; 藤井さん's toast. Review of the day's targets (g-hodo-nai, g-wa-ga-wa,
// g-sae-de-sae) on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day166/izakaya.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 166,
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

const play = (q: CompiledQuest, toast: 0 | 1 | 'slip', a: 0 | 1, drink: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'staff', 'n_course', 'f_seat', 'menu'])
  expect(nodeOf(r)).toBe('order')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('水をお願いします')).toEqual({ correct: false })
  expect(r.submit(drink)).toEqual({ correct: true })
  walk(r, ['drinks', 'b_word'])
  expect(nodeOf(r)).toBe('toast_pick')
  if (toast === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['toast_slip'])
    expect(nodeOf(r)).toBe('toast_again')
    r.choose(a)
  } else r.choose(toast)
  walk(r, ['f_toast', 'kanpai', 'food', 'b_praise', 't_wawa', 's_red', 's_mock', 'f_thanks'])
  expect(nodeOf(r)).toBe('reply')
  r.choose(a)
  walk(r, ['f_smile', 'b_next', 'n_photo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day166-izakaya playthrough', () => {
  it.each([
    [0, 0, '生ビールをお願いします'],
    [1, 1, 'ウーロン茶で'],
    ['slip', 0, 'オレンジジュースをください'],
    ['slip', 1, '私も同じものでお願いします'],
  ] as const)('toast %s, reply %s, drink %s: every profile ends, review targets taught, no flags', (toast, a, drink) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, toast, a, drink)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-hodo-nai', 'g-wa-ga-wa', 'g-sae-de-sae']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('review targets sit on lines every profile sees, and the quest has no variants', () => {
    const where: Record<string, string> = { 'g-hodo-nai': 'f_toast', 'g-wa-ga-wa': 't_wawa', 'g-sae-de-sae': 'f_thanks' }
    for (const [g, id] of Object.entries(where)) for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id)).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: drinking before the toast gets a note, then only the two waiting options', () => {
    const opts = choiceOf(fm, 'toast_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'toast_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
