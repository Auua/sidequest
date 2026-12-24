// Scripted playthrough of the real day78-receipts quest (content/quests/day78/receipts.yaml) with QuestRunner.
// Day 78, 夜 at home (Mon 15 Feb, all profiles): 佐藤さん's 回覧板 with the 確定申告 notice and her tips (ことがある／
// こともある), sorting this year's receipts out, adding up last year's (三万八千円), and the plan to ask at the 税務署.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day78/receipts.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 78,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

describe('day78-receipts playthrough', () => {
  for (const [name, get] of [['f-m', () => fm], ['m-f', () => mf]] as const) {
    it(`${name}: 佐藤さん's tips, this year's receipts aside, the total`, () => {
      const r = new QuestRunner(get(), fresh())
      walk(r, ['home', 'bell', 'sato_hi', 'notice', 'sato_sees'])
      r.choose(0)
      walk(r, ['sato_tips', 'sato_lose', 'sato_bye', 'sort'])
      r.choose(0)
      walk(r, ['own_year', 'memo'])
      expect(r.submit('四万円')).toEqual({ correct: false })
      expect(r.submit('全部で三万八千円です')).toEqual({ correct: true })
      walk(r, ['total'])
      r.choose(1)
      walk(r, ['plan'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-koto-ga-aru-mo', 'grammar:g-rashii']))
    })
  }

  it('sort_q: adding this year in goes through sort_fix to own_year', () => {
    const r = start(fm, 'sort_q')
    r.choose(1)
    walk(r, ['sort_fix'])
    expect(nodeOf(r)).toBe('own_year')
    expect(text(fm, 'sort_fix')).toContain('一月から十二月')
  })

  it('reply: the slip goes to reply_again with the two remaining; all others go on', () => {
    const c = node(fm, 'reply')
    if (c.type !== 'choice') throw new Error('reply')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'reply')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const a = node(fm, 'reply_again')
    if (a.type !== 'choice') throw new Error('reply_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('佐藤さんは'))).toBe(false)
    for (const [id, i] of [['reply', 1], ['reply_again', 0], ['reply_again', 1]] as const) {
      const r2 = start(fm, id)
      r2.choose(i)
      expect(nodeOf(r2)).toBe('sato_tips')
    }
    for (const i of [0, 1]) {
      const r3 = start(fm, 'wonder')
      r3.choose(i)
      expect(nodeOf(r3)).toBe('plan')
    }
  })

  it('the memo adds up to 三万八千円 and teaches ことがある／こともある', () => {
    expect(text(fm, 'memo')).toContain('七千四百円')
    expect(text(fm, 'memo')).toContain('二万六千四百円')
    expect(text(fm, 'memo')).toContain('四千二百円')
    expect(7400 + 26400 + 4200).toBe(38000)
    expect(text(fm, 'total')).toContain('三万八千円')
    expect(text(fm, 'sato_lose')).toContain('なくすこともある')
    expect(text(fm, 'sato_tips')).toContain('混ざっていることもある')
    expect(text(fm, 'memo')).toContain('通うこともあった')
    expect(text(fm, 'notice')).toContain('五年間')
    expect(text(fm, 'plan')).toContain('木曜日の昼休み')
  })

  it('every accepted answer goes on (sum_q)', () => {
    const n = node(fm, 'sum_q')
    if (n.type !== 'input') throw new Error('sum_q')
    for (const a of n.accept) {
      const r = start(fm, 'sum_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('total')
    }
  })

  it.each(['四万円', '三万七千円', '十万円', 'わかりません'])('sum_q rejects %s', (a) => {
    expect(start(fm, 'sum_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
