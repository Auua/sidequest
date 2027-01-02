// Scripted playthrough of the real day69-ingredients quest (content/quests/day69/ingredients.yaml) with QuestRunner.
// Day 69, 昼 at the supermarket (ruling 5): chocolate ingredients, baking chocolate sold out; いくつ. Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day69/ingredients.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 69,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const everyAnswer = (id: string, next: string) => {
  const n = inputOf(id)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(next)
    }
  }
  for (const b of n.branches ?? []) for (const a of b.accept) {
    const r = start(id)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(b.next)
  }
}

describe('day69-ingredients playthrough', () => {
  it('good path: asks how many are left, buys four of the last six, the mother takes two', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'valentine', 'corner', 'card', 'shelf', 'staff'])
    expect(nodeOf(r)).toBe('ask_left')
    expect(r.submit('まだありますか')).toEqual({ correct: false })
    expect(r.submit('あといくつありますか')).toEqual({ correct: true })
    walk(r, ['staff_left', 'mother'])
    r.choose(0)
    expect(nodeOf(r)).toBe('need')
    expect(r.submit('六枚ください')).toEqual({ correct: false })
    expect(r.submit('四枚お願いします')).toEqual({ correct: true })
    walk(r, ['split', 'cream', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:板チョコ', 'word:品薄', 'word:在庫', 'grammar:g-ikutsu']))
  })

  it('asking the girl first goes through ask_girl to need', () => {
    const r = start('think')
    r.choose(1)
    walk(r, ['ask_girl'])
    expect(nodeOf(r)).toBe('need')
  })

  it('slip: only buying all six gets a note, then only the two good options', () => {
    const think = choiceOf('think')
    const slip = think.options.findIndex((o) => o.etiquette)
    expect(think.options[slip]?.text.raw).toContain('六枚全部')
    expect(think.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('think')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('think_again')
    expect(choiceOf('think_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['need', undefined],
      ['ask_girl', undefined],
    ])
  })

  it('a 何枚 question branches to ask_echo, where the clerk says いくつ', () => {
    const r = start('ask_left')
    expect(r.submit('あと何枚ありますか')).toEqual({ correct: true })
    walk(r, ['ask_echo'])
    expect(nodeOf(r)).toBe('staff_left')
  })

  it('いくつ is in the lines and the clerk asks with it', () => {
    expect(lineText('card')).toContain('いくつ要るかな')
    expect(lineText('ask_echo')).toContain('いくつ残っているか')
    expect(lineText('ask_girl')).toContain('いくつ要るの')
    expect(inputOf('need').text.raw).toContain('いくつお入り用ですか')
    expect(choiceOf('think_again').text?.raw).toContain('レシピのとおりに')
    expect(lineText('valentine')).toBe('今年のバレンタインデーは日曜日に当たる。')
  })

  it('f-m: ハルト and the practice run; other profiles: only the 友チョコ', () => {
    expect(lineText('open')).toContain('ハルト')
    expect(lineText('open')).toContain('練習')
    expect(lineText('close')).toContain('ハルト')
    for (const id of ['open', 'close']) expect(lineText(id, alone)).not.toContain('ハルト')
    expect(lineText('open', alone)).toContain('友チョコ')
  })

  it.each([
    ['ask_left', 'staff_left'],
    ['need', 'split'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => everyAnswer(id, next))

  it.each([
    ['ask_left', 'ありますか'],
    ['ask_left', '四枚ください'],
    ['need', '六枚お願いします'],
    ['need', '二枚ください'],
    ['need', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; day 69 slot: super 昼', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day69-ingredients')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day69.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day69-ingredients', 'day69-handmade', 'day69-wrapping', 'review'])
    expect(day.slots[0]).toMatchObject({ location: 'super', time: '昼' })
  })
})
