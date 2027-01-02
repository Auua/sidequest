// Scripted playthrough of the real day268-yamaguchi quest (content/quests/day268/yamaguchi.yaml). Day 268, 夜 at
// グリーンハイツ's entrance (Tue 24 August; all profiles): みどり管理's typhoon notice just inside the entrance; 山口さん with
// the library's 臨時休館 notice for Wed 25 (返却ポスト just outside the entrance); the 感想文 rush; 困るんじゃない？;
// she works on Thursday, her day off; 危ないんじゃない？ The pots in and the poles down at home. 'Nice, a day off' is the
// slip. Targets g-n-ja-nai, g-ta-tokoro-ni. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day268/yamaguchi.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 268,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, kids: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'notice', 'yamaguchi_hi'])
  r.choose(a)
  walk(r, ['yamaguchi_library', 'library_notice', 'yamaguchi_kids', 'yamaguchi_guess'])
  expect(nodeOf(r)).toBe('c_kids')
  if (kids === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['yamaguchi_slip'])
    expect(nodeOf(r)).toBe('c_kids_again')
    r.choose(a)
  } else r.choose(kids)
  walk(r, ['yamaguchi_thu', 'yamaguchi_post', 'yamaguchi_balcony'])
  r.choose(a)
  walk(r, ['yamaguchi_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day268-yamaguchi playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, kids %s: both targets taught, no flags', (a, kids) => {
    for (const q of quests) {
      const r = play(q, a, kids)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-n-ja-nai', 'g-ta-tokoro-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-n-ja-nai': ['yamaguchi_guess', 'yamaguchi_thu', 'yamaguchi_balcony'],
      'g-ta-tokoro-ni': ['notice', 'library_notice', 'yamaguchi_post'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
    expect(textOf(fm, 'yamaguchi_guess')).toContain('困るんじゃない？')
    expect(textOf(fm, 'yamaguchi_balcony')).toContain('危ないんじゃない？')
    expect(textOf(fm, 'notice')).toContain('入り口を入ったところの')
    expect(textOf(fm, 'library_notice')).toContain('入り口を出たところの返却ポスト')
  })

  it('canon: closed Wed 25; open to 八時 this week; she works Thursday', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'library_notice')).toContain('八月二十五日（水）は、休館')
    expect(textOf(q, 'yamaguchi_kids')).toContain('夜八時まで')
    expect(textOf(q, 'yamaguchi_thu')).toContain('出ることにした')
    expect(textOf(q, 'close')).toContain('ゼラニウムとバジル')
  })

  it('slip: calling the closure a nice day off gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_kids').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お休みで、よかった')
    const again = choiceOf(q, 'c_kids_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day268.yaml slot second', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day268.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day268-yamaguchi', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
