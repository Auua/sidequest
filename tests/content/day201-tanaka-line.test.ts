// Scripted playthrough of the real day201-tanaka-line quest (content/quests/day201/tanaka-line.yaml). Day 201, 夜 at
// home (Fri 18 June; profiles f-f, m-f, m-m; phone): 田中先輩 in 横浜 saw the キットカット photo; her own qualification
// (only just on the pass mark); phoning 鈴木さん now is the slip; the player helps with her draft, she sends it for the
// morning; next week's go-live. Repeats g-to-ittemo and g-desho-daro. tanaka +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day201/tanaka-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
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
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, how: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hi', 't_photo'])
  r.choose(a)
  walk(r, ['t_own', 't_worry'])
  expect(nodeOf(r)).toBe('c_how')
  if (how === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_how_again')
    r.choose(a)
  } else r.choose(how)
  walk(r, ['t_draft', 't_ask'])
  r.choose(a)
  walk(r, ['t_fix', 't_msg', 't_sent', 't_honban'])
  r.choose(a)
  walk(r, ['t_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day201-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, how %s: tanaka +1, repeats taught, no flags', (a, how) => {
    for (const q of quests) {
      const r = play(q, a, how)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
      for (const g of ['g-to-ittemo', 'g-desho-daro']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: phoning him now gets a note, then only the two message ideas', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_how').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_how_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles without f-m, phone, no variants, no 落ちる／すべる, authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(SRC.includes('variants:')).toBe(false)
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    for (const w of ['落ち', 'すべ', '滑']) expect(body.includes(w), w).toBe(false)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day201.yaml: tanaka-line is the home 夜 slot after haruto-line', () => {
    const day = parseDayYaml(readFileSync('content/days/day201.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day201-tanaka-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
