// Scripted playthrough of the real day95-last-lunch quest (content/quests/day95/last-lunch.yaml) with QuestRunner.
// Day 95, 昼 (ruling 4): the team lunch with 田中先輩 the day before the party. Reads tanaka_knows; sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day95/last-lunch.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 95,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day95-last-lunch playthrough', () => {
  it('good path (tanaka_knows unset): the usual, two weeks left, advice, the surprise kept', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'walk', 'tanaka_usual'])
    r.choose(0)
    walk(r, ['nakamura_last', 'tanaka_weeks', 'suzuki_q', 'tanaka_advice', 'tanaka_ask'])
    r.choose(0)
    walk(r, ['tanaka_toast', 'tanaka_tease'])
    r.choose(1)
    walk(r, ['tanaka_pretend', 'pay', 'walk_back', 'back'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['word:送別会', 'word:啓蟄', 'grammar:g-uchi-ni', 'grammar:g-te-oku']))
  })

  it('f-m with tanaka_knows yes: 田中先輩 thanks her quietly; no／unset: straight back', () => {
    const r = start('walk_back', quest, { tanaka_knows: 'yes' })
    walk(r, ['walk_back', 'tanaka_whisper'])
    expect(nodeOf(r)).toBe('back')
    for (const flags of [{ tanaka_knows: 'no' }, {}] as StoryState['flags'][]) {
      const n = start('walk_back', quest, flags)
      walk(n, ['walk_back'])
      expect(nodeOf(n)).toBe('back')
    }
  })

  it('slip: naming the bouquet, 中村さん panics, then only the two cover-ups', () => {
    const c = choiceOf('secret')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    expect(c.options[2]?.text.raw).toContain('花束')
    const r = start('secret')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    walk(r, ['secret_slip'])
    expect(nodeOf(r)).toBe('secret_again')
    expect(choiceOf('secret_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['tanaka_pretend', undefined],
      ['tanaka_pretend', undefined],
    ])
  })

  it('the order and promise choices are both fine', () => {
    for (const id of ['order', 'promise']) expect(choiceOf(id).options.every((o) => !o.etiquette)).toBe(true)
  })

  it('canon lines: two weeks after the party, the toast, 啓蟄, no speech mentioned', () => {
    expect(lineText('tanaka_weeks')).toContain('来週の金曜日までは会社にいる')
    expect(lineText('tanaka_toast')).toContain('僭越ながら')
    expect(lineText('walk_back')).toContain('啓蟄')
    for (const n of Object.values(quest.nodes)) if (n?.type === 'line') expect(n.text.raw).not.toContain('スピーチ」')
    for (const n of Object.values(other.nodes)) if (n?.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it('is compiled for every profile; day 95 slot: office 昼', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day95-last-lunch')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day95.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day95-last-lunch', location: 'office', time: '昼' })
  })
})
