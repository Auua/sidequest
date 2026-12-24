// Scripted playthrough of the real day110-haruto-plan quest (content/quests/day110/haruto-plan.yaml).
// Day 110, 夜 at home (Fri 19 Mar; f-m only, LINE): tomorrow's day trip (九時 at the 改札, the 九時十二分 各駅停車) and
// their own 花見 on 3 or 4 April; ハルト: 晴れるんじゃないかな, まだ咲いてないんじゃない？ ("leave it to you" is the slip).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day110/haruto-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 110,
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day110-haruto-plan playthrough', () => {
  it.each([
    [0, 0, 'h_mada', 0],
    [1, 1, 'h_same', 1],
  ])('reply %i, ask %i → %s; partner +1, no flags, んじゃない？ taught', (reply, ask, mid, last) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'h_tomorrow'])
    r.choose(reply)
    walk(r, ['h_weather', 'h_soba', 'h_hanami'])
    r.choose(ask)
    walk(r, [mid, 'h_date'])
    r.choose(last)
    walk(r, ['h_bento', 'h_team', 'h_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-n-ja-nai')
  })

  it('slip: "leave it to you" gets a note, then only the two dates', () => {
    const opts = choiceOf('ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('任せる')
    const r = new QuestRunner({ ...quest, start: 'ask' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('ask_again')
    expect(choiceOf('ask_again').options).toHaveLength(2)
    const targets = [0, 1].map((i) => {
      const s = new QuestRunner({ ...quest, start: 'ask_again' }, fresh())
      s.choose(i)
      return nodeOf(s)
    })
    expect(targets).toEqual(['h_mada', 'h_same'])
  })

  it('the plan: 九時 at the 改札, the 九時十二分 train, 3 or 4 April; んじゃない？ on both paths', () => {
    expect(lineOf('h_tomorrow').text.raw).toContain('九時にいつもの改札')
    expect(lineOf('h_tomorrow').text.raw).toContain('九時十二分の各駅停車')
    expect(lineOf('h_date').text.raw).toContain('四月三日か四日')
    expect(lineOf('h_weather').text.raw).toContain('晴れるんじゃないかな')
    for (const id of ['h_mada', 'h_same']) expect(lineOf(id).text.raw).toContain('まだ咲いてないんじゃない？')
  })

  it('f-m only, phone, meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day110.yaml: home 夜 after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day110.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day110-haruto-plan', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
