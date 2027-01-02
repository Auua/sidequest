// Scripted playthrough of the real day30-shinkansen quest (content/quests/day30/shinkansen.yaml) with QuestRunner.
// Day 30 morning: the 新幹線 home. return_day 30／31 opens with the changed-ticket line (ruling 1); 新幹線に乗った to 母;
// reclining without a word is the slip; 今何時ですか to the neighbour; 降りますか？ → 次で降ります.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day30/shinkansen.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 30,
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

describe('day30-shinkansen playthrough', () => {
  it('return_day 29: platform, 駅弁, 乗った, asks before reclining, 今何時ですか, 次で降ります', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29 }))
    walk(r, ['platform', 'car', 'ekiben_think'])
    expect(nodeOf(r)).toBe('ekiben_shop')
    r.choose(0)
    walk(r, ['ekiben_pay', 'board', 'depart'])
    expect(nodeOf(r)).toBe('line_mama')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('新幹線を乗った')).toEqual({ correct: false })
    expect(r.submit('今、新幹線に乗ったよ')).toEqual({ correct: true })
    walk(r, ['mama_ok'])
    expect(nodeOf(r)).toBe('recline')
    r.choose(0)
    walk(r, ['recline_ok', 'tunnel', 'sleep'])
    expect(nodeOf(r)).toBe('ask_time')
    expect(r.submit('今何時？')).toEqual({ correct: false })
    expect(r.submit('すみません、今何時ですか')).toEqual({ correct: true })
    walk(r, ['time_answer'])
    r.choose(0)
    walk(r, ['london_time', 'announce'])
    expect(nodeOf(r)).toBe('get_off_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('はい、次で降ります')).toEqual({ correct: true })
    walk(r, ['get_off', 'off'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ni-noru-wo-oriru', 'grammar:g-ima-nanji', 'grammar:g-tochuu']))
    expect(Object.keys(r.state.flags)).toEqual(['return_day'])
  })

  it('return_day 30／31 open with the changed ticket; 29 and unset start on the platform', () => {
    for (const [flags, want] of [
      [{ return_day: 30 }, 'changed'],
      [{ return_day: 31 }, 'changed'],
      [{ return_day: 29 }, 'platform'],
      [{}, 'platform'],
    ] as const) {
      const r = new QuestRunner(quest, fresh(flags))
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
    }
    expect(lineText('changed')).toContain('おばあちゃん')
    expect(lineText('changed')).toContain('十一時')
    expect(lineText('changed')).toContain('七号車')
    const r = new QuestRunner(quest, fresh({ return_day: 31 }))
    walk(r, ['changed', 'platform'])
  })

  it('slip: reclining without a word gets a note, then only the two other options', () => {
    const r = start('recline')
    expect(choiceOf('recline').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('recline_again')
    const again = choiceOf('recline_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('一気に'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('tunnel')
  })

  it('leaving the seat up skips recline_ok; the second London option also goes on', () => {
    const r = start('recline')
    r.choose(2)
    expect(nodeOf(r)).toBe('tunnel')
    const s = start('london_q')
    s.choose(1)
    expect(nodeOf(s)).toBe('london_time')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['line_mama', 'mama_ok'],
      ['ask_time', 'time_answer'],
      ['get_off_q', 'get_off'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['line_mama', '11時の新幹線に乗ったよ'],
    ['line_mama', '新幹線が出たよ'],
    ['ask_time', '今、何時ですか？'],
    ['ask_time', 'あの、すみません、今何時でしょうか'],
    ['ask_time', '時間を教えてもらえますか'],
    ['get_off_q', '次の駅で降ります'],
    ['get_off_q', 'はい、次です'],
    ['get_off_q', 'すみません、前を通ってもいいですか'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['line_mama', '新幹線を降りた'],
    ['line_mama', '新幹線で乗った'],
    ['ask_time', '何時に着きますか'],
    ['ask_time', '今何時'],
    ['get_off_q', '次で降りる'],
    ['get_off_q', '次で乗ります'],
    ['get_off_q', 'いいえ'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day30-shinkansen')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day30.yaml: the 新幹線 is a station away slot skipped on return_day 28', () => {
    const day = parseDayYaml(readFileSync('content/days/day30.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day30-shinkansen', location: 'station', time: '朝', away: 'shinkansen', if: { flag: 'return_day', notEquals: 28 } })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', time: '夜' })
  })
})
