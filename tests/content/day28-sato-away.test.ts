// Scripted playthrough of the real day28-sato-away quest (content/quests/day28/sato-away.yaml) with QuestRunner.
// Day 28 morning: she tells 佐藤さん she'll be away (どのくらい), parcels (sato_keeps_parcels from day 2), もし何かあったら,
// and the year-end goodbye (良いお年を; あけましておめでとう is the slip).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day28/sato-away.yaml', 'utf8')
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day28-sato-away playthrough', () => {
  it('sato_keeps_parcels: she already keeps parcels; どのくらい answers; the polite goodbye', () => {
    const r = new QuestRunner(quest, fresh({ sato_keeps_parcels: true }))
    walk(r, ['intro', 'door'])
    expect(nodeOf(r)).toBe('tell')
    r.choose(0)
    expect(nodeOf(r)).toBe('how_long')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('三日までです')).toEqual({ correct: true })
    walk(r, ['how_long_ok'])
    expect(nodeOf(r)).toBe('travel_q')
    expect(r.submit('遠いです')).toEqual({ correct: false })
    expect(r.submit('新幹線で三時間ぐらいです')).toEqual({ correct: true })
    walk(r, ['travel_ok'])
    expect(nodeOf(r)).toBe('known')
    r.choose(0)
    walk(r, ['warn'])
    expect(nodeOf(r)).toBe('moshi')
    expect(r.submit('大丈夫です')).toEqual({ correct: false })
    expect(r.submit('もし何かあったら、電話してください')).toEqual({ correct: true })
    walk(r, ['number', 'memo', 'bye_sato'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(0)
    walk(r, ['last'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-dono-kurai', 'grammar:g-deshou', 'grammar:g-te-oku']))
  })

  it('no sato_keeps_parcels: she offers; yes sets the flag, no leaves it unset; both rejoin at warn', () => {
    const yes = start('travel_ok')
    walk(yes, ['travel_ok'])
    expect(nodeOf(yes)).toBe('offer')
    yes.choose(0)
    expect(yes.state.flags.sato_keeps_parcels).toBe(true)
    walk(yes, ['offer_yes'])
    expect(nodeOf(yes)).toBe('warn')

    const no = start('travel_ok', { sato_keeps_parcels: false })
    walk(no, ['travel_ok'])
    expect(nodeOf(no)).toBe('offer')
    no.choose(1)
    expect(no.state.flags.sato_keeps_parcels).toBe(false)
    walk(no, ['offer_no'])
    expect(nodeOf(no)).toBe('warn')
  })

  it('slip: あけましておめでとう before New Year gets a note, then only the two year-end greetings', () => {
    const r = start('bye')
    expect(choiceOf('bye').options.filter((o) => o.etiquette).length).toBe(1)
    expect(choiceOf('bye').options[2]?.text.raw).toContain('あけまして')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('bye_again')
    const again = choiceOf('bye_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('良いお年を'))).toBe(true)
    r.choose(1)
    walk(r, ['last'])
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['how_long', 'how_long_ok'],
      ['travel_q', 'travel_ok'],
      ['moshi', 'number'],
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
    ['how_long', '一週間ぐらいです'],
    ['how_long', 'お正月の三日まで'],
    ['how_long', '四、五日です'],
    ['how_long', '一月三日に帰ってきます'],
    ['how_long', '年明けまでです'],
    ['travel_q', '三時間ちょっとかかります'],
    ['travel_q', 'だいたい三時間です'],
    ['moshi', '何かあったら、連絡してください'],
    ['moshi', '電話してもらえると助かります'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['how_long', '長いです'],
    ['how_long', '二週間です'],
    ['travel_q', '五時間です'],
    ['moshi', 'はい'],
    ['moshi', '電話します'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day28-sato-away')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day28.yaml has the quest at home at 朝, first', () => {
    const day = parseDayYaml(readFileSync('content/days/day28.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day28-sato-away', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
