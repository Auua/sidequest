// Scripted playthrough of the real day158-back-to-work quest (content/quests/day158/back-to-work.yaml) with QuestRunner.
// Day 158, 朝 at the office (Thu 6 May, the first day back after Golden Week; all profiles): 部長 in first, 藤井さん's
// 仙台 sweets, 鈴木さん's cold, forty-two mails, 松田さん's same-day mail (三十分; Mon 10 May at the showroom), replying
// at once is the slip, the schedule with 部長 and 高橋さん, the typed meeting date. Targets g-gimi, g-sou-mo-nai,
// g-mettani-nai on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day158/back-to-work.yaml', 'utf8')
const TARGETS = ['g-gimi', 'g-sou-mo-nai', 'g-mettani-nai']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 158,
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

const play = (q: CompiledQuest, a: 0 | 1, reply: 0 | 1 | 'slip', date = '十日です') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'takahashi_early', 'bucho_morning'])
  expect(nodeOf(r)).toBe('greet_pick')
  r.choose(a)
  walk(r, ['fujii_arrive'])
  expect(nodeOf(r)).toBe('fujii_pick')
  r.choose(a)
  walk(r, ['suzuki_cold', 'inbox', 'mail', 'think'])
  expect(nodeOf(r)).toBe('reply_pick')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['reply_slip'])
    expect(nodeOf(r)).toBe('reply_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['check', 'takahashi_sched', 'bucho_plan'])
  expect(nodeOf(r)).toBe('bucho_ask')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('二十日です')).toEqual({ correct: false })
  expect(r.submit(date)).toEqual({ correct: true })
  walk(r, ['bucho_ok', 'reply_mail', 'fujii_test', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day158-back-to-work playthrough', () => {
  it.each([
    [0, 0, '十日です'],
    [1, 1, '月曜日です'],
    [0, 'slip', '十日の二時です'],
    [1, 'slip', '来週の月曜日です'],
  ] as const)('choices %s, reply %s, typed %s: all three targets taught, no flags', (a, reply, date) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, reply, date)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-gimi': ['bucho_morning', 'fujii_arrive', 'suzuki_cold'],
      'g-sou-mo-nai': ['inbox', 'takahashi_sched', 'close'],
      'g-mettani-nai': ['takahashi_early', 'bucho_ok', 'fujii_test'],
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

  it('slip: replying at once gets a note, then only the two ways of checking first', () => {
    const opts = choiceOf(fm, 'reply_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.etiquette).toBeUndefined()
      expect(o.text.raw).not.toContain('伺います')
    }
  })

  it('the mail and the reply agree: 三十分 on the day, 十日（月）の二時, the showroom', () => {
    for (const id of ['mail', 'reply_mail']) {
      const n = fm.nodes[id]
      if (n?.type !== 'line') throw new Error(id)
      expect(n.text.raw).toContain('三十分')
      expect(n.text.raw).toContain('十日（月）の二時')
      expect(n.text.raw).toContain('ショールーム')
    }
  })
})
