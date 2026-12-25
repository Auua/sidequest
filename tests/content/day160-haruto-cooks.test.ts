// Scripted playthrough of the real day160-haruto-cooks quest (content/quests/day160/haruto-cooks.yaml).
// Day 160, 夜 at home (Sat 8 May; f-m only): ハルト cooks ハンバーグ and 味噌汁 with his birthday present per
// haruto_gift (knife → the 三徳包丁; apron → the navy apron; bento_box or unset → tomorrow's lunch in the 曲げわっぱ).
// Taking over the cooking is the slip. Partner +1 on taste. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 160,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day160/haruto-cooks.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const GIFT: [Record<string, string>, string[], string][] = [
  [{ haruto_gift: 'knife' }, ['g_knife', 'g_knife2'], 'c_knife'],
  [{ haruto_gift: 'apron' }, ['g_apron', 'g_apron2'], 'c_apron'],
  [{ haruto_gift: 'bento_box' }, ['g_box', 'g_box2'], 'c_box'],
  [{}, ['g_box', 'g_box2'], 'c_box'],
]

const play = (flags: Record<string, string>, gift: string[], close: string, help: number, taste: number, again = 0) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['open', 'h_hi', 'h_menu', ...gift, 'onion'])
  r.choose(help)
  if (help === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    r.choose(again)
  }
  walk(r, ['h_sit', 'h_tip', 'fry', 'h_burnt', 'eat'])
  r.choose(taste)
  walk(r, ['h_relief', 'h_mama', close])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  expect(r.state.relationships.partner).toBe(1)
}

describe('day160-haruto-cooks playthrough', () => {
  for (const [flags, gift, close] of GIFT)
    for (const k of [0, 1])
      it(`haruto_gift ${flags.haruto_gift ?? 'unset'} → ${gift[0]} … ${close}; help ${k}, taste ${k}; partner +1`, () => {
        play(flags, gift, close, k, k)
      })

  for (const again of [0, 1])
    it(`slip: taking over gets a note and his answer, then only two apologies (again ${again})`, () => {
      const opts = choiceOf(quest, 'help').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('私がやったほうが早い')
      expect(choiceOf(quest, 'again').options).toHaveLength(2)
      play({ haruto_gift: 'knife' }, ['g_knife', 'g_knife2'], 'c_knife', 2, 0, again)
    })

  it('the present in the text', () => {
    expect(lineOf(quest, 'g_knife2').text.raw).toContain('三徳包丁')
    expect(lineOf(quest, 'g_apron2').text.raw).toContain('紺のエプロン')
    expect(lineOf(quest, 'c_box').text.raw).toContain('曲げわっぱ')
    expect(lineOf(quest, 'h_menu').text.raw).toContain('ハンバーグ')
  })

  it('f-m only; meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day160.yaml: the ride 昼, then ハルト at home 夜; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day160.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day160-bike-ride' })
    expect(day.slots[1]).toEqual({ quest: 'day160-haruto-cooks', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
