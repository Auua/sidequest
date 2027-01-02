// Scripted playthrough of the real day270-yota-video quest (content/quests/day270/yota-video.yaml) with QuestRunner.
// Day 270, 夜 at home (Thu 26 August; all profiles): 陽太くん shows his finished 自由研究 by video call per
// yota_research (tanbo: the メダカ and カエル drawn one by one | kawa: the big water-temperature graph | unset: his お盆
// notes on a big sheet). 一日で全部終わらせようとした, 寝ないで続きをやろうとして; asking whether a grown-up did it is the
// slip; 人と比べることはない, あわてることはない (the 読書感想文, school from Wed). Targets g-you-to-suru, g-koto-wa-nai.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day270/yota-video.yaml', 'utf8')
const TARGETS = ['g-you-to-suru', 'g-koto-wa-nai']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 270,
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
  walk(r, ['open', 'kenta_hi'])
  r.choose(a)
  walk(r, ['yota_hi', research === 'tanbo' ? 'yota_tanbo' : research === 'kawa' ? 'yota_kawa' : 'yota_plain', 'yota_one_day', 'kenta_night'])
  expect(nodeOf(r)).toBe('c_praise')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_praise_again')
    r.choose(a)
  } else r.choose(a)
  walk(r, ['yota_happy', 'yota_worry'])
  expect(nodeOf(r)).toBe('c_worry')
  r.choose(a)
  walk(r, ['kenta_compare', 'yota_kansou', 'kenta_rush'])
  expect(nodeOf(r)).toBe('c_book')
  r.choose(a)
  walk(r, ['yota_plan', 'kenta_bye', 'yota_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day270-yota-video playthrough', () => {
  it.each([
    ['tanbo', 0, false],
    ['kawa', 1, false],
    [undefined, 0, true],
    ['tanbo', 1, true],
    ['kawa', 0, true],
    [undefined, 1, false],
  ] as const)('yota_research %s, choice %s, slip %s: both targets, flag read not reset', (research, a, slip) => {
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
      'g-you-to-suru': ['yota_one_day', 'kenta_night'],
      'g-koto-wa-nai': ['kenta_compare', 'kenta_rush'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'yota_one_day')).toContain('終わらせようとした')
    expect(textOf(fm, 'kenta_night')).toContain('やろうとして')
    expect(textOf(fm, 'kenta_compare')).toContain('比べることはない')
    expect(textOf(fm, 'kenta_rush')).toContain('あわてることはない')
  })

  it('the 自由研究 follows yota_research as the day 273 diary; three days; school from Wednesday, five days left', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'yota_tanbo')).toMatch(/メダカとカエル、一匹ずつ描いて、大きな紙にまとめた/)
    expect(textOf(fm, 'yota_kawa')).toContain('大きなグラフ')
    expect(textOf(fm, 'yota_kawa')).toContain('三つの場所')
    expect(textOf(fm, 'yota_plain')).toMatch(/お盆に書いたノート、何回も読み直して、大きな紙にまとめた/)
    expect(textOf(fm, 'yota_one_day')).toContain('三日かかった')
    expect(textOf(fm, 'kenta_rush')).toContain('水曜から')
    expect(textOf(fm, 'kenta_rush')).toContain('五日')
  })

  it('陽太くん says ちゃん to female players and くん to male players; no ハルト', () => {
    const [fm, ff, mf, mm] = all as CompiledQuest[]
    for (const q of [fm, ff] as CompiledQuest[]) expect(textOf(q, 'yota_hi')).toContain('{player}ちゃん')
    for (const q of [mf, mm] as CompiledQuest[]) expect(textOf(q, 'yota_bye')).toContain('{player}くん')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
  })

  it('slip: asking whether a grown-up did it gets a note, then only the remaining options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_praise').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('大人に手伝ってもらった')
    expect(choiceOf(fm, 'c_praise_again').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day270.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day270.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day270-yota-video', location: 'home', time: '夜' })
  })
})
