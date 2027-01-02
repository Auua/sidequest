// Scripted playthrough of the real day223-bookshop quest (content/quests/day223/bookshop.yaml) with QuestRunner.
// Day 223, 夕方 (Sat 10 July; all profiles; away station-shops): a summer book at ひだまり書店, one of 山口さん's three
// picks. Typed: what she asks the 店員 (each title, or summer reading in general, its own reply). Leaving the other two
// on another shelf is the slip. Targets g-bakari-de and g-koto-nominal on nodes with no variant. Flag summer_book.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day223/bookshop.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 223,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-bakari-de', 'grammar:g-koto-nominal']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, ask: string, reply: string, pick: 0 | 1 | 2, ret: 0 | 1 | 'slip', bag: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_list', 'memo', 'n_koto'])
  expect(nodeOf(r)).toBe('q_book')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(ask)).toEqual({ correct: true })
  walk(r, [reply, 'n_table', 'obi', 'n_bakari', 'staff_phone'])
  expect(nodeOf(r)).toBe('c_pick')
  r.choose(pick)
  expect(nodeOf(r)).toBe('c_return')
  if (ret === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_slip'])
    expect(nodeOf(r)).toBe('c_return_again')
    r.choose(bag)
  } else r.choose(ret)
  walk(r, ['till'])
  r.choose(bag)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day223-bookshop playthrough', () => {
  it.each([
    ['夏休みの地図はありますか', 'staff_chizu', 0, 0, 0, 'chizu'],
    ['ひとり旅の朝ごはんを探しています', 'staff_tabi', 1, 1, 1, 'asagohan'],
    ['川の音を聞くという本はありますか', 'staff_kawa', 2, 'slip', 0, 'kawa'],
    ['夏の本はありますか', 'staff_other', 0, 'slip', 1, 'chizu'],
  ] as const)('ask %s → %s, pick %s, return %s: targets taught; summer_book set', (ask, reply, pick, ret, bag, book) => {
    for (const q of quests) {
      const r = play(q, ask, reply, pick, ret, bag)
      expect(r.state.flags).toEqual({ summer_book: book })
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('every title in the memo can be asked for, and only those (or summer reading in general)', () => {
    const memo = textOf(quests[0]!, 'memo')
    for (const t of ['夏休みの地図', 'ひとり旅の朝ごはん', '川の音を聞く']) expect(memo).toContain(t)
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_book' }, fresh())
    const cases: [string, string][] = [
      ['夏休みの地図', 'staff_chizu'], ['『夏休みの地図』という本はありますか', 'staff_chizu'], ['なつやすみのちずを探しています', 'staff_chizu'], ['夏休みの地図はどこにありますか', 'staff_chizu'],
      ['ひとり旅の朝ごはん', 'staff_tabi'], ['ひとり旅の朝ごはんはありますか', 'staff_tabi'],
      ['川の音を聞く', 'staff_kawa'], ['川の音を聞くを探しています', 'staff_kawa'],
      ['小説を探しています', 'staff_other'], ['夏の読書リストの本はありますか', 'staff_other'],
    ]
    for (const [typed, next] of cases) {
      const r = at()
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(next)
    }
    for (const bad of ['はい', '大丈夫です', '見ているだけです', '本を探しています', '地図はありますか']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the slip: leaving two books on another shelf; c_return_again offers only putting them back', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_return').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('雑誌の棚')
    const again = choiceOf(q, 'c_return_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('戻')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-bakari-de': ['n_bakari', 'staff_phone'],
      'g-koto-nominal': ['n_koto', 'obi'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day223.yaml: the bookshop slot is the third, an away slot at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day223.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day223-bookshop', location: 'station', away: 'station-shops', time: '夕方' })
  })
})
