// Scripted playthrough of the real day159-flower-order quest (content/quests/day159/flower-order.yaml) with QuestRunner.
// Day 159, 夕方 at the デパート's 一階 花屋 (Fri 7 May; away depato; all profiles): numbered tickets (going to the till is
// the slip), red carnations small | large (flag mama_bouquet picks the total), delivery typed (Sunday 9 May, morning; an
// afternoon answer is a branch that rejoins), the message card typed. 159 targets repeated on all-profile lines with no
// variants. Flags: mama_bouquet = small | large.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day159/flower-order.yaml', 'utf8')
const TARGETS = ['g-to-mieru', 'g-goto-ni', 'g-to-iu-naiyou']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 159,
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

const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, queue: 0 | 1 | 'slip', when = '九日の午前中にお願いします', card = 'いつもありがとう') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sign'])
  expect(nodeOf(r)).toBe('queue_pick')
  if (queue === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['queue_slip'])
    expect(nodeOf(r)).toBe('queue_again')
    r.choose(a)
  } else r.choose(queue)
  walk(r, ['called', 'offer', 'think'])
  expect(nodeOf(r)).toBe('size_pick')
  r.choose(a)
  walk(r, [a === 0 ? 'size_small' : 'size_large'])
  expect(nodeOf(r)).toBe('when_ask')
  expect(r.submit('八日にお願いします')).toEqual({ correct: false })
  expect(r.submit(when)).toEqual({ correct: true })
  if (nodeOf(r) === 'pm_only') walk(r, ['pm_only'])
  walk(r, ['when_ok', 'shipping', 'form'])
  expect(nodeOf(r)).toBe('card_ask')
  expect(r.submit('わかりません')).toEqual({ correct: false })
  expect(r.submit(card)).toEqual({ correct: true })
  walk(r, ['card_reply', a === 0 ? 'pay_small' : 'pay_large', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day159-flower-order playthrough', () => {
  it.each([
    [0, 0, '九日の午前中にお願いします', 'いつもありがとう'],
    [1, 1, '日曜日の午前中でお願いします', 'お母さん、いつもありがとう'],
    [0, 'slip', '母の日にお願いします', 'いつもありがとう。体に気をつけてね'],
    [1, 'slip', '日曜日の午後にお願いします', '母の日おめでとう'],
  ] as const)('choices %s, queue %s, %s, card %s: targets taught, mama_bouquet set', (a, queue, when, card) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, queue, when, card)
      expect(r.state.flags).toEqual({ mama_bouquet: a === 0 ? 'small' : 'large' })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('an afternoon wish goes through pm_only; the morning straight to when_ok', () => {
    const go = (when: string) => {
      const r = new QuestRunner(fm, fresh())
      walk(r, ['open', 'sign'])
      r.choose(0)
      walk(r, ['called', 'offer', 'think'])
      r.choose(0)
      walk(r, ['size_small'])
      r.submit(when)
      return nodeOf(r)
    }
    expect(go('九日の午後にお願いします')).toBe('pm_only')
    expect(go('九日の午前中にお願いします')).toBe('when_ok')
  })

  it('the totals match the sizes and the delivery charge', () => {
    expect(lineOf(fm, 'pay_small').text.raw).toContain('三千八百八十円')
    expect(lineOf(fm, 'pay_large').text.raw).toContain('五千三百八十円')
    expect(lineOf(fm, 'shipping').text.raw).toContain('八百八十円')
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-mieru': ['open'],
      'g-goto-ni': ['shipping'],
      'g-to-iu-naiyou': ['called', 'card_reply'],
    }
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
    expect(SRC).not.toContain('variants:')
  })

  it('slip: going to the till gets a note, then only the two ways of taking a ticket', () => {
    const opts = choiceOf(fm, 'queue_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'queue_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('番号札')
  })
})
