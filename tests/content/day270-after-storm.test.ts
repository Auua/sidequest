// Scripted playthrough of the real day270-after-storm quest (content/quests/day270/after-storm.yaml) with QuestRunner.
// Day 270, 朝 at home (Thu 26 August; all profiles): 台風一過 (三十四度, trains normal). Leaves on the balcony
// (ベランダに出ようとして、足が止まった), 佐藤さん's night (寝ようとした時に, a branch broke by the car park, nobody hurt),
// sweeping (over the railing onto 山口さん's balcony is the slip), the pots and 物干し竿 back out, 心配することはない,
// 全部、今片づけることはない, and 藤井さん at the stairs. Targets g-you-to-suru, g-koto-wa-nai on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day270/after-storm.yaml', 'utf8')
const TARGETS = ['g-you-to-suru', 'g-koto-wa-nai']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 270,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_sky', 'sato_hi'])
  expect(nodeOf(r)).toBe('c_hi')
  r.choose(a)
  walk(r, ['sato_night', 'n_broom'])
  expect(nodeOf(r)).toBe('c_sweep')
  if (slip) {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['sweep_slip'])
    expect(nodeOf(r)).toBe('c_sweep_again')
    r.choose(a)
  } else r.choose(a + 1)
  walk(r, ['n_bag', 'n_pots'])
  expect(nodeOf(r)).toBe('c_worry')
  r.choose(a)
  walk(r, ['sato_calm', 'n_time', 'sato_later'])
  expect(nodeOf(r)).toBe('c_go')
  r.choose(a)
  walk(r, ['sato_bye', 'fujii_stairs', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day270-after-storm playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: both targets, no flags or relationships', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on common nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const where: Record<string, string[]> = {
      'g-you-to-suru': ['open', 'sato_night'],
      'g-koto-wa-nai': ['sato_calm', 'sato_later'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'open')).toContain('出ようとして')
    expect(textOf(fm, 'sato_night')).toContain('寝ようとした時')
    expect(textOf(fm, 'sato_calm')).toContain('心配することはない')
    expect(textOf(fm, 'sato_later')).toContain('片づけることはない')
  })

  it('台風一過: 三十四度, trains normal, nobody hurt; the pots and 物干し竿 back out; no ハルト', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'n_sky')).toContain('台風一過')
    expect(textOf(fm, 'n_sky')).toContain('三十四度')
    expect(textOf(fm, 'n_sky')).toContain('平常どおり')
    expect(textOf(fm, 'sato_night')).toContain('だれにも当たらなくて')
    expect(textOf(fm, 'n_pots')).toContain('物干し竿')
    expect(textOf(fm, 'n_pots')).toContain('すだれ')
    expect(textOf(fm, 'sato_later')).toContain('みどり管理')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
  })

  it('slip: brushing leaves over the railing gets a note, then only the remaining options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_sweep').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[0]?.text.raw).toContain('払い落とす')
    expect(textOf(fm, 'sweep_slip')).toContain('山口さんのベランダ')
    expect(choiceOf(fm, 'c_sweep_again').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day270.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day270.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day270-after-storm', location: 'home', time: '朝' })
  })
})
