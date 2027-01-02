// Scripted playthrough of the real day35-back quest (content/quests/day35/back.yaml) with QuestRunner.
// Day 35, 夕方 back in town: 佐藤さん's New Year greeting (typed), Vてきました (typed; a plain reply branches to how_plain),
// parcels per sato_keeps_parcels, the お饅頭 (つまらないものですが), 母がよろしく (お母さん is the uchi/soto slip),
// そうですね (typed), and the closing (f-m also messages ハルト).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day35/back.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 35,
  completedToday: [],
  taughtToday: [],
  flags,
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (!n || !('text' in n) || !n.text) throw new Error(`${id} has no text`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day35-back playthrough', () => {
  it('sato_keeps_parcels: greeting, てきました, the parcel, the gift, regards, そうですね, the closing', () => {
    const r = new QuestRunner(quest, fresh({ sato_keeps_parcels: true }))
    walk(r, ['intro', 'sato_hi'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('ただいま')).toEqual({ correct: false })
    expect(r.submit('あけましておめでとうございます。今年もよろしくお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('how_was')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('家族とゆっくりしてきました')).toEqual({ correct: true })
    walk(r, ['how_ok', 'parcel_yes', 'parcel_box'])
    expect(nodeOf(r)).toBe('parcel_thanks')
    r.choose(0)
    expect(nodeOf(r)).toBe('gift')
    r.choose(0)
    walk(r, ['gift_sato'])
    expect(nodeOf(r)).toBe('regards')
    r.choose(0)
    walk(r, ['sato_regards'])
    expect(nodeOf(r)).toBe('sato_fast')
    expect(r.submit('そうですか')).toEqual({ correct: false })
    expect(r.submit('そうですね。あっという間でした')).toEqual({ correct: true })
    walk(r, ['sato_agree'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(1)
    walk(r, ['room', 'message', 'month_end'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-te-kimasu', 'grammar:g-sou-desune', 'grammar:g-uchi-soto-family', 'grammar:g-to-itte-imashita']),
    )
    expect(r.state.flags).toEqual({ sato_keeps_parcels: true })
  })

  it('no sato_keeps_parcels (false or unset): no parcel, straight to the gift', () => {
    for (const flags of [{}, { sato_keeps_parcels: false }] as StoryState['flags'][]) {
      const r = start('parcels', flags)
      walk(r, ['parcel_no'])
      expect(nodeOf(r)).toBe('gift')
    }
  })

  it('a correct reply without てきます branches to how_plain (佐藤さん says it with てきた) and rejoins', () => {
    const r = start('how_was')
    expect(r.submit('楽しかったです')).toEqual({ correct: true })
    expect(textOf(quest, 'how_plain')).toContain('してきた')
    walk(r, ['how_plain'])
    expect(nodeOf(r)).toBe('parcel_no')
  })

  it('slip: お母さん to the neighbour gets a note, then only the two 母 options', () => {
    const r = start('regards')
    expect(choiceOf('regards').options.filter((o) => o.etiquette).length).toBe(1)
    expect(choiceOf('regards').options[2]?.text.raw).toContain('お母さん')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('regards_again')
    const again = choiceOf('regards_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.startsWith('母'))).toBe(true)
    r.choose(1)
    walk(r, ['sato_regards'])
    expect(nodeOf(r)).toBe('sato_fast')
  })

  it('agreeing without そうですね branches to the same reply', () => {
    const r = start('sato_fast')
    expect(r.submit('本当に早かったです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('sato_agree')
  })

  it('f-m also messages ハルト; other profiles only 母', () => {
    expect(textOf(quest, 'message')).toContain('ハルト')
    expect(textOf(other, 'message')).not.toContain('ハルト')
    for (const q of [quest, other]) expect(textOf(q, 'message')).toContain('帰ってきた')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'how_was'],
      ['how_was', 'how_ok'],
      ['sato_fast', 'sato_agree'],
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
    ['greet', '今年もよろしくお願いします'],
    ['greet', 'ただいま戻りました。あけましておめでとうございます'],
    ['how_was', '初詣に行ってきました'],
    ['how_was', 'おかげさまで、のんびりしてきました'],
    ['sato_fast', 'ええ、そうですね'],
    ['sato_fast', 'そうですよね'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', '良いお年を'],
    ['how_was', '行ってきます'],
    ['sato_fast', 'はい'],
    ['sato_fast', 'わかりました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day35-back')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day35.yaml: goodbye at the 実家, then this town slot at home 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day35.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day35-goodbye', location: 'away', away: 'jikka', time: '朝' })
    expect(day.slots[1]).toEqual({ quest: 'day35-back', location: 'home', time: '夕方', spawn: 'station' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
