// Scripted playthrough of the real day3-ramen quest (content/quests/day3/ramen.yaml) with QuestRunner.
// Carry-over from earlier days: 好み (day2-code-review), 預かる (day1-konbini, day2-parcel), なかなか (day2-date-plan)
// are taught again here, and so are g-hou-ga (day2-date-plan) and g-nakute-mo-ii (day2-code-review).
// The opening reads the `tanaka` relationship built on days 1–2 (≥4 → 田中先輩 treats), and the small talk reads
// day2-code-review's `asked_tanaka_review_tips` flag.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day3/ramen.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (tanaka = 0, tips = false): StoryState => ({
  day: 3,
  completedToday: [],
  taughtToday: [],
  flags: tips ? { asked_tanaka_review_tips: true } : {},
  relationships: tanaka ? { tanaka } : {},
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
const start = (id: string, tanaka = 0) => new QuestRunner({ ...quest, start: id }, fresh(tanaka))

describe('day3-ramen playthrough', () => {
  it('treat path (tanaka 4, asked for tips): ticket first, 田中先輩 treats, 硬め, review tips, ごちそうさまでした', () => {
    const r = new QuestRunner(quest, fresh(4, true))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('enter', () => {
      r.choose(1) // sits down before buying a ticket: etiquette
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('enter', () => r.choose(0))
    step('treat', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'tanaka' })
      r.advance()
    })
    step('treat_reply', () => r.choose(2)) // declines once
    step('treat_insist', () => r.advance())
    step('treat_reply2', () => {
      const v = r.view()
      if (v.kind !== 'choice') throw new Error('expected a choice')
      expect(v.options.length).toBe(2) // no second decline
      r.choose(0) // お言葉に甘えて
    })
    step('treat_ok', () => r.advance())
    step('machine', () => r.advance())
    step('order', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('味噌ラーメンにします')).toEqual({ correct: true })
    })
    step('offer_big', () => r.choose(0))
    step('firmness', () => expect(r.submit('硬めのほうが好きです')).toEqual({ correct: true }))
    step('staff_ask', () => {
      expect(r.view()).toMatchObject({ kind: 'choice', speaker: '店員' })
      r.choose(0)
    })
    step('staff_ok', () => r.advance())
    step('tips', () => r.advance())
    step('tips_reply', () => r.choose(0))
    step('served', () => r.advance())
    step('slurp', () => r.advance())
    step('leave', () => {
      r.choose(1) // お会計お願いします in a ticket shop: etiquette
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('leave', () => r.choose(0))
    step('staff_bye', () => r.advance())
    step('thank_tanaka', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ごちそうさまでした')).toEqual({ correct: true })
    })
    step('again', () => r.choose(0))
    step('closing', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags.tanaka_treated).toBe(true)
    expect(r.state.relationships.tanaka).toBe(5)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:食券',
        'word:大盛り',
        'word:麺',
        'word:硬め',
        'word:おごる',
        'word:すする',
        'word:ごちそうさま',
        'word:好み', // carried over from day2-code-review
        'word:預かる', // carried over from day1-konbini / day2-parcel
        'word:なかなか', // carried over from day2-date-plan
        'grammar:g-hou-ga', // carried over from day2-date-plan
        'grammar:g-nakute-mo-ii', // carried over from day2-code-review
        'grammar:g-nakanaka-zehi',
      ]),
    )
  })

  it('plain path (no relationship, no tips): own ticket, 大盛り typed, "either is fine", small talk, no thanks scene', () => {
    const r = new QuestRunner(quest, fresh(0))
    r.advance() // arrive
    r.choose(0) // enter: ticket first
    expect(nodeOf(r)).toBe('plain')
    r.advance()
    expect(nodeOf(r)).toBe('machine')
    r.advance()
    expect(r.submit('らーめんのおおもりにします')).toEqual({ correct: true }) // kana works
    expect(nodeOf(r)).toBe('big_ok')
    r.advance()
    expect(r.submit('どっちでもいいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('either')
    r.advance()
    expect(nodeOf(r)).toBe('staff_ask')
    r.choose(1) // 普通で
    r.advance() // staff_ok
    expect(nodeOf(r)).toBe('chat')
    r.advance()
    expect(nodeOf(r)).toBe('served')
    r.advance()
    r.advance() // slurp
    r.choose(0) // ごちそうさまでした
    r.advance() // staff_bye
    expect(nodeOf(r)).toBe('again')
    r.choose(1)
    expect(nodeOf(r)).toBe('closing')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.tanaka_treated).toBeUndefined()
    expect(r.state.taughtToday).toContain('grammar:g-nakanaka-zehi')
    expect(r.state.taughtToday).not.toContain('word:おごる')
  })

  it('the casual やった！ ありがとう！ to a 先輩 is the etiquette slip and loops back', () => {
    const r = new QuestRunner(quest, fresh(4))
    r.advance()
    r.choose(0)
    r.advance() // treat
    expect(nodeOf(r)).toBe('treat_reply')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('treat_reply')
    expect(r.state.relationships.tanaka).toBe(3)
  })

  it('the treat gate: tanaka 3 → plain, tanaka 4 → treat', () => {
    for (const [tanaka, node] of [[3, 'plain'], [4, 'treat']] as const) {
      const r = new QuestRunner(quest, fresh(tanaka))
      r.advance() // arrive
      r.choose(0) // ticket first
      expect(nodeOf(r), `tanaka ${tanaka}`).toBe(node)
    }
  })

  for (const id of ['order', 'firmness', 'thank_tanaka']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id, 4)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['order', 'じゃあ、味噌ラーメンにします'],
    ['order', '私も味噌にします'],
    ['order', 'ラーメンでお願いします'],
    ['order', 'つけ麺がいいです'],
    ['order', '田中さんと同じのにします'],
    ['order', '味噌ラーメン'],
    ['firmness', '私は硬めが好きです'],
    ['firmness', '普通のほうがいいです'],
    ['firmness', '私も硬めのほうが好きです'],
    ['thank_tanaka', '田中さん、ごちそうさまでした'],
    ['thank_tanaka', 'ごちそうさまです'],
    ['thank_tanaka', 'ごちそうさまでした。おいしかったです'],
    ['thank_tanaka', 'ありがとうございます。ごちそうさまでした'],
    ['order', '醤油ラーメンと味玉にします'],
    ['order', 'ラーメンに味玉をつけます'],
    ['order', '味噌ラーメンにしようかな'],
    ['firmness', '普通にします'],
    ['firmness', 'どちらかというと、硬めのほうが好きです'],
    ['firmness', '柔らかめでいいです'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id, 4).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['order', 'はい'],
    ['order', '大盛り'],
    ['firmness', 'はい'],
    ['thank_tanaka', 'はい'],
    ['thank_tanaka', 'おいしかったです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id, 4).submit(answer)).toEqual({ correct: false })
  })

  it('大盛り orders go to the 大盛り branch, the rest to the offer', () => {
    for (const answer of ['味噌ラーメンの大盛りにします', '味噌の大盛りでお願いします', 'じゃあ、つけ麺大盛りにします', '醤油ラーメンの大盛りにします']) {
      const r = start('order')
      expect(r.submit(answer), answer).toEqual({ correct: true })
      expect(nodeOf(r), answer).toBe('big_ok')
    }
    const r = start('order')
    r.submit('ラーメンにします')
    expect(nodeOf(r)).toBe('offer_big')
  })

  it('the ticket machine is a document with prices, 大盛り and the firmness note; the staff offer 硬め／普通／柔らかめ', () => {
    const m = quest.nodes.machine
    if (m?.type !== 'line') throw new Error('machine is not a line')
    expect(m.style).toBe('document')
    for (const s of ['ラーメン', '味噌ラーメン', '大盛り', '＋100円', 'トッピング', '硬さ']) expect(m.text.raw).toContain(s)
    const c = quest.nodes.staff_ask
    if (c?.type !== 'choice') throw new Error('staff_ask is not a choice')
    expect(c.options.map((o) => o.text.raw)).toEqual(['硬めでお願いします。', '普通でお願いします。', '柔らかめでお願いします。'])
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day3-ramen')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day3.yaml plays the ramen lunch at the ラーメン屋 at noon, right after the estimate', () => {
    const day = parseDayYaml(readFileSync('content/days/day3.yaml', 'utf8'))
    expect(day.slots[1]).toMatchObject({ quest: 'day3-estimate' })
    expect(day.slots[2]).toEqual({ quest: 'day3-ramen', location: 'ramen', time: '昼' })
  })
})
