// Scripted playthrough of the real day102-tanaka-last-week quest (content/quests/day102/tanaka-last-week.yaml).
// Day 102, 昼 at the office (Thu 11 Mar, all profiles): the last handover in the 会議室, 二人きり; the old test server
// whose password nobody knows (辞めたきり, 調べようがない; slip: blaming "why until now?"), 部長's reply (shut it down at
// 年度末), 一度きり, 行ったきり, 感謝の言いようがない; ば〜のに review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day102/tanaka-last-week.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 102,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (react: number, idea: number, mine: number, thanks: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'manual', 'tanaka_manual'])
  r.choose(react)
  walk(r, ['tanaka_server', 'server_doc', 'tanaka_kiri', 'think'])
  r.choose(idea)
  walk(r, ['tanaka_noni', 'chat', 'tanaka_owner'])
  r.choose(mine)
  walk(r, ['tanaka_memory', 'tanaka_yokohama', 'feel'])
  r.choose(thanks)
  walk(r, ['tanaka_laugh', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day102-tanaka-last-week playthrough', () => {
  it('first options: no flags; きり, ようがない and ば〜のに taught', () => {
    const r = play(0, 0, 0, 0)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-kiri', 'g-you-ga-nai', 'g-ba-noni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('second options: same end', () => {
    play(1, 1, 1, 1)
  })

  it('slip: "why until now?" gets a note, then only the two next-step options', () => {
    expect(choiceOf('idea').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('idea')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['idea_slip'])
    expect(nodeOf(r)).toBe('idea_again')
    const again = choiceOf('idea_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('どうして'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('idea_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('tanaka_noni')
    }
  })

  it('canon facts and target lines', () => {
    expect(lineOf('open').text.raw).toContain('二人きり')
    expect(lineOf('open').text.raw).toContain('明日は、田中先輩の最後の出社日')
    expect(lineOf('tanaka_kiri').text.raw).toContain('辞めたきり')
    expect(lineOf('tanaka_kiri').text.raw).toContain('調べようがない')
    expect(lineOf('tanaka_noni').text.raw).toContain('登録しておけばよかったのに')
    expect(lineOf('chat').text.raw).toContain('年度末に止めましょう')
    expect(lineOf('tanaka_memory').text.raw).toContain('一度きり')
    expect(lineOf('tanaka_yokohama').text.raw).toContain('行ったきり')
    expect(lineOf('feel').text.raw).toContain('感謝の言いようがない')
    expect(lineOf('tanaka_laugh').text.raw).toContain('四時')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const male = await compileFixture(SRC, 'm-f')
    const close = male.nodes.close
    expect(close?.type === 'line' && close.text.raw).toContain('僕は')
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day102-tanaka-last-week')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day102.yaml: the office 昼 slot comes before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day102.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day102-tanaka-last-week', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
