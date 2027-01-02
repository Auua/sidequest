// Scripted playthrough of the real day280-dote-fujii quest (content/quests/day280/dote-fujii.yaml). Day 280, 昼すぎ on
// the 土手 (Sun 5 September; f-f, m-f, m-m): 藤井さん's study break (過去問ばかり解いていて; 部屋にいても、しょうがない);
// すすき (出始めていた); 七十四点 gave her some confidence; とんぼ (秋になったような気がします); the player brings her
// five of the fifteen 団子. Reminding her of the exam on her break is the slip. fujii +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day280/dote-fujii.yaml', 'utf8')
const PROFILES = ['f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 280,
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
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, brk: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_susuki', 'f_hi', 'f_break'])
  expect(nodeOf(r)).toBe('c_break')
  if (brk === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('f_slip')
    r.choose(a)
  } else r.choose(brk)
  walk(r, ['f_score', 'n_tombo', 'f_tombo'])
  expect(nodeOf(r)).toBe('c_tombo')
  r.choose(a)
  walk(r, ['f_sendai', 'n_dango'])
  expect(nodeOf(r)).toBe('c_dango')
  r.choose(a)
  walk(r, ['f_dango', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day280-dote-fujii playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, break %s: fujii +1, the review points, no flags', (a, brk) => {
    for (const q of quests) {
      const r = play(q, a, brk)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of ['g-fukugou-doushi', 'g-te-bakari-iru', 'g-temo-shouganai', 'g-you-na-ki-ga-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('review points and facts are the same in every profile (no variants)', () => {
    const [ff] = quests as [CompiledQuest]
    for (const q of quests) {
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(ff, id))
      expect(teachIds(q, 'n_susuki')).toContain('grammar:g-fukugou-doushi')
      expect(teachIds(q, 'f_break')).toEqual(expect.arrayContaining(['grammar:g-te-bakari-iru', 'grammar:g-temo-shouganai']))
      expect(teachIds(q, 'f_tombo')).toContain('grammar:g-you-na-ki-ga-suru')
    }
    expect(textOf(ff, 'f_break')).toContain('過去問ばかり解いていて')
    expect(textOf(ff, 'f_break')).toContain('部屋にいても、しょうがない')
    expect(textOf(ff, 'f_tombo')).toContain('秋になったような気がします')
    expect(textOf(ff, 'f_score')).toContain('七十四点')
    expect(textOf(ff, 'c_dango')).toContain('五個ずつ')
    expect(textOf(ff, 'f_dango')).toContain('ベランダ')
    expect(textOf(ff, 'close')).toContain('十五夜まで、あと十日')
    for (const id of Object.keys(ff.nodes)) expect(textOf(ff, id)).not.toContain('ハルト')
  })

  it('slip: the exam reminder gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_break').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('試験まで')
    const again = choiceOf(q, 'f_slip').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-f, m-f, m-m; unreviewed or ai-checked; authoring minimums; day280.yaml slot before the review', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day280.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day280-dote-fujii')
    expect(day.slots[i]).toEqual({ quest: 'day280-dote-fujii', location: 'station', away: 'riverside', time: '昼' })
    expect(i).toBeLessThan(day.slots.findIndex((s) => 'review' in s))
  })
})
