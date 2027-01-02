// Scripted playthrough of the real day265-beach-evening quest (content/quests/day265/beach-evening.yaml) with
// QuestRunner. Day 265, 夕方 at かもめ浜 (Sat 21 August; station slot away beach; all profiles): the flags come in at 五時,
// a 秋っぽい wind, the empty bottles (the 海の家's bin is the slip), a sand castle (子どもっぽい) half taken by a wave
// (ところが), the sunset, the train just before 七時. f-m with ハルト (partner +1), others with 藤井さん and 美和さん.
// Targets g-ppoi, g-tokoroga on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day265/beach-evening.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 265,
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

const play = (q: CompiledQuest, a: 0 | 1, trash: 1 | 2 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'wind', 'pack'])
  expect(nodeOf(r)).toBe('c_trash')
  if (trash === 'slip') {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['trash_slip'])
    expect(nodeOf(r)).toBe('c_trash_again')
    r.choose(a)
  } else r.choose(trash)
  walk(r, ['trash_ok', 'castle'])
  expect(nodeOf(r)).toBe('c_castle')
  r.choose(a)
  walk(r, ['kodomo', 'build', 'wave', 'laugh', 'sunset', 'quiet'])
  expect(nodeOf(r)).toBe('c_quiet')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day265-beach-evening playthrough', () => {
  it.each([
    [0, 1],
    [1, 2],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choice %s, trash %s: both targets; f-m partner +1, others none', (a, trash) => {
    const [fm, ...others] = all as [CompiledQuest, ...CompiledQuest[]]
    const r = play(fm, a, trash)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-ppoi', 'g-tokoroga']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    for (const q of others) {
      const o = play(q, a, trash)
      expect(o.state.flags).toEqual({})
      expect(o.state.relationships).toEqual({})
      for (const g of ['g-ppoi', 'g-tokoroga']) expect(o.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      expect(teachIds(q, 'wind')).toContain('grammar:g-ppoi')
      expect(teachIds(q, 'kodomo')).toContain('grammar:g-ppoi')
      expect(teachIds(q, 'wave')).toContain('grammar:g-tokoroga')
      for (const id of ['wind', 'wave', 'sunset']) expect(textOf(q, id)).toBe(textOf(fm, id))
      expect(textOf(q, 'kodomo')).toContain('子どもっぽい')
    }
    expect(textOf(fm, 'wind')).toContain('秋っぽくなった')
    expect(textOf(fm, 'wave')).toContain('完成だった。ところが、')
  })

  it('the evening facts: flags in at 五時, swimming ends tomorrow, the train just before 七時', () => {
    for (const q of all) {
      expect(textOf(q, 'open')).toContain('五時')
      expect(textOf(q, 'open')).toContain('明日で最後')
      expect(textOf(q, 'close')).toContain('七時少し前の電車')
    }
  })

  it('f-m with ハルト; others with 藤井さん and 美和さん', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'pack')).toContain('二本')
    expect(textOf(fm, 'quiet')).toContain('お盆の間')
    expect(textOf(fm, 'close')).toContain('ハルトの肩')
    expect(choiceOf(fm, 'c_quiet').options.every((o) => o.effects?.relationships?.partner === 1)).toBe(true)
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'pack')).toContain('三本')
      expect(textOf(q, 'kodomo')).toContain('不器用')
      expect(textOf(q, 'quiet')).toContain('過去問の後半')
      expect(textOf(q, 'close')).toContain('三人とも')
      for (const id of ['pack', 'castle', 'kodomo', 'laugh', 'quiet', 'c_quiet', 'close']) expect(textOf(q, id)).not.toContain('ハルト')
      expect(choiceOf(q, 'c_quiet').options.every((o) => !o.effects)).toBe(true)
    }
  })

  it("slip: the 海の家's bin gets a note, then only the remaining ways", () => {
    for (const q of all) {
      const opts = choiceOf(q, 'c_trash').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[0]?.next).toBe('trash_slip')
      expect(choiceOf(q, 'c_trash_again').options).toHaveLength(2)
    }
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day265.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day265.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day265-beach-evening', location: 'station', away: 'beach', time: '夕方' })
  })
})
