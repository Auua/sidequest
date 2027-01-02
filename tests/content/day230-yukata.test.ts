// Scripted playthrough of the real day230-yukata quest (content/quests/day230/yukata.yaml) with QuestRunner. Day 230,
// 昼 at 駅前のデパート (Sat 17 July; all profiles): the 浴衣フェア with 藤井さん. She takes the 紺 with white あさがお
// (どっちも捨てがたい); the player picks one of two (flag yukata_pattern: nadeshiko | hanabi for female players, shima |
// muji for male players). Right over left at the mirror is the slip. Typed: whose is the navy one — 藤井さんのです.
// Targets g-kata, g-gatai, g-no-mono on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day230/yukata.yaml', 'utf8')
const TARGETS = ['g-kata', 'g-gatai', 'g-no-mono']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 230,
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

const play = (q: CompiledQuest, a: 0 | 1, pick: 0 | 1, wrap: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sign', 'fujii_wow', 'staff_hello', 'fujii_first', 'staff_kata', 'fujii_two'])
  r.choose(a)
  walk(r, ['fujii_pick', 'staff_you', 'n_two'])
  r.choose(pick)
  walk(r, ['staff_try'])
  expect(nodeOf(r)).toBe('c_wrap')
  if (wrap === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_wrap_again')
    r.choose(a)
  } else r.choose(wrap)
  walk(r, ['staff_right', 'staff_till'])
  expect(nodeOf(r)).toBe('q_whose')
  expect(r.submit('私のです')).toEqual({ correct: false })
  expect(r.submit('藤井さん')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['staff_mine', 'fujii_bag', 'fujii_home', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day230-yukata playthrough', () => {
  it.each([
    [0, 0, 0, '藤井さんのです'],
    [1, 1, 1, '紺のほうは藤井さんのです'],
    [0, 1, 'slip', 'こちらの方のです'],
    [1, 0, 'slip', '連れのです'],
  ] as const)('choice %s, pick %s, wrap %s, typed %s: targets taught, pattern flag set', (a, pick, wrap, typed) => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [q, pats] of [
      [fm, ['nadeshiko', 'hanabi']],
      [ff, ['nadeshiko', 'hanabi']],
      [mf, ['shima', 'muji']],
      [mm, ['shima', 'muji']],
    ] as const) {
      const r = play(q, a, pick, wrap, typed)
      expect(r.state.flags).toEqual({ yukata_pattern: pats[pick] })
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees (n_two teaches g-gatai in base and male variant)', () => {
    const where: Record<string, string[]> = {
      'g-kata': ['fujii_first', 'staff_kata', 'staff_right'],
      'g-gatai': ['fujii_two', 'n_two'],
      'g-no-mono': ['staff_till', 'staff_mine', 'fujii_bag'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          if (id !== 'n_two') expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    for (const q of all) expect(textOf(q, 'n_two')).toContain('捨てがたい')
    expect(textOf(fm, 'fujii_first')).toContain('帯の結び方')
    expect(textOf(fm, 'fujii_two')).toContain('捨てがたい')
    expect(textOf(fm, 'staff_till')).toContain('どなたの')
  })

  it('藤井さん takes the 紺 with white あさがお; male players see men\'s 浴衣', () => {
    const [fm, , mf] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'fujii_two')).toContain('紺に白いあさがお')
    expect(textOf(fm, 'fujii_pick')).toContain('紺のあさがおにします')
    expect(textOf(mf, 'staff_you')).toContain('男性の浴衣')
    expect(textOf(mf, 'n_two')).toContain('縞')
    expect(textOf(fm, 'n_two')).toContain('撫子')
  })

  it('slip: right over left gets a note, then only left-over-right answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_wrap').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('右側を上')
    const again = choiceOf(fm, 'c_wrap_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('左')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day230.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day230.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day230-yukata', location: 'station', away: 'depato', time: '昼' })
  })
})
