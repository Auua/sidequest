// Scripted playthrough of the real day55-kaiseki quest (content/quests/day55/kaiseki.yaml) with QuestRunner.
// Day 55 night, f-m only: dinner with ハルト in the room at 旅館「やまゆり」 at dinner_time (day55-ryokan), 揚げたて／
// 炊きたて／できたて (Vたて), the typed 揚げたてだから, the soup-bowl lid (etiquette), and 大輔's spring idea.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day55/kaiseki.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 55,
  completedToday: [],
  taughtToday: [],
  flags,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day55-kaiseki playthrough', () => {
  it('dinner_time 1830: the full path, lid back on first time', () => {
    const r = new QuestRunner(quest, fresh({ dinner_time: 1830 }))
    walk(r, ['knock', 'served', 'table', 'staff_explain'])
    expect(nodeOf(r)).toBe('drink')
    r.choose(1)
    walk(r, ['kanpai'])
    expect(nodeOf(r)).toBe('week_talk')
    r.choose(0)
    walk(r, ['tempura'])
    expect(nodeOf(r)).toBe('why_q')
    expect(r.submit('おいしいから')).toEqual({ correct: false })
    expect(r.submit('揚げたてだから')).toEqual({ correct: true })
    walk(r, ['why_ok'])
    expect(nodeOf(r)).toBe('soup')
    r.choose(0)
    walk(r, ['soup_ok', 'rice_staff', 'rice_haruto', 'spring'])
    expect(nodeOf(r)).toBe('spring_choice')
    r.choose(1)
    walk(r, ['spring_reply', 'dessert', 'night'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(26)
    expect(r.state.taughtToday).toContain('grammar:g-tate')
    expect(r.state.flags).toEqual({ dinner_time: 1830 })
    expect(r.state.relationships).toEqual({ partner: 1 })
  })

  it.each([
    [{ dinner_time: 1800 }, 'knock_18'],
    [{ dinner_time: 1900 }, 'knock_19'],
    [{ dinner_time: 1830 }, 'knock'],
    [{}, 'knock'],
  ] as [StoryState['flags'], string][])('dinner_time %o opens at %s, then served', (flags, node) => {
    const r = new QuestRunner(quest, fresh(flags))
    walk(r, [node])
    expect(nodeOf(r)).toBe('served')
  })

  it('slip: the lid turned over gets a note, then the two other options; asking ハルト rejoins at soup_ok', () => {
    expect(choiceOf('soup').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('soup')
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('soup_again')
    const again = choiceOf('soup_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('裏返して'))).toBe(false)
    r.choose(1)
    walk(r, ['soup_ask'])
    expect(nodeOf(r)).toBe('soup_ok')
  })

  it('every spring answer raises partner by 1 and goes to spring_reply', () => {
    for (const i of [0, 1, 2]) {
      const r = start('spring_choice')
      r.choose(i)
      expect(nodeOf(r)).toBe('spring_reply')
      expect(r.state.relationships).toEqual({ partner: 1 })
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const a of inputOf('why_q').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('why_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('why_ok')
      }
    }
  })

  it.each(['揚げたてだからだよ', 'できたてだから', '揚げたばかりだから', 'だって、揚げたてだから', '揚げたてだからかな'])('why_q accepts %s', (answer) => {
    expect(start('why_q').submit(answer)).toEqual({ correct: true })
  })

  it.each(['うん', '揚げたから', '熱いから', '焼きたてだから', '揚げたて'])('why_q rejects %s', (answer) => {
    expect(start('why_q').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day55.yaml has the kaiseki third, as a no-walk slot at the ryokan at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day55.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day55-kaiseki', location: 'away', away: 'ryokan', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', away: 'ryokan', time: '夜' })
  })
})
