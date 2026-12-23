// Scripted playthrough of the real day33-osechi quest (content/quests/day33/osechi.yaml) with QuestRunner.
// Day 33 (元日) morning at the 実家: the New Year greeting, what each おせち dish means (osechi_dish adds 母's line),
// the 祝い箸 slip, Nも when taking more food, then 健太さん's children greeted with くん／ちゃん and their お年玉.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day33/osechi.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 33,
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
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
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

describe('day33-osechi playthrough', () => {
  it('osechi_dish unset: greeting, the meanings, 取り箸, Nも, くん／ちゃん, お年玉', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('おはよう')).toEqual({ correct: false })
    expect(r.submit('あけましておめでとう')).toEqual({ correct: true })
    walk(r, ['greet_reply', 'obaachan_greet', 'box'])
    expect(nodeOf(r)).toBe('meaning')
    r.choose(0)
    walk(r, ['mame', 'datemaki_mean', 'kinton'])
    expect(nodeOf(r)).toBe('hashi')
    r.choose(0)
    walk(r, ['hashi_done'])
    expect(nodeOf(r)).toBe('mo_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('黒豆も食べたい')).toEqual({ correct: true })
    walk(r, ['mo_yes', 'lunch', 'kenta', 'yota'])
    expect(nodeOf(r)).toBe('kids_q')
    expect(r.submit('あけましておめでとう')).toEqual({ correct: false })
    expect(r.submit('陽太くん、さくらちゃん、あけましておめでとう')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('otoshidama')
    r.choose(1)
    walk(r, ['thanks', 'close'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-mo', 'grammar:g-chan-kun', 'grammar:g-te-oku', 'grammar:g-you-ni-mokuteki', 'grammar:g-to-kaite-aru', 'grammar:g-ageru-morau']))
    expect(r.state.flags).toEqual({})
  })

  it('osechi_dish adds 母\'s line: datemaki → two rolls, nishime → plenty; both rejoin at meaning', () => {
    for (const [flags, want] of [
      [{ osechi_dish: 'datemaki' }, 'dish_datemaki'],
      [{ osechi_dish: 'nishime' }, 'dish_nishime'],
      [{}, 'meaning'],
    ] as const) {
      const r = start('box', flags)
      r.advance()
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
      if (want !== 'meaning') {
        r.advance()
        expect(nodeOf(r)).toBe('meaning')
      }
    }
    expect(lineText(quest, 'dish_datemaki')).toContain('二本')
    expect(lineText(quest, 'dish_nishime')).toContain('煮しめも')
  })

  it('slip: the other end of the 祝い箸 gets a note, then only the two good options', () => {
    const r = start('hashi')
    expect(choiceOf('hashi').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('hashi_again')
    const again = choiceOf('hashi_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.every((t) => t.includes('取り箸'))).toBe(true)
    r.choose(1)
    walk(r, ['hashi_done'])
    expect(nodeOf(r)).toBe('mo_q')
  })

  it('branches: without も → mo_plain, bare names → kids_bare; both rejoin', () => {
    const m = start('mo_q')
    expect(m.submit('黒豆を食べたい')).toEqual({ correct: true })
    walk(m, ['mo_plain'])
    expect(nodeOf(m)).toBe('lunch')
    const k = start('kids_q')
    expect(k.submit('陽太、さくら、あけましておめでとう')).toEqual({ correct: true })
    walk(k, ['kids_bare'])
    expect(nodeOf(k)).toBe('otoshidama')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'greet_reply'],
      ['mo_q', 'mo_yes'],
      ['kids_q', 'otoshidama'],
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
    ['greet', '明けましておめでとうございます。今年もよろしくお願いします', 'greet_reply'],
    ['greet', 'お母さん、あけましておめでとう', 'greet_reply'],
    ['mo_q', '数の子も', 'mo_yes'],
    ['mo_q', '黒豆も数の子も食べたい', 'mo_yes'],
    ['mo_q', '栗きんとんがいい', 'mo_plain'],
    ['kids_q', 'さくらちゃん、陽太くん、大きくなったね', 'otoshidama'],
    ['kids_q', 'ようたくん、さくらちゃん、あけましておめでとう', 'otoshidama'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['greet', 'おはよう'],
    ['greet', '良いお年を'],
    ['mo_q', 'うん'],
    ['mo_q', '伊達巻も'],
    ['kids_q', '陽太くん、あけましておめでとう'],
    ['kids_q', '陽太さん、さくらさん、あけましておめでとう'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the children call the player {player}ちゃん, or {player}くん on male profiles', async () => {
    expect(lineText(quest, 'yota')).toContain('{player}ちゃん')
    expect(lineText(quest, 'thanks')).toContain('{player}ちゃん')
    for (const p of ['m-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineText(q, 'yota')).toContain('{player}くん')
      expect(lineText(q, 'thanks')).toContain('{player}くん')
    }
    expect(lineText(await compileFixture(SRC, 'f-f'), 'yota')).toContain('{player}ちゃん')
  }, 120000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day33-osechi')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day33.yaml has the quest away at the 実家 in the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day33.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day33-osechi', location: 'away', away: 'jikka', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'away', time: '夜' })
  })
})
