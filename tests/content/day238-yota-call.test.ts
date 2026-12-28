// Scripted playthrough of the real day238-yota-call quest (content/quests/day238/yota-call.yaml) with QuestRunner. Day
// 238, 夜 at home (Sun 25 July; all profiles): a video call on 健太さん's phone at 九時 (sorry to call late). 陽太くん's
// 自由研究: the 田んぼ creatures or the river water (flag yota_research); a ready-made kit is the slip. おじさん will
// きっと throw himself into it; observing together at お盆 (長靴). Targets g-n-wo-shimasu, g-kitto-tabun,
// g-te-sumimasen on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day238/yota-call.yaml', 'utf8')
const TARGETS = ['g-n-wo-shimasu', 'g-kitto-tabun', 'g-te-sumimasen']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 238,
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

const play = (q: CompiledQuest, a: 0 | 1, pick: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'kenta_sorry'])
  expect(nodeOf(r)).toBe('c_late')
  r.choose(a)
  walk(r, ['yota_hi', 'yota_kenkyu', 'yota_two'])
  expect(nodeOf(r)).toBe('c_pick')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_pick_again')
  }
  r.choose(pick)
  walk(r, [pick === 0 ? 'yota_tanbo' : 'yota_kawa', 'kenta_kitto', 'yota_obon'])
  expect(nodeOf(r)).toBe('c_obon')
  r.choose(a)
  walk(r, ['kenta_bed', 'yota_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day238-yota-call playthrough', () => {
  it.each([
    [0, 0, false],
    [1, 1, false],
    [0, 1, true],
    [1, 0, true],
  ] as const)('choice %s, pick %s, slip %s: targets taught, yota_research set', (a, pick, slip) => {
    for (const q of all) {
      const r = play(q, a, pick, slip)
      expect(r.state.flags).toEqual({ yota_research: pick === 0 ? 'tanbo' : 'kawa' })
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees', () => {
    const where: Record<string, string[]> = {
      'g-te-sumimasen': ['kenta_sorry'],
      'g-n-wo-shimasu': ['yota_kenkyu', 'yota_obon', 'yota_tanbo', 'yota_kawa'],
      'g-kitto-tabun': ['kenta_kitto', 'yota_tanbo', 'yota_kawa'],
    }
    const [fm, , mf] = all as [CompiledQuest, CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          if (id !== 'yota_obon') expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'kenta_sorry')).toContain('電話して、ごめん')
    expect(textOf(fm, 'yota_kenkyu')).toContain('自由研究をする')
    expect(textOf(fm, 'yota_obon')).toContain('観察をしよう')
    expect(textOf(mf, 'yota_obon')).toContain('{player}くん')
    expect(textOf(fm, 'yota_obon')).toContain('{player}ちゃん')
    expect(textOf(fm, 'kenta_kitto')).toContain('きっと')
    expect(textOf(fm, 'yota_tanbo')).toContain('たぶん')
    expect(textOf(fm, 'yota_kawa')).toContain('たぶん')
  })

  it('slip: a ready-made kit gets a note, then only his two themes', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('キット')
    const again = choiceOf(fm, 'c_pick_again').options
    expect(again.map((o) => o.next)).toEqual(['yota_tanbo', 'yota_kawa'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day238.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day238.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day238-yota-call', location: 'home', time: '夜' })
  })
})
