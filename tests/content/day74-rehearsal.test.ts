// Scripted playthrough of day74-rehearsal (content/quests/day74/rehearsal.yaml): the holiday self-introduction; つもりで, NをNと言う／Nという.
// Reads and sets no flags.
const SRC = readFileSync('content/quests/day74/rehearsal.yaml', 'utf8')
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 74,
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

describe('day74-rehearsal playthrough', () => {
  it('f-m main path: for his parents', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'plan', 'door'])
    expect(r.submit('です。よろしく')).toEqual({ correct: false })
    expect(r.submit('と申します')).toEqual({ correct: true })
    walk(r, ['mousu'])
    expect(r.submit('青葉システムで働いています')).toEqual({ correct: false })
    expect(r.submit('青葉システムという会社で働いております')).toEqual({ correct: true })
    walk(r, ['work_ok'])
    r.choose(0)
    walk(r, ['naming'])
    expect(r.submit('本日はお招きいただき、ありがとうございます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('yoroshiku')
    expect(r.submit('どうぞよろしくお願いいたします')).toEqual({ correct: true })
    walk(r, ['whole', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:申す', 'word:親父', 'grammar:g-tsumori-de', 'grammar:g-to-iu']))
  })

  it('other profiles: for the 受付 staff at 大川商事', () => {
    const r = new QuestRunner(alone, fresh())
    walk(r, ['open', 'plan', 'door'])
    expect(r.submit('と言います')).toEqual({ correct: true })
    walk(r, ['iimasu', 'mousu'])
    expect(r.submit('予約一覧という画面を担当いたしました')).toEqual({ correct: true })
    walk(r, ['work_ok'])
    r.choose(1)
    walk(r, ['naming'])
    expect(r.submit('本日はお時間をいただき、ありがとうございます')).toEqual({ correct: true })
    expect(r.submit('よろしくお願いします')).toEqual({ correct: true })
    walk(r, ['whole', 'close'])
    expect(r.view().kind).toBe('end')
    expect(lineText('whole', alone)).toContain('参りました')
    expect(lineText('naming', alone)).toContain('「部長の山本」と言う')
    for (const id of Object.keys(alone.nodes)) expect(JSON.stringify(alone.nodes[id])).not.toContain('ハルト')
  })

  it('slip (both profiles): the bare name ハルト / 山本部長, then only the two good options', () => {
    for (const [q, word] of [[quest, 'ハルトには'], [alone, '山本部長と']] as const) {
      const slip = slipOf('call', q)
      expect(choiceOf('call', q).options[slip]?.text.raw).toContain(word)
      const r = start('call', q)
      r.choose(slip)
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
      expect(nodeOf(r)).toBe('call_again')
      expect(choiceOf('call_again', q).options.map((o) => [o.next, o.etiquette])).toEqual([
        ['naming', undefined],
        ['naming', undefined],
      ])
    }
  })

  it.each(['name', 'work', 'thanks', 'yoroshiku'])('%s: every accepted answer in both profile sets', (id) => {
    everyAnswer(id, quest)
    everyAnswer(id, alone)
  })

  it('the grammar is in the lines', () => {
    expect(lineText('open')).toContain('本番のつもりで')
    expect(lineText('door')).toContain('着いたつもりで')
    expect(lineText('door')).toContain('いるつもりで')
    expect(lineText('door', alone)).toContain('いるつもりで')
    expect(lineText('naming')).toContain('「親父」と言う')
    expect(lineText('work_ok')).toContain('という会社')
    expect(lineText('work_ok', alone)).toContain('という画面')
    expect(lineText('plan')).toContain('「申す」「参る」「いたす」')
  })

  it('compiles for every profile; day 74 slots', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day74-rehearsal')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    expect(dayIds(74)).toEqual(['day74-rehearsal', 'day74-errands', 'review'])
  })
})
