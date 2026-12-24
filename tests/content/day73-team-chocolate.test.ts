// Scripted playthrough of day73-team-chocolate (content/quests/day73/team-chocolate.yaml): the team's box, といっても.
// Reads office_choco (assorted | bar; unset → assorted) and tanaka_knows (f-m); sets none.
const SRC = readFileSync('content/quests/day73/team-chocolate.yaml', 'utf8')
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 73,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
let quest: CompiledQuest
let alone: CompiledQuest
beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const node = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (!n) throw new Error(`no node ${id}`)
  return n
}
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const inputOf = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer (raw and reading) goes to next; every branch answer to its branch. */
const everyAnswer = (id: string, q: CompiledQuest) => {
  const n = inputOf(id, q)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id, q)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(n.next)
    }
  }
  for (const b of n.branches ?? []) for (const a of b.accept) {
    const r = start(id, q)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(b.next)
  }
}
const slipOf = (id: string, q: CompiledQuest = quest) => {
  const c = choiceOf(id, q)
  expect(c.options.filter((o) => o.etiquette).length).toBe(1)
  return c.options.findIndex((o) => o.etiquette)
}
const dayIds = (day: number) => parseDayYaml(readFileSync(`content/days/day${day}.yaml`, 'utf8')).slots.map((s) => ('quest' in s ? s.quest : 'review'))

describe('day73-team-chocolate playthrough', () => {
  it('f-m main path: assorted box (unset), homemade chocolate, a secret, 田中先輩 reins 中村さん in', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'nakamura_news', 'tanaka_box', 'suzuki_q', 'box_assorted'])
    r.choose(0)
    walk(r, ['tanaka_diet', 'suzuki_return', 'nakamura_ans'])
    r.choose(0)
    walk(r, ['tezukuri'])
    r.choose(0)
    walk(r, ['tanaka_stop', 'dentist', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['word:詰め合わせ', 'word:本命', 'grammar:g-to-ittemo']))
  })

  it('office_choco: bar → box_bar, assorted → box_assorted', () => {
    const bar = start('box', quest, { office_choco: 'bar' })
    expect(nodeOf(bar)).toBe('box_bar')
    expect(lineText('box_bar')).toContain('板チョコが三枚')
    const as = start('box', quest, { office_choco: 'assorted' })
    expect(nodeOf(as)).toBe('box_assorted')
    expect(lineText('box_assorted')).toContain('二十個入りの詰め合わせ')
  })

  it('tanaka_knows: yes → tanaka_smile; no or unset → tanaka_stop', () => {
    for (const [flags, want] of [[{ tanaka_knows: 'yes' }, 'tanaka_smile'], [{ tanaka_knows: 'no' }, 'tanaka_stop'], [{}, 'tanaka_stop']] as const) {
      const r = start('honmei', quest, flags)
      r.choose(1)
      expect(nodeOf(r)).toBe(want)
      r.advance()
      expect(nodeOf(r)).toBe('dentist')
    }
  })

  it('slip: bringing up 田中先輩\'s visit, then only the two good options (f-m and others)', () => {
    for (const [q, first] of [[quest, 'tezukuri'], [alone, 'yuujin']] as const) {
      const slip = slipOf('nakamura_plans', q)
      expect(choiceOf('nakamura_plans', q).options[slip]?.text.raw).toContain('ご実家')
      const r = start('nakamura_plans', q)
      r.choose(slip)
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
      expect(nodeOf(r)).toBe('plans_again')
      expect(choiceOf('plans_again', q).options.map((o) => [o.next, o.etiquette])).toEqual([
        [first, undefined],
        ['nonbiri', undefined],
      ])
    }
  })

  it('other profiles: 友チョコ path and the relaxed weekend; no ハルト anywhere', () => {
    const r = start('nakamura_plans', alone)
    r.choose(0)
    walk(r, ['yuujin', 'dentist', 'close'])
    expect(r.view().kind).toBe('end')
    const n = start('nakamura_plans', alone)
    n.choose(1)
    walk(n, ['nonbiri', 'dentist'])
    expect(lineText('close', alone)).not.toContain('土曜日')
    expect(lineText('close')).toContain('土曜日に着ていく服')
    for (const id of Object.keys(alone.nodes)) expect(JSON.stringify(alone.nodes[id])).not.toContain('ハルト')
  })

  it('といっても is in the lines; the dentist at 四時半 is named', () => {
    expect(lineText('tanaka_diet')).toContain('ダイエット中といっても')
    expect(lineText('nakamura_ans')).toContain('チョコといっても')
    expect(lineText('tezukuri')).toContain('簡単といっても')
    expect(choiceOf('nakamura_plans').options[0]?.text.raw).toContain('手作りといっても、簡単なもの')
    expect(lineText('close')).toContain('四時半')
  })

  it('compiles for every profile; day 73 slots', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day73-team-chocolate')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    expect(dayIds(73)).toEqual(['day73-team-chocolate', 'day73-outfit', 'review'])
  })
})
