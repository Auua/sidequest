// Scripted playthrough of the real day220-koshi quest (content/quests/day220/koshi.yaml) with QuestRunner.
// Day 220, 朝 at グリーンハイツ (Wed 7 July, 七夕; all profiles): the first 古紙 day under みどり管理's July rules (the
// new 集積所 by the 駐輪場, 七時〜八時半, 新聞／雑誌／段ボール separate, paper string crosswise, no tape, no other
// days); taping the bundle is the slip; typed: the next 古紙 day, 二十一日. Both targets on all-profile nodes without
// variants. sato +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day220/koshi.yaml', 'utf8')
const TARGETS = ['g-tewa-ikenai', 'g-tatoe-temo']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 220,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n ? JSON.stringify(n.text) : ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, tie: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_down', 'sato_hi', 'n_notice', 'sato_time'])
  r.choose(a)
  walk(r, ['sato_sort'])
  expect(nodeOf(r)).toBe('c_tie')
  if (tie === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_tape'])
    expect(nodeOf(r)).toBe('c_tie_again')
    r.choose(a)
  } else r.choose(tie)
  walk(r, ['sato_himo', 'n_tie', 'sato_tatoe', 'sato_rain'])
  expect(nodeOf(r)).toBe('q_next')
  for (const wrong of ['十四日', '二十八日', '来週の水曜日']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['sato_next'])
  r.choose(a)
  walk(r, ['sato_tanabata', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day220-koshi playthrough', () => {
  it.each([
    [0, 0, '二十一日'],
    [1, 1, '第三水曜日です'],
    [0, 'slip', '再来週の水曜日'],
    [1, 'slip', '七月二十一日'],
  ] as const)('choices %s, tie %s, typed %s: both targets, sato +1, no flags', (a, tie, typed) => {
    for (const q of quests) {
      const r = play(q, a, tie, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
    const n = Object.keys(quests[0]!.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-tewa-ikenai': ['n_notice', 'sato_sort', 'sato_tatoe'],
      'g-tatoe-temo': ['sato_tatoe', 'sato_rain', 'close'],
    }
    const raw = parseQuestYaml(SRC)
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw.nodes[id]
        expect(n && 'variants' in n ? n.variants : undefined, id).toBeUndefined()
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('the rules: 集積所 by the 駐輪場, 七時〜八時半, first and third Wednesdays, paper string not tape', () => {
    const q = quests[0]!
    const notice = textOf(q, 'n_notice')
    for (const s of ['第一・第三水曜日', '七時〜八時半', '駐輪場の横の集積所', '新聞、雑誌、段ボール', '紙ひもで十字に', 'テープでとめてはいけません', 'ほかの日に出してはいけません'])
      expect(notice).toContain(s)
    expect(textOf(q, 'sato_time')).toContain('八時半')
    expect(textOf(q, 'sato_next')).toContain('二十一日')
    expect(textOf(q, 'sato_tanabata')).toContain('短冊')
  })

  it('slip: taping the bundle gets a note, then only the two paper-string replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_tie').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_tie_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day220.yaml: koshi is the home 朝 slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day220.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day220-koshi', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
