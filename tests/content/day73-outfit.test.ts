// Scripted playthrough of day73-outfit (content/quests/day73/outfit.yaml): after the dentist, the clothes shop; どんなに〜ても, っぽい.
// Reads and sets no flags.
const SRC = readFileSync('content/quests/day73/outfit.yaml', 'utf8')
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

describe('day73-outfit playthrough', () => {
  it('f-m main path: a dress for his parents, face cover used, これにします', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'think'])
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('ワンピースを探しています')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('explain')
    r.choose(0)
    walk(r, ['clerk_react', 'show1', 'first_look'])
    expect(r.submit('もう少し大人っぽいのはありますか')).toEqual({ correct: true })
    walk(r, ['show2'])
    r.choose(0)
    walk(r, ['in_room', 'clerk_check'])
    expect(r.submit('これにします')).toEqual({ correct: true })
    walk(r, ['price', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(expect.arrayContaining(['word:子どもっぽい', 'word:丈', 'grammar:g-ppoi', 'grammar:g-donna-ni-temo']))
  })

  it('other profiles: a navy jacket for the client visit', () => {
    const r = new QuestRunner(alone, fresh())
    walk(r, ['open', 'think'])
    expect(r.submit('ジャケットを探しています')).toEqual({ correct: true })
    r.choose(1)
    walk(r, ['clerk_react', 'show1', 'first_look'])
    expect(r.submit('ほかのはありますか')).toEqual({ correct: true })
    walk(r, ['clerk_other', 'show2'])
    r.choose(1)
    walk(r, ['in_room', 'clerk_check'])
    expect(r.submit('もう少し考えます')).toEqual({ correct: true })
    walk(r, ['think_more', 'price', 'close'])
    expect(r.view().kind).toBe('end')
    expect(lineText('show2', alone)).toContain('紺のジャケット')
    expect(lineText('price', alone)).toContain('一万四千九百円')
    expect(lineText('price')).toContain('一万二千九百円')
    for (const id of Object.keys(alone.nodes)) expect(JSON.stringify(alone.nodes[id])).not.toContain('ハルト')
  })

  it('just looking branches to just_look and back to explain', () => {
    const r = start('look_for')
    expect(r.submit('見ているだけです')).toEqual({ correct: true })
    walk(r, ['just_look'])
    expect(nodeOf(r)).toBe('explain')
  })

  it('slip: refusing the face cover, then only the two good options', () => {
    const slip = slipOf('cover')
    expect(choiceOf('cover').options[slip]?.text.raw).toContain('すぐ脱ぎます')
    const r = start('cover')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('cover_again')
    expect(choiceOf('cover_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['in_room', undefined],
      ['in_room', undefined],
    ])
  })

  it.each(['look_for', 'adult', 'decide'])('%s: every accepted answer in both profile sets', (id) => {
    everyAnswer(id, quest)
    everyAnswer(id, alone)
  })

  it('profile answers: f-m takes ワンピース, others ジャケット; f-m "a longer one" branches', () => {
    expect(start('look_for', alone).submit('ワンピースを探しています')).toEqual({ correct: false })
    expect(start('decide', alone).submit('このワンピースにします')).toEqual({ correct: false })
    const r = start('adult')
    expect(r.submit('もう少し長いのはありますか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('clerk_other')
    expect(start('adult', alone).submit('もう少し長いのはありますか')).toEqual({ correct: false })
  })

  it('the grammar is in the lines', () => {
    expect(lineText('open')).toContain('どんなに疲れていても')
    expect(lineText('think')).toContain('どんなに考えても')
    expect(lineText('in_room')).toContain('どんなに寒くても')
    expect(lineText('first_look')).toContain('子どもっぽい')
    expect(lineText('first_look', alone)).toContain('学生っぽい')
    expect(lineText('show2')).toContain('春っぽい')
    expect(lineText('show2', alone)).toContain('春っぽい')
  })

  it('compiles for every profile', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day73-outfit')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day73.yaml', 'utf8'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day73-outfit')).toMatchObject({ location: 'station', away: 'clothes-shop', time: '夕方' })
  })
})
