// Scripted playthrough of the real day251-takkyubin quest (content/quests/day251/takkyubin.yaml) with QuestRunner. Day
// 251, 夕方 at the konbini (Sat 7 August; all profiles): the two 焼き菓子 boxes sent ahead to the 実家 by 宅配便. The old
// slip peeled off, the gap stuffed, the 伝票 (writing it at the till with a queue is the slip), the date (typed: 十二日;
// branch 十三日 → date_13), the time slot (flag takkyubin_slot). Targets g-komu, g-darake on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day251/takkyubin.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 251,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean, thirteen: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_why', 'n_box', 'clerk_hi'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(a)
  walk(r, ['clerk_peel', 'n_peel', 'clerk_shake'])
  expect(nodeOf(r)).toBe('c_fill')
  r.choose(a)
  walk(r, ['n_fill', 'clerk_slip'])
  expect(nodeOf(r)).toBe('c_write')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('write_slip')
  }
  r.choose(a)
  walk(r, ['n_write', 'clerk_date', 'n_line'])
  expect(nodeOf(r)).toBe('q_date')
  if (thirteen) {
    expect(r.submit('十三日でお願いします')).toEqual({ correct: true })
    walk(r, ['date_13'])
    expect(nodeOf(r)).toBe('q_date')
  }
  expect(r.submit('十一日')).toEqual({ correct: false })
  expect(r.submit(a === 0 ? '十二日でお願いします' : '木曜日でお願いします')).toEqual({ correct: true })
  walk(r, ['clerk_time'])
  expect(nodeOf(r)).toBe('c_time')
  r.choose(a)
  walk(r, ['clerk_total', 'clerk_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day251-takkyubin playthrough', () => {
  it.each([
    [0, false, false],
    [1, true, false],
    [0, true, true],
    [1, false, true],
  ] as const)('choice %s, slip %s, 十三日 first %s: both targets taught, takkyubin_slot set', (a, slip, thirteen) => {
    for (const q of all) {
      const r = play(q, a, slip, thirteen)
      expect(r.state.flags).toEqual({ takkyubin_slot: a === 0 ? 'gozen' : 'yugata' })
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-komu')
      expect(r.state.taughtToday).toContain('grammar:g-darake')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const on: [string, string, string][] = [
      ['open', 'g-komu', '詰め込んできた'],
      ['n_fill', 'g-komu', '詰め込んだ'],
      ['n_write', 'g-komu', '書き込んだ'],
      ['n_box', 'g-darake', 'テープだらけ'],
      ['n_peel', 'g-darake', 'あとだらけ'],
    ]
    for (const [id, g, words] of on) {
      expect(textOf(fm, id)).toContain(words)
      for (const q of all) {
        expect(teachIds(q, id)).toContain(`grammar:${g}`)
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
  })

  it('the date and the souvenirs agree with the rulings', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'n_line')).toContain('十二日（木）')
    expect(textOf(fm, 'n_why')).toContain('羊羹と金魚飴だけ')
    expect(textOf(fm, 'clerk_time')).toContain('十二日の木曜日')
  })

  it('typed date: other natural forms, and wrong days are misses', () => {
    for (const q of all) {
      for (const [ok, input] of [
        [true, '12日'],
        [true, '八月十二日でお願いします'],
        [true, '今度の木曜日でお願いします'],
        [false, '十日'],
        [false, '水曜日'],
      ] as const) {
        const r = new QuestRunner(q, fresh())
        walk(r, ['open', 'n_why', 'n_box', 'clerk_hi'])
        r.choose(0)
        walk(r, ['clerk_peel', 'n_peel', 'clerk_shake'])
        r.choose(0)
        walk(r, ['n_fill', 'clerk_slip'])
        r.choose(0)
        walk(r, ['n_write', 'clerk_date', 'n_line'])
        expect(r.submit(input)).toEqual({ correct: ok })
      }
    }
  })

  it('slip: writing at the till gets a note, then only the step-aside options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_write').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ここで書いちゃおう')
    expect(choiceOf(fm, 'write_slip').options.map((o) => o.next)).toEqual(['n_write', 'n_write'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day251.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day251.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day251-takkyubin', location: 'konbini', time: '夕方' })
  })
})
