// Scripted playthrough of the real day199-yamaguchi quest (content/quests/day199/yamaguchi.yaml) with QuestRunner.
// Day 199, 夜 at グリーンハイツ's postboxes (Wed 16 June; all profiles): 山口さん, the library's 読書感想文 course and the
// 「みんなのおすすめ」 board; the player names a childhood book (three choices, yamaguchi +1). Copying a summary off the
// internet is the slip. g-a-so-bunmyaku repeats on two all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day199/yamaguchi.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 199,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const REPLY = ['r_zukan', 'r_dog', 'r_mukashi'] as const

const play = (q: CompiledQuest, list: 0 | 1, memory: 0 | 1 | 'slip', book: 0 | 1 | 2) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'y_hello'])
  r.choose(list)
  walk(r, ['y_course', 'flyer', 'y_help', 'y_hate'])
  expect(nodeOf(r)).toBe('c_memory')
  if (memory === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_memory'])
    expect(nodeOf(r)).toBe('c_memory_again')
    r.choose(0)
  } else r.choose(memory)
  walk(r, ['y_board'])
  expect(nodeOf(r)).toBe('c_book')
  r.choose(book)
  walk(r, [REPLY[book], 'card', 'y_sono', 'n_write', 'y_fujii', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day199-yamaguchi playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 2],
    [1, 'slip', 0],
  ] as const)('list %s, memory %s, book %s: あの／その taught, yamaguchi +1, no flags', (list, memory, book) => {
    for (const q of quests) {
      const r = play(q, list, memory, book)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-a-so-bunmyaku')
      expect(r.state.taughtToday).toContain('grammar:g-wake-ga-nai')
    }
  })

  it('g-a-so-bunmyaku sits on two all-profile nodes, and the quest has no variants', () => {
    for (const id of ['y_hello', 'y_sono']) for (const q of quests) expect(teachIds(q, id), id).toContain('grammar:g-a-so-bunmyaku')
    expect(SRC.split('\n').some((l) => l.includes('variants:'))).toBe(false)
  })

  it('the slip gets a note, then only the two good options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_memory').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_memory_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
