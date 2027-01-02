// Scripted playthrough of the real day159-takahashi-guess quest (content/quests/day159/takahashi-guess.yaml) with
// QuestRunner. Day 159, 昼 at the office (Fri 7 May; all profiles): 松田さん's ten-minute reply asking whether the button
// text could be bigger; grumbling aloud is the slip; 高橋さん reads between the lines (とみえる); the typed answer (she
// wants it bigger; the literal "she's asking if it can be done" is a branch that rejoins). Targets g-to-mieru (new),
// g-goto-ni, g-to-iu-naiyou on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day159/takahashi-guess.yaml', 'utf8')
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

const play = (q: CompiledQuest, a: 0 | 1, grumble: 0 | 1 | 'slip', typed = '文字を大きくしてほしいんだと思います') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_test', 'send', 'arrive', 'mail'])
  expect(nodeOf(r)).toBe('grumble_pick')
  if (grumble === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['grumble_slip'])
    expect(nodeOf(r)).toBe('grumble_again')
    r.choose(a)
  } else r.choose(grumble)
  walk(r, ['takahashi_fast', 'takahashi_inoue'])
  expect(nodeOf(r)).toBe('takahashi_ask')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('小さくしてほしい')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (nodeOf(r) === 'takahashi_literal') walk(r, ['takahashi_literal'])
  walk(r, ['takahashi_explain', 'takahashi_osaka', 'fujii_q', 'takahashi_monday'])
  expect(nodeOf(r)).toBe('reply_pick')
  r.choose(a)
  walk(r, ['takahashi_size', 'fujii_note', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day159-takahashi-guess playthrough', () => {
  it.each([
    [0, 0, '文字を大きくしてほしいんだと思います'],
    [1, 1, 'お願いです'],
    [0, 'slip', '大きくしてほしいということです'],
    [1, 'slip', 'できるかどうか聞いています'],
  ] as const)('choices %s, grumble %s, typed %s: all three targets taught, no flags', (a, grumble, typed) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, grumble, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the literal reading goes to takahashi_literal, the intended one straight to takahashi_explain', () => {
    const lit = new QuestRunner(fm, fresh())
    walk(lit, ['open', 'fujii_test', 'send', 'arrive', 'mail'])
    lit.choose(0)
    walk(lit, ['takahashi_fast', 'takahashi_inoue'])
    lit.submit('大きくできるかどうか聞いています')
    expect(nodeOf(lit)).toBe('takahashi_literal')
    const ok = new QuestRunner(fm, fresh())
    walk(ok, ['open', 'fujii_test', 'send', 'arrive', 'mail'])
    ok.choose(0)
    walk(ok, ['takahashi_fast', 'takahashi_inoue'])
    ok.submit('大きくしてほしいんだと思います')
    expect(nodeOf(ok)).toBe('takahashi_explain')
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-mieru': ['takahashi_fast', 'takahashi_inoue', 'takahashi_monday', 'fujii_note'],
      'g-goto-ni': ['fujii_test', 'takahashi_size', 'close'],
      'g-to-iu-naiyou': ['takahashi_explain', 'takahashi_osaka', 'fujii_q'],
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

  it('とみえる: conclusions about other people (高橋さん about 松田さん, narration about 藤井さん)', () => {
    for (const id of ['takahashi_fast', 'takahashi_inoue', 'takahashi_monday']) {
      expect(lineOf(fm, id).speaker).toBe('takahashi')
      expect(lineOf(fm, id).text.raw).toContain('とみえ')
    }
    expect(lineOf(fm, 'fujii_note').speaker).toBeUndefined()
    expect(lineOf(fm, 'fujii_note').text.raw).toContain('藤井さんは')
  })

  it('slip: grumbling aloud gets a note, then only the two neutral openers', () => {
    const opts = choiceOf(fm, 'grumble_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'grumble_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
