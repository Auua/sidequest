// Scripted playthrough of the real day236-notice quest (content/quests/day236/notice.yaml) with QuestRunner.
// Day 236, 昼 at the office (Fri 23 July, 大暑; all profiles): 林さん's photo of the 花火大会 交通規制 notice (roads
// closed 五時〜十時, 七時半〜八時半, 約八千発, 東口 徒歩約十分, paid seats at the foot of the 土手, the top free, tape
// banned). Taping a spot in the morning is the slip. 部長: 去年、家内と行ってきた; 無理するな; 気をつけて行ってきなさい.
// Targets g-hitsuyou-iru, g-na-kinshi, g-te-kimasu on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day236/notice.yaml', 'utf8')
const TARGETS = ['g-hitsuyou-iru', 'g-na-kinshi', 'g-te-kimasu']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 236,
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

const play = (q: CompiledQuest, a: 0 | 1, spot: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'lin_photo', 'notice', 'lin_word'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(a)
  walk(r, ['lin_got', 'fujii_join', 'fujii_sheet', 'lin_spot'])
  expect(nodeOf(r)).toBe('c_spot')
  if (spot === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_tape'])
    expect(nodeOf(r)).toBe('c_spot_again')
    r.choose(a)
  } else r.choose(spot)
  walk(r, ['lin_spot_ok', 'buchou_in', 'buchou_muri', 'lin_ask'])
  expect(nodeOf(r)).toBe('c_go')
  r.choose(a)
  walk(r, ['lin_yukata', 'buchou_go', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day236-notice playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, spot %s: targets taught, no flags', (a, spot) => {
    for (const q of all) {
      const r = play(q, a, spot)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-hitsuyou-iru': ['lin_got', 'fujii_sheet', 'buchou_muri'],
      'g-na-kinshi': ['buchou_muri'],
      'g-te-kimasu': ['buchou_in', 'buchou_go'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'lin_got')).toContain('何が要りますか')
    expect(textOf(fm, 'fujii_sheet')).toContain('要りますよ')
    expect(textOf(fm, 'buchou_muri')).toContain('無理するな')
    expect(textOf(fm, 'buchou_muri')).toContain('水が必要だ')
    expect(textOf(fm, 'buchou_in')).toContain('行ってきた')
    expect(textOf(fm, 'buchou_go')).toContain('気をつけて行ってきなさい')
  })

  it('the notice: 五時〜十時, 七時半〜八時半, 約八千発, 東口 徒歩約十分, paid seats below, the top free, tape banned', () => {
    const t = textOf(all[0] as CompiledQuest, 'notice')
    for (const s of ['七月二十四日（土）', '午後五時〜午後十時', '午後七時半〜八時半', '約八千発', '東口から徒歩約十分', '有料席：土手の下', '土手の上は無料', '場所取りは、禁止します', '必要な物'])
      expect(t).toContain(s)
    expect(t).not.toContain('一万発')
  })

  it('藤井さん goes with friends in f-m and with the player in the other profiles', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'fujii_join')).toContain('友だちと')
    for (const q of [ff, mf, mm]) expect(textOf(q, 'fujii_join')).toContain('{player}さんと一緒に')
  })

  it('slip: taping a spot in the morning gets a note, then two plain answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_spot').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_spot_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day236.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day236.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day236-notice', location: 'office', time: '昼' })
  })
})
