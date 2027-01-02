// Scripted playthrough of the real day91-moving-help quest (content/quests/day91/moving-help.yaml) with QuestRunner.
// Day 91, 昼 at 美和さんの新しい部屋 (Sun 28 Feb, all profiles): unpacking with 美和 (f-m: ハルト too); だらけ and
// 切れない; reading the box label (typed); unpacking without asking is the slip. Sets miwa_rest.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day91/moving-help.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 91,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (q: CompiledQuest, startPick: number, offerPick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['arrive', 'miwa_hi', 'sleeve', 'miwa_why'])
  r.choose(0)
  walk(r, ['miwa_mother'])
  r.choose(startPick)
  walk(r, ['label'])
  expect(r.submit('台所の割れ物です')).toEqual({ correct: true })
  walk(r, ['kitchen', 'two_hours', 'miwa_kirenai'])
  r.choose(1)
  walk(r, ['pizza', 'pizza_eat', 'afternoon', 'miwa_end'])
  r.choose(offerPick)
  walk(r, ['miwa_thanks', 'leave'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day91-moving-help playthrough', () => {
  it.each([
    [0, 0, 'help'],
    [1, 1, 'call'],
  ])('start %i, offer %i: sets miwa_rest = %s; both grammar points taught', (s, o, rest) => {
    for (const q of [quest, other]) {
      const r = play(q, s, o)
      expect(r.state.flags).toEqual({ miwa_rest: rest })
      for (const g of ['g-darake', 'g-kirenai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: unpacking without asking gets a note, then only the two ways to ask', () => {
    for (const q of [quest, other]) {
      expect(choiceOf(q, 'start_q').options.filter((o) => o.etiquette).length).toBe(1)
      const r = start(q, 'start_q')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('start_again')
      expect(choiceOf(q, 'start_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'start_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('label')
      }
    }
  })

  it('every accepted answer, in kanji and in kana, reads the label and goes on', () => {
    const node = inputOf(quest, 'where_q')
    expect(node.branches ?? []).toHaveLength(0)
    for (const a of node.accept)
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(quest, 'where_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('kitchen')
      }
  })

  it.each(['寝室です', 'お皿です', '読めません', 'はい', '割れ物注意です', '本です'])('rejects %s', (answer) => {
    expect(start(quest, 'where_q').submit(answer)).toEqual({ correct: false })
  })

  it('the label is shown before it is asked; だらけ and 切れない in the lines', () => {
    expect(lineOf(quest, 'label').text.raw).toContain('「台所・割れ物」')
    expect(lineOf(quest, 'arrive').text.raw).toContain('段ボールだらけ')
    expect(lineOf(quest, 'kitchen').text.raw).toContain('ほこりだらけ')
    expect(lineOf(quest, 'miwa_kirenai').text.raw).toContain('片付け切れない')
    expect(lineOf(quest, 'miwa_kirenai').text.raw).toContain('捨て切れなくて')
    expect(lineOf(quest, 'pizza_eat').text.raw).toContain('食べ切れないほど')
  })

  it('f-m: ハルト helps (partner line, three for pizza); other profiles: no ハルト, two for pizza', async () => {
    expect(lineOf(quest, 'sleeve').speaker).toBe('partner')
    expect(lineOf(quest, 'pizza').text.raw).toContain('三人')
    expect(lineOf(other, 'pizza').text.raw).toContain('二人')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'sleeve').speaker).toBeUndefined()
      for (const n of Object.values(q.nodes)) {
        if (n.type === 'line') expect(n.text.raw, p).not.toContain('ハルト')
        if (n.type === 'choice') for (const o of n.options) expect(o.text.raw).not.toContain('ハルト')
      }
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day91-moving-help')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day91.yaml: away miwa-flat 昼 first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day91.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day91-moving-help', location: 'station', away: 'miwa-flat', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
