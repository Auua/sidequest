// Scripted playthrough of the real day209-fujii quest (content/quests/day209/fujii.yaml). Day 209, 夜 at home (Sat 26
// June; profiles f-f, m-f, m-m): 藤井さん brings ずんだもち (her mother's steps by phone); lumpier than her mother's; she
// is nervous before her 試用期間 ends on 30 June (no result, nothing of day 205); brushing the worry off is the slip.
// Repeats g-koto-wa-ga, g-gimonshi-temo and g-furi-wo-suru. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day209/fujii.yaml', 'utf8')
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 209,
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
const allText = (q: CompiledQuest) =>
  Object.values(q.nodes)
    .flatMap((n) => [('text' in n ? n.text?.raw : '') ?? '', ...(n.type === 'choice' ? n.options.map((o) => o.text.raw) : [])])
    .join('\n')

beforeAll(async () => {
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, worry: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['table', 'f_how', 'f_koto', 'eat'])
  r.choose(a)
  walk(r, ['f_temo', 'n_quiet', 'f_nervous'])
  expect(nodeOf(r)).toBe('c_worry')
  if (worry === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['worry_slip'])
    expect(nodeOf(r)).toBe('worry_again')
    r.choose(a)
  } else r.choose(worry)
  walk(r, ['f_thanks', 'f_rest'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day209-fujii playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, worry %s: no flags; targets repeated', (a, worry) => {
    for (const q of [ff, mf, mm]) {
      const r = play(q, a, worry)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-koto-wa-ga', 'g-gimonshi-temo', 'g-furi-wo-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the slip: 心配しすぎ; worry_again offers two apologies', () => {
    const opts = choiceOf(mm, 'c_worry').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('心配しすぎ')
    expect(choiceOf(mm, 'worry_again').options).toHaveLength(2)
  })

  it('probation: ends on the 30th, no result and nothing of 部長 or day 205', () => {
    const t = allText(mm)
    expect(t).toContain('三十日で、試用期間が終わる')
    expect(t).toContain('結果は、まだわからない')
    for (const w of ['部長', '合格', '本配属', '大丈夫だって']) expect(t, w).not.toContain(w)
  })

  it('is for f-f, m-f and m-m only, with no variants, and meets the authoring minimums', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    for (const [id, n] of Object.entries(p.nodes)) if ('variants' in n) expect(n.variants, id).toBeUndefined()
    const nodes = Object.values(mm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day209.yaml: the slot is at home at 夜, after the f-m slot and before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day209.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day209-fujii', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
