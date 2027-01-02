// Scripted playthrough of the real day118-cafe quest (content/quests/day118/cafe.yaml) with QuestRunner.
// Day 118, 夕方 at the 駅前 café (Sat 27 Mar; f-m only): ハルト and the 花見 plan (Sat 3 Apr, Sun 4 if rain), the お弁当
// (sets bento_request), his birthday the day after the wedding; the wet umbrella is the slip; ば～ほど review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day118/cafe.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 118,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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

const play = (umb: number, pick: number, bento: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open'])
  r.choose(umb)
  if (umb === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['umbrella_slip'])
    expect(nodeOf(r)).toBe('umbrella_again')
    r.choose(pick)
  }
  walk(r, ['seat', 'h_hi', 'h_rain', 'h_plan'])
  r.choose(pick)
  walk(r, ['h_early', 'h_bento'])
  r.choose(bento)
  walk(r, ['h_bento_ok', 'h_wedding', 'back', 'h_birthday'])
  r.choose(pick)
  walk(r, ['h_shy', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day118-cafe playthrough', () => {
  it.each([
    [0, 0, 0, 'tamagoyaki'],
    [1, 1, 1, 'karaage'],
    [2, 0, 2, 'onigiri'],
    [2, 1, 0, 'tamagoyaki'],
  ])('umbrella %i, pick %i, bento %i → bento_request %s; partner +1; ば～ほど reviewed', (umb, pick, bento, flag) => {
    const r = play(umb, pick, bento)
    expect(r.state.flags).toEqual({ bento_request: flag })
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-ba-hodo')
    expect(r.state.taughtToday.filter((t) => t.startsWith('grammar:'))).toEqual(['grammar:g-ba-hodo'])
  })

  it('slip: the dripping umbrella gets a note, then only the stand or the bag', () => {
    const opts = choiceOf('umbrella').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('そのまま')
    expect(choiceOf('umbrella_again').options).toHaveLength(2)
  })

  it('canon: Sat 3 Apr (Sun 4 if rain), 十時 at the usual gates; his birthday the day after the wedding', () => {
    expect(lineOf('h_plan').text.raw).toContain('三日の土曜日')
    expect(lineOf('h_plan').text.raw).toContain('四日の日曜日')
    expect(lineOf('h_early').text.raw).toContain('十時に、いつもの改札')
    expect(lineOf('h_early').text.raw).toContain('行けば行くほど')
    expect(lineOf('h_bento').text.raw).toContain('考えれば考えるほど')
    expect(lineOf('h_birthday').text.raw).toContain('結婚式の次の日って、実は、俺の誕生日')
    expect(lineOf('back').text.raw).toContain('十一日の日曜日の昼')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
