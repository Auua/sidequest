// Scripted playthrough of the real day227-proposal quest (content/quests/day227/proposal.yaml) with QuestRunner.
// Day 227, 昼 二時 (Wed 14 July; all profiles; office): the online 打ち合わせ with 松田さん (30 minutes; 森課長 not there):
// customers about half in their sixties and seventies; keep phone booking, no 会員登録 for first-timers, big text.
// Promising it quickly, by next month, is the slip. Then the outline with 高橋さん and 部長's question. 〜は別として is
// repeated on an all-profile node. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day227/proposal.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 227,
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

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, two: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'matsuda_hi'])
  r.choose(a)
  walk(r, ['matsuda_betsu', 'n_ask', 'matsuda_age', 'matsuda_one'])
  r.choose(a)
  walk(r, ['matsuda_two', 'n_memo'])
  expect(nodeOf(r)).toBe('c_two')
  if (two === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_two', 'matsuda_wait'])
    expect(nodeOf(r)).toBe('c_two_again')
    r.choose(a)
  } else r.choose(two)
  walk(r, ['matsuda_three', 'matsuda_close'])
  r.choose(a)
  walk(r, ['after', 'outline'])
  r.choose(a)
  walk(r, ['takahashi_tie', 'bucho'])
  r.choose(a)
  walk(r, ['bucho_ok', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day227-proposal playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, reply %s: the target is taught; no flags', (a, two) => {
    for (const q of quests) {
      const r = play(q, a, two)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-wa-betsu-to-shite')
    }
  })

  it('the slip: promising it quickly; c_two_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_two').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('来月には')
    const again = choiceOf(q, 'c_two_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the ruling: two o\'clock to half past, half in their sixties and seventies, the three wishes, the template', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('二時')
    expect(textOf(q, 'matsuda_close')).toContain('二時半')
    expect(textOf(q, 'matsuda_hi')).toContain('別の会議')
    expect(textOf(q, 'matsuda_age')).toMatch(/半分が、六十代と七十代/)
    expect(textOf(q, 'matsuda_one')).toContain('電話の予約を残して')
    expect(textOf(q, 'matsuda_two')).toContain('登録しなくても予約できる')
    expect(textOf(q, 'matsuda_three')).toContain('字の大きさ')
    const outline = textOf(q, 'outline')
    for (const h of ['一　今の課題', '二　ご提案の内容', '三　スケジュール', '四　費用']) expect(outline).toContain(h)
  })

  it('the target sits on a node with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const n = raw.matsuda_betsu
    if (!n || !('hints' in n)) throw new Error('matsuda_betsu')
    expect(n.variants).toBeUndefined()
    expect(n.teach?.grammar).toContain('g-wa-betsu-to-shite')
    for (const q of quests) {
      const c = q.nodes.matsuda_betsu
      expect(c && 'teachIds' in c ? c.teachIds : []).toContain('grammar:g-wa-betsu-to-shite')
    }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day227.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day227.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day227-proposal', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
