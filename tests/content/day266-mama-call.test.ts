// Scripted playthrough of the real day266-mama-call quest (content/quests/day266/mama-call.yaml) with QuestRunner. Day
// 266, 夜 at home (Sun 22 August; all profiles): 母's first call since お盆. The rice for 佐藤さん, おばあちゃん's next
// circle (no date), 陽太くん's 自由研究 per yota_research (三日はかかった; a video call next week), the rice and the
// weather (天気によって違う); 父: 稲刈りまでは、あと一か月はかかります (no date). Waking おばあちゃん is the slip.
// Targets g-ni-yotte-chigau, g-ryou-wa on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day266/mama-call.yaml', 'utf8')
const TARGETS = ['g-ni-yotte-chigau', 'g-ryou-wa']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 266,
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
  walk(r, ['open', 'mama_hi'])
  r.choose(a)
  walk(r, ['mama_sato'])
  r.choose(a)
  walk(r, ['mama_calendar'])
  r.choose(a)
  walk(r, ['mama_next', research === 'tanbo' ? 'mama_tanbo' : research === 'kawa' ? 'mama_kawa' : 'mama_yota_plain', 'mama_yota'])
  expect(nodeOf(r)).toBe('c_yota')
  r.choose(a)
  walk(r, ['mama_rice', 'chichi'])
  expect(nodeOf(r)).toBe('c_chichi')
  r.choose(a)
  walk(r, ['chichi_harvest', 'chichi_bye', 'mama_grandma'])
  expect(nodeOf(r)).toBe('c_grandma')
  if (slip) {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('grandma_slip')
    r.choose(a)
  } else r.choose(a + 1)
  walk(r, ['mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day266-mama-call playthrough', () => {
  it.each([
    ['tanbo', 0, false],
    ['kawa', 1, false],
    [undefined, 0, true],
    ['tanbo', 1, true],
    ['kawa', 0, true],
    [undefined, 1, false],
  ] as const)('yota_research %s, choice %s, slip %s: both targets, no flags set', (research, a, slip) => {
    for (const q of all) {
      const r = play(q, research, a, slip)
      expect(r.state.flags).toEqual(research ? { yota_research: research } : {})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on common nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const where: Record<string, string[]> = {
      'g-ni-yotte-chigau': ['mama_rice', 'chichi_harvest'],
      'g-ryou-wa': ['mama_yota', 'chichi_harvest'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'mama_rice')).toContain('天気によって違う')
    expect(textOf(fm, 'mama_yota')).toContain('三日はかかった')
    expect(textOf(fm, 'chichi_harvest')).toContain('あと一か月はかかります')
    expect(textOf(fm, 'chichi_harvest')).toContain('年によって違います')
  })

  it('no 稲刈り date and no visit date is fixed; no ハルト', () => {
    for (const q of all)
      for (const id of Object.keys(q.nodes)) {
        const t = textOf(q, id)
        expect(t).not.toMatch(/九月.*日|十月.*日/)
        expect(t).not.toContain('ハルト')
      }
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'mama_next')).toContain('丸はつけないで')
  })

  it('父 is polite; the 自由研究 follows yota_research', () => {
    const fm = all[0] as CompiledQuest
    for (const id of ['chichi', 'chichi_harvest', 'chichi_bye']) expect(textOf(fm, id)).toMatch(/(です|ます|ください|ますね|ますからね|ですよ)。/)
    expect(textOf(fm, 'mama_tanbo')).toContain('メダカ')
    expect(textOf(fm, 'mama_kawa')).toContain('温度')
  })

  it('slip: waking おばあちゃん gets a note, then only the remaining options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_grandma').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[0]?.text.raw).toContain('起こして')
    expect(choiceOf(fm, 'grandma_slip').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day266.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day266.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day266-mama-call', location: 'home', time: '夜' })
  })
})
