// Scripted playthrough of the real day280-mama-call quest (content/quests/day280/mama-call.yaml). Day 280, 夜 九時 at
// home (Sun 5 September; all profiles): 母's call — autumn at the 実家, the 稲刈り around Sat 25 Sep, おばあちゃん at
// the calendar (離れようとしない; 会いたがってる), the 稲刈り or 敬老の日 (Mon 20)? Nothing is decided; a firm message for
// おばあちゃん is the slip. 父 (polite): できないことはない, 健太くん helps. The 手帳 gets two question marks. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day280/mama-call.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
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
const TARGETS = ['g-you-to-shinai', 'g-tagaru', 'g-ba-ii', 'g-nai-koto-wa-nai', 'g-kuse-ni']

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, visit: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi'])
  expect(nodeOf(r)).toBe('c_hi')
  r.choose(a)
  walk(r, ['mama_aki', 'mama_rice', 'mama_calendar', 'mama_ask'])
  expect(nodeOf(r)).toBe('c_visit')
  if (visit === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('mama_slip')
    r.choose(a)
  } else r.choose(visit)
  walk(r, ['mama_wait', 'chichi'])
  expect(nodeOf(r)).toBe('c_chichi')
  r.choose(a)
  walk(r, ['chichi_harvest', 'chichi_bye', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day280-mama-call playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, visit %s: the review points, no flags, no relationships', (a, visit) => {
    for (const q of quests) {
      const r = play(q, a, visit)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('same text in every profile; review points on their nodes', () => {
    const [fm] = quests as [CompiledQuest]
    const where: Record<string, string> = {
      'g-you-to-shinai': 'mama_calendar',
      'g-tagaru': 'mama_calendar',
      'g-ba-ii': 'mama_wait',
      'g-nai-koto-wa-nai': 'chichi_harvest',
      'g-kuse-ni': 'mama_bye',
    }
    for (const q of quests) {
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(fm, id))
      for (const [g, id] of Object.entries(where)) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    }
    expect(textOf(fm, 'mama_calendar')).toContain('離れようとしない')
    expect(textOf(fm, 'mama_calendar')).toContain('会いたがってる')
    expect(textOf(fm, 'mama_wait')).toContain('教えてくれればいい')
    expect(textOf(fm, 'chichi_harvest')).toContain('できないことはない')
  })

  it('the facts: 稲刈り around Sat 25, 敬老の日 Mon 20, nothing decided', () => {
    const [fm] = quests as [CompiledQuest]
    expect(textOf(fm, 'mama_rice')).toContain('二十五日の土曜日あたり')
    expect(textOf(fm, 'mama_ask')).toContain('敬老の日')
    expect(textOf(fm, 'mama_ask')).toContain('二十日の月曜日')
    expect(textOf(fm, 'chichi_harvest')).toContain('天気がよければ、二十五日ごろ')
    expect(textOf(fm, 'close')).toContain('「二十日　敬老の日？」「二十五日ごろ　稲刈り？」')
    for (const id of ['c_visit', 'mama_slip']) {
      for (const o of choiceOf(fm, id).options.filter((x) => !x.etiquette)) expect(o.next).toBe('mama_wait')
    }
    for (const id of Object.keys(fm.nodes)) expect(textOf(fm, id)).not.toContain('ハルト')
  })

  it('slip: a firm promise gets a note, then two non-committal answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_visit').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('敬老の日に行くって')
    const again = choiceOf(q, 'mama_slip').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day280.yaml slot before the review', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? [...PROFILES]).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day280.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day280-mama-call')
    expect(day.slots[i]).toEqual({ quest: 'day280-mama-call', location: 'home', time: '夜' })
    expect(i).toBeLessThan(day.slots.findIndex((s) => 'review' in s))
  })
})
