// Scripted playthrough of the real day28-packing quest (content/quests/day28/packing.yaml) with QuestRunner.
// Day 28 midday: packing with the forecast on TV (きっと／たぶん／もしかしたら); the train named from return_day;
// お年玉 in ポチ袋 (bare notes are the slip); on f-m the gift line is the charger, elsewhere 母's gloves.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day28/packing.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 28,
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
const lineText = (id: string): string => {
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

describe('day28-packing playthrough', () => {
  it('return_day 29: probably fine, it might snow, the envelopes', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29 }))
    walk(r, ['open', 'tv_north', 'tv_other', 'ticket_29'])
    expect(nodeOf(r)).toBe('train_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('たぶん大丈夫')).toEqual({ correct: true })
    walk(r, ['train_ok', 'app'])
    expect(nodeOf(r)).toBe('snow_q')
    expect(r.submit('降る')).toEqual({ correct: false })
    expect(r.submit('もしかしたら降るかもしれない')).toEqual({ correct: true })
    walk(r, ['cold', 'clothes', 'gift', 'otoshidama'])
    expect(nodeOf(r)).toBe('envelope')
    r.choose(1)
    walk(r, ['envelope_done', 'close'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kitto-tabun', 'grammar:g-deshou', 'grammar:g-kamoshiremasen', 'grammar:g-te-oku']))
  })

  it('return_day names the train: 28 the evening after 仕事納め, 30／31 the date, 29 and unset the 29th', () => {
    for (const [flags, want] of [
      [{ return_day: 28 }, 'ticket_28'],
      [{ return_day: 29 }, 'ticket_29'],
      [{ return_day: 30 }, 'ticket_30'],
      [{ return_day: 31 }, 'ticket_31'],
      [{}, 'ticket_29'],
    ] as const) {
      const r = start('tv_other', flags)
      r.advance()
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
      r.advance()
      expect(nodeOf(r)).toBe('train_q')
    }
    expect(lineText('ticket_28')).toContain('仕事納め')
    expect(lineText('ticket_28')).toContain('十時四十分')
    expect(lineText('ticket_29')).toContain('十二月二十九日')
    expect(lineText('ticket_30')).toContain('十二月三十日')
    expect(lineText('ticket_31')).toContain('十二月三十一日')
  })

  it('branches: "may be late" → train_maybe, "probably not" → snow_no; both rejoin', () => {
    const t = start('train_q')
    expect(t.submit('もしかしたら遅れるかもしれない')).toEqual({ correct: true })
    walk(t, ['train_maybe'])
    expect(nodeOf(t)).toBe('train_ok')
    const s = start('snow_q')
    expect(s.submit('たぶん降らない')).toEqual({ correct: true })
    walk(s, ['snow_no'])
    expect(nodeOf(s)).toBe('cold')
  })

  it('slip: bare notes for お年玉 get a note, then only the two envelope options', () => {
    const r = start('envelope')
    expect(choiceOf('envelope').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('envelope_again')
    const again = choiceOf('envelope_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('ポチ袋'))).toBe(true)
    r.choose(0)
    walk(r, ['envelope_done', 'close'])
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['train_q', 'train_ok'],
      ['snow_q', 'cold'],
    ] as const) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['train_q', 'たぶん大丈夫だろう', 'train_ok'],
    ['train_q', '北には行かないから、たぶん大丈夫', 'train_ok'],
    ['train_q', 'きっと大丈夫', 'train_ok'],
    ['train_q', '遅れるかも', 'train_maybe'],
    ['train_q', 'たぶん遅れる', 'train_maybe'],
    ['snow_q', '降るかも', 'cold'],
    ['snow_q', 'たぶん降る', 'cold'],
    ['snow_q', '降らないと思う', 'snow_no'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['train_q', 'うん'],
    ['train_q', 'わからない'],
    ['snow_q', '雪'],
    ['snow_q', '寒い'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the gift line: 母\'s gloves on other profiles, the charger on f-m', async () => {
    expect(lineText('gift')).toContain('充電器')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const g = (await compileFixture(SRC, p)).nodes.gift
      expect(g?.type === 'line' && g.text.raw).toContain('お母さんに買った手袋')
    }
  }, 120000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day28-packing')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day28.yaml has the quest at home at 昼, after day28-sato-away', () => {
    const day = parseDayYaml(readFileSync('content/days/day28.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day28-packing', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
