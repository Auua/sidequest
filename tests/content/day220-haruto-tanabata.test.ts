// Scripted playthrough of the real day220-haruto-tanabata quest (content/quests/day220/haruto-tanabata.yaml). Day 220,
// 夜 at home (Wed 7 July, 七夕; f-m only; phone): ハルト's starless sky; "told you so" is the slip; the planetarium
// callback; little ハルト cried when it rained (だって〜もん); たとえ見えなくても; the 花火大会 in seventeen days, reading
// hanabi_yukata. Repeats g-datte-mon and g-tatoe-temo. partner +1. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day220/haruto-tanabata.yaml', 'utf8')
let q: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 220,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags, relationships: {} },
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, sky: 0 | 1 | 'slip', yukata?: 'yes' | 'no') => {
  const r = new QuestRunner(q, fresh(yukata ? { hanabi_yukata: yukata } : {}))
  walk(r, ['open', 'h_photo'])
  expect(nodeOf(r)).toBe('c_sky')
  if (sky === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_sky_again')
    r.choose(a)
  } else r.choose(sky)
  walk(r, ['h_planet', 'h_kid'])
  r.choose(a)
  walk(r, ['h_tatoe', 'n_same'])
  r.choose(a)
  walk(r, ['h_us', 'h_hanabi', yukata === 'yes' ? 'h_yukata_yes' : 'h_yukata_plain'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day220-haruto-tanabata playthrough', () => {
  it.each([
    [0, 0, 'yes'],
    [1, 1, 'no'],
    [0, 'slip', undefined],
    [1, 'slip', 'yes'],
  ] as const)('choices %s, sky %s, yukata %s: partner +1, repeats taught, no new flags', (a, sky, yukata) => {
    const r = play(a, sky, yukata)
    expect(r.state.flags).toEqual(yukata ? { hanabi_yukata: yukata } : {})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-datte-mon', 'g-tatoe-temo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the 花火大会 is on the 24th, seventeen days away; no meeting time is fixed', () => {
    expect(textOf('h_hanabi')).toContain('二十四日の花火大会')
    expect(textOf('h_hanabi')).toContain('あと十七日')
    expect(SRC).not.toMatch(/待ち合わせ/)
  })

  it('slip: "told you so"; c_sky_again offers two replies', () => {
    const opts = choiceOf('c_sky').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('だから言ったじゃん')
    expect(choiceOf('c_sky_again').options).toHaveLength(2)
  })

  it('f-m only, phone, unreviewed or ai-checked, authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day220.yaml: haruto-tanabata is the home 夜 slot after ren-tanabata', () => {
    const day = parseDayYaml(readFileSync('content/days/day220.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day220-haruto-tanabata', location: 'home', time: '夜' })
  })
})
