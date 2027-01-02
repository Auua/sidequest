// Scripted playthrough of the real day48-grandma-video quest (content/quests/day48/grandma-video.yaml) with QuestRunner.
// Day 48, 夕方 at home: おばあちゃん's first video call (all profiles); ように見える. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day48/grandma-video.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 48,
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
const lineText = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day48-grandma-video playthrough', () => {
  it('kind path: the forehead, typed praise, the garden, spring, hanging up; no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'oba_hello', 'view'])
    expect(nodeOf(r)).toBe('tell')
    r.choose(0)
    walk(r, ['oba_fix'])
    expect(nodeOf(r)).toBe('praise_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('もう慣れているように見えるよ')).toEqual({ correct: true })
    walk(r, ['oba_tired'])
    expect(nodeOf(r)).toBe('tired')
    r.choose(1)
    walk(r, ['oba_worry', 'garden'])
    expect(r.submit('クマのように見えるね')).toEqual({ correct: true })
    walk(r, ['oba_dad', 'mama', 'oba_spring'])
    expect(r.submit('楽しみにしてるね')).toEqual({ correct: true })
    walk(r, ['oba_how'])
    expect(r.submit('青いボタンを押して')).toEqual({ correct: false })
    expect(r.submit('赤いボタンを押せばいいよ')).toEqual({ correct: true })
    walk(r, ['oba_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:ビデオ通話', 'word:映る', 'word:おでこ', 'word:教わる', 'word:かぶる', 'word:雪かき', 'word:慣れる',
        'grammar:g-you-ni-mieru', 'grammar:g-you-ni-naru', 'grammar:g-ba-ii-desuka']),
    )
  })

  it('slip: laughing out loud gets a note, then only the two kind options', () => {
    const tell = choiceOf('tell')
    const slip = tell.options.findIndex((o) => o.etiquette)
    expect(tell.options.filter((o) => o.etiquette).length).toBe(1)
    expect(tell.options[slip]?.text.raw).toContain('大笑い')
    for (const o of tell.options) if (!o.etiquette) expect(o.next).toBe('oba_fix')
    const r = start('tell')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('tell_again')
    const again = choiceOf('tell_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('oba_fix')
    }
  })

  it('tired: all three replies are fine and go to oba_worry', () => {
    expect(choiceOf('tired').options.map((o) => [o.etiquette, o.next])).toEqual([
      [undefined, 'oba_worry'],
      [undefined, 'oba_worry'],
      [undefined, 'oba_worry'],
    ])
  })

  it('ように見える in the lines, snow at both ends', () => {
    expect(lineText('oba_tired')).toContain('疲れているように見える')
    expect(lineText('garden')).toContain('クマのように見える')
    expect(lineText('close')).toContain('慣れたように見えた')
    expect(lineText('oba_worry')).toContain('雪')
    expect(lineText('close')).toContain('雪')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const lists = [
      ['praise_q', 'oba_tired'],
      ['garden_q', 'oba_dad'],
      ['spring_q', 'oba_how'],
      ['hangup_q', 'oba_bye'],
    ] as const
    for (const [id, next] of lists) {
      const list = inputOf(id).accept
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['praise_q', 'まだまだだね'],
    ['garden_q', 'はい'],
    ['spring_q', 'うん'],
    ['hangup_q', '切って'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its home slot (夕方) after the phone plan on day 48, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day48-grandma-video')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day48.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day48-grandma-video')).toBe(ids.indexOf('day48-phone-plan') + 1)
    expect(ids.indexOf('day48-grandma-video')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day48-grandma-video')).toMatchObject({ location: 'home', time: '夕方' })
  })
})
