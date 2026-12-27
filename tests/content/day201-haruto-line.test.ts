// Scripted playthrough of the real day201-haruto-line quest (content/quests/day201/haruto-line.yaml). Day 201, 夜 at
// home (Fri 18 June; f-m only, phone): ハルト confirms tomorrow's shopping for his father's present (昼, いつもの改札);
// "anything will do" is the slip; nothing expensive (といっても); her own present posted yesterday; 鈴木さん's exam
// tomorrow (キットカット | in bed by nine); a café afterwards. Repeats g-desho-daro and g-to-ittemo. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day201/haruto-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 201,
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

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, dad: 0 | 1 | 'slip', suzuki: 0 | 1) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_weather', 'h_dad'])
  expect(nodeOf(r)).toBe('c_dad')
  if (dad === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_dad_again')
    r.choose(a)
  } else r.choose(dad)
  walk(r, ['h_budget', 'h_ask'])
  r.choose(a)
  walk(r, ['h_sent', 'h_suzuki'])
  expect(nodeOf(r)).toBe('c_suzuki')
  r.choose(suzuki)
  walk(r, [suzuki === 0 ? 'h_kitkat' : 'h_sleep', 'h_after'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day201-haruto-line playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('choices %s, dad %s, suzuki %s: partner +1, repeats taught, no flags', (a, dad, suzuki) => {
    const r = play(a, dad, suzuki)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-desho-daro', 'g-to-ittemo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: "anything will do" gets a note, then only the two helpful replies', () => {
    const opts = choiceOf(quest, 'c_dad').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(quest, 'c_dad_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only, phone, no 落ちる／すべる, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    for (const w of ['落ち', 'すべ', '滑']) expect(body.includes(w), w).toBe(false)
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day201.yaml: haruto-line is the home 夜 slot after good-luck', () => {
    const day = parseDayYaml(readFileSync('content/days/day201.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day201-haruto-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
