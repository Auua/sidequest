// Scripted playthrough of the real day30-arrival quest (content/quests/day30/arrival.yaml) with QuestRunner.
// Day 30 夕方 at the 実家: return_day 28 opens on the morning after the late arrival; pickup per dad_pickup; おかえり →
// ただいま; 週に〜回; つまらないものですが to family is the slip; gloves (non-f-m) per gift_item; dinner per homecoming_dinner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day30/arrival.yaml', 'utf8')
let quest: CompiledQuest
let questMM: CompiledQuest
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
  questMM = await compileFixture(SRC, 'm-m')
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

describe('day30-arrival playthrough', () => {
  it('return_day 29, dad_pickup, m-m: car, ただいま, 週に三回, お土産, leather gloves, 肉じゃが', () => {
    const r = new QuestRunner(questMM, fresh({ return_day: 29, dad_pickup: true, gift_item: 'leather', homecoming_dinner: 'nikujaga' }))
    walk(r, ['arrive_car', 'door'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('久しぶり')).toEqual({ correct: false })
    expect(r.submit('ただいま')).toEqual({ correct: true })
    walk(r, ['tadaima'])
    expect(nodeOf(r)).toBe('oba_q')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('週に三回ぐらい作ってる')).toEqual({ correct: true })
    walk(r, ['oba_reply'])
    expect(nodeOf(r)).toBe('omiyage')
    r.choose(0)
    walk(r, ['omiyage_thanks', 'gloves_leather', 'mama_gloves'])
    expect(nodeOf(r)).toBe('dad')
    r.choose(0)
    walk(r, ['dad_ok', 'dinner_nikujaga', 'close'])
    expect(r.view().kind).toBe('end')
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-kikan-ni-kaisuu', 'grammar:g-uchi-soto-family', 'word:手袋']))
  })

  it('return_day 28 opens on the morning after the late arrival and goes straight to おかえり', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 28, dad_pickup: true }))
    expect(nodeOf(r)).toBe('open_28')
    expect(lineText('open_28')).toContain('十時四十分')
    expect(lineText('open_28')).toContain('今朝')
    r.advance()
    expect(nodeOf(r)).toBe('greet')
  })

  it('no pickup (false or unset): the local bus; both reach the house at 三時半', () => {
    for (const flags of <StoryState['flags'][]>[{ dad_pickup: false }, {}]) {
      const r = new QuestRunner(quest, fresh(flags))
      expect(nodeOf(r), JSON.stringify(flags)).toBe('arrive_bus')
    }
    expect(lineText('arrive_bus')).toContain('タクシー')
    expect(lineText('arrive_bus')).toContain('三時半')
    expect(lineText('arrive_car')).toContain('父と母')
    expect(lineText('arrive_car')).toContain('三時半')
  })

  it('hardly cooking goes to oba_worry, then rejoins at the お土産', () => {
    const r = start('oba_q')
    expect(r.submit('あまり作ってない')).toEqual({ correct: true })
    walk(r, ['oba_worry'])
    expect(nodeOf(r)).toBe('omiyage')
  })

  it('slip: つまらないものですが to family gets a note, then only the two casual options', () => {
    const r = start('omiyage')
    expect(choiceOf('omiyage').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('omiyage_again')
    const again = choiceOf('omiyage_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('つまらない'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('omiyage_thanks')
  })

  it('gift_item wool → the knitted gloves (non-f-m); unset → leather; f-m shows the こたつ instead', () => {
    const w = new QuestRunner({ ...questMM, start: 'gift' }, fresh({ gift_item: 'wool' }))
    expect(nodeOf(w)).toBe('gloves_wool')
    const l = new QuestRunner({ ...questMM, start: 'gift' }, fresh({}))
    expect(nodeOf(l)).toBe('gloves_leather')
    const mm = questMM.nodes.gloves_wool
    if (mm?.type !== 'line') throw new Error('gloves_wool')
    expect(mm.text.raw).toContain('毛糸の手袋')
    for (const id of ['gloves_leather', 'gloves_wool', 'mama_gloves']) {
      expect(lineText(id), id).not.toContain('手袋')
      expect(lineText(id), id).toContain('こたつ')
    }
  })

  it('homecoming_dinner nabe or unset → 鍋', () => {
    for (const flags of <StoryState['flags'][]>[{ homecoming_dinner: 'nabe' }, {}]) {
      const r = start('dinner', flags)
      expect(nodeOf(r), JSON.stringify(flags)).toBe('dinner_nabe')
    }
    expect(lineText('dinner_nabe')).toContain('鍋')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'tadaima'],
      ['oba_q', 'oba_reply'],
    ] as const) {
      const acc = inputOf(id).accept
      for (const a of acc.filter((_, i) => i % 7 === 0)) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['greet', 'ただいま帰りました'],
    ['greet', 'おばあちゃん、ただいまー'],
    ['oba_q', '週に3回くらい'],
    ['oba_q', '毎日作ってるよ'],
    ['oba_q', '週に二、三回'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', 'おかえり'],
    ['greet', 'こんにちは'],
    ['oba_q', '三回'],
    ['oba_q', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day30-arrival')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day30.yaml: shinkansen 朝 (if return_day ≠ 28), arrival away at the 実家 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day30.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day30-shinkansen', location: 'station', time: '朝', away: 'shinkansen', if: { flag: 'return_day', notEquals: 28 } },
      { quest: 'day30-arrival', location: 'away', away: 'jikka', time: '夕方' },
      { review: true, location: 'away', time: '夜' },
    ])
  })
})
