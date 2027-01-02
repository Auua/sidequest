// Scripted playthrough of the real day114-yamaguchi quest (content/quests/day114/yamaguchi.yaml).
// Day 114, 夕方 at home (Tue 23 Mar; all profiles): 山口さん starts part-time at the 市立図書館 in April (Mon 5 Apr; Mon,
// Wed, Fri mornings); calling the job easy is the slip; typed: いつからですか, the library card (two answers). と言うと
// taught on every path. No flags; yamaguchi +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day114/yamaguchi.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 114,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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

describe('day114-yamaguchi playthrough', () => {
  it.each([
    [0, 'いつからですか', '持っていません', 'yama_make'],
    [1, '四月の何日からですか', 'はい、持っています', 'yama_use'],
  ] as const)('pick %i, typed %s / %s → %s; yamaguchi +1, no flags, と言うと taught', (pick, when, card, after) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['home', 'yama_hi', 'yama_news'])
      r.choose(pick)
      walk(r, ['yama_toiuto', 'yama_nervous'])
      r.choose(pick)
      walk(r, ['yama_thanks'])
      expect(nodeOf(r)).toBe('when_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(when)).toEqual({ correct: true })
      walk(r, ['yama_schedule', 'yama_soon', 'yama_206'])
      r.choose(pick)
      expect(nodeOf(r)).toBe('card_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(card)).toEqual({ correct: true })
      walk(r, [after, 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-to-iu-to')
    }
  })

  it('slip: calling the job easy gets a note, then only the two kind words', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'encourage').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('楽そう')
      const r = start(q, 'encourage')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['yama_slip'])
      expect(nodeOf(r)).toBe('encourage_again')
      expect(choiceOf(q, 'encourage_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'encourage_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('yama_thanks')
      }
    }
  })

  it('target and canon in the text', () => {
    expect(lineOf(other, 'yama_news').text.raw).toContain('市立図書館で働くことになった')
    expect(lineOf(other, 'yama_toiuto').text.raw).toContain('図書館と言うと')
    expect(lineOf(other, 'yama_soon').text.raw).toContain('四月と言うと、もうすぐ')
    expect(lineOf(other, 'yama_206').text.raw).toContain('三日と言うと、二〇六に新しい方が来る日')
    expect(lineOf(other, 'yama_schedule').text.raw).toContain('四月五日の月曜日から')
    expect(lineOf(other, 'yama_schedule').text.raw).toContain('朝九時から一時まで')
    expect(choiceOf(other, 'react').options[0]?.text.raw).toContain('図書館と言うと')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day114.yaml: home 夕方 after the call, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day114.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day114-yamaguchi', location: 'home', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
