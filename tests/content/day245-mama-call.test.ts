// Scripted playthrough of the real day245-mama-call quest (content/quests/day245/mama-call.yaml) with QuestRunner. Day
// 245, 夜 at home (Sun 1 August; all profiles): 母 before お盆 (おばあちゃん's calendar あと十二日; 父 still in the 田んぼ
// at five), 父's things for 陽太くん's 自由研究 per yota_research, the 改札 (telling him not to come is the slip), the
// old 長靴 in the 物置, the sweet for おばあちゃん (何かしら). Targets g-mada-koutei, g-no-ni-youto, g-kashira.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day245/mama-call.yaml', 'utf8')
const TARGETS = ['g-mada-koutei', 'g-no-ni-youto', 'g-kashira']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 245,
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

type Research = 'tanbo' | 'kawa' | undefined
const play = (q: CompiledQuest, research: Research, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh(research ? { yota_research: research } : {}))
  walk(r, ['open', 'mama_hi', 'mama_cal', 'mama_chichi'])
  expect(nodeOf(r)).toBe('c_chichi')
  r.choose(a)
  walk(r, ['chichi_on', 'chichi_kenkyu'])
  const said = research === 'tanbo' ? 'chichi_tanbo' : research === 'kawa' ? 'chichi_kawa' : 'chichi_plain'
  walk(r, [said, 'chichi_pickup'])
  expect(nodeOf(r)).toBe('c_pickup')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('chichi_slip')
  }
  r.choose(a)
  walk(r, ['chichi_glad', 'mama_back'])
  expect(nodeOf(r)).toBe('c_naga')
  r.choose(a)
  walk(r, ['mama_naga', 'mama_sweet'])
  expect(nodeOf(r)).toBe('c_tell')
  r.choose(a)
  walk(r, ['mama_kashira', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day245-mama-call playthrough', () => {
  it.each([
    ['tanbo', 0, false],
    ['kawa', 1, true],
    [undefined, 0, true],
    ['tanbo', 1, true],
    ['kawa', 0, false],
    [undefined, 1, false],
  ] as const)('yota_research %s, choice %s, slip %s: all targets taught, flags unchanged', (research, a, slip) => {
    for (const q of all) {
      const r = play(q, research, a, slip)
      expect(r.state.flags).toEqual(research ? { yota_research: research } : {})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees on every path, with the same text', () => {
    const where: Record<string, string[]> = {
      'g-mada-koutei': ['mama_chichi', 'mama_back'],
      'g-no-ni-youto': ['mama_naga', 'chichi_tanbo', 'chichi_kawa', 'chichi_plain'],
      'g-kashira': ['mama_kashira'],
    }
    const fm = all[0] as CompiledQuest
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'mama_chichi')).toContain('まだ五時から田んぼに出てる')
    expect(textOf(fm, 'mama_back')).toContain('まだ物置にある')
    expect(textOf(fm, 'mama_naga')).toContain('入るのに、ちょうどいい')
    expect(textOf(fm, 'chichi_tanbo')).toContain('すくうのに')
    expect(textOf(fm, 'chichi_kawa')).toContain('くむのに')
    expect(textOf(fm, 'mama_kashira')).toContain('何かしら')
  })

  it('facts: あと十二日, 十二時二十二分 at the 改札', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'mama_cal')).toContain('あと十二日')
    expect(textOf(fm, 'chichi_pickup')).toContain('十二時二十二分')
    expect(textOf(fm, 'chichi_pickup')).toContain('改札')
  })

  it('slip: telling 父 not to come gets a note, then only accepting', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_pickup').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('迎えに来なくていい')
    expect(choiceOf(fm, 'chichi_slip').options.map((o) => o.next)).toEqual(['chichi_glad', 'chichi_glad'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day245.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day245.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day245-mama-call', location: 'home', time: '夜' })
  })
})
