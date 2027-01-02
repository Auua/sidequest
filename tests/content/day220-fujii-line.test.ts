// Scripted playthrough of the real day220-fujii-line quest (content/quests/day220/fujii-line.yaml). Day 220, 夜 at
// home (Wed 7 July, 七夕; f-f, m-f, m-m; phone): 藤井さん on 仙台's 七夕 in August (月遅れ, 6–8 August) and her mother's
// だって、七夕は八月だもの; calling it weird is the slip; Friday's pots by the door at about 十時半, no knock, a note;
// the watering rules; the first 新幹線 after 七時 on Saturday. Repeats the day's three targets. fujii +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day220/fujii-line.yaml', 'utf8')
const PROFILES = ['f-f', 'm-f', 'm-m'] as const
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
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, custom: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['f_august', 'f_mother'])
  expect(nodeOf(r)).toBe('c_custom')
  if (custom === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('c_custom_again')
    r.choose(a)
  } else r.choose(custom)
  walk(r, ['f_child', 'f_friday', 'f_late'])
  r.choose(a)
  walk(r, ['f_tatoe', 'f_basil', 'f_note', 'f_train'])
  r.choose(a)
  walk(r, ['f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day220-fujii-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, custom %s: fujii +1, three repeats, no flags', (a, custom) => {
    for (const q of quests) {
      const r = play(q, a, custom)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of ['g-datte-mon', 'g-tatoe-temo', 'g-tewa-ikenai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the controller rulings: pots by the door at about 十時半 on Friday, the watering rules, the first 新幹線 after 七時', () => {
    const q = quests[0]!
    expect(textOf(q, 'f_august')).toContain('八月六日から八日まで')
    expect(textOf(q, 'f_friday')).toContain('十時半ごろ、鉢を二つ')
    expect(textOf(q, 'f_friday')).toContain('ドアの横に置いておきます')
    expect(textOf(q, 'f_basil')).toMatch(/ミニトマトは、朝、たっぷり[\s\S]*土が乾いていたら/)
    expect(textOf(q, 'f_note')).toContain('メモ')
    expect(textOf(q, 'f_train')).toContain('七時すぎの、いちばん早い新幹線')
    expect(SRC).not.toMatch(/鍵を/)
  })

  it('slip: calling it weird; c_custom_again offers two replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_custom').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('変だね')
    expect(choiceOf(q, 'c_custom_again').options).toHaveLength(2)
  })

  it('others only, phone, unreviewed or ai-checked, authoring minimums, no variants', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    for (const n of Object.values(src.nodes)) expect('variants' in n ? n.variants : undefined).toBeUndefined()
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day220.yaml: fujii-line is the home 夜 slot after haruto-tanabata, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day220.yaml', 'utf8'))
    expect(day.slots[3]).toEqual({ quest: 'day220-fujii-line', location: 'home', time: '夜' })
    expect(day.slots[4]).toMatchObject({ review: true })
    expect(day.slots).toHaveLength(5)
  })
})
