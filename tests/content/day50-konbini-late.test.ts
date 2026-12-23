// Scripted playthrough of the real day50-konbini-late quest (content/quests/day50/konbini-late.yaml) with QuestRunner.
// Day 50, 夜: a late dinner after overtime; asking to use the toilet (使役形＋てください／ていただけませんか), 温めますか.
// Reads and sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day50/konbini-late.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 50,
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
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day50-konbini-late playthrough', () => {
  it('good path: the student, the sign, the request, the basket kept, heated bento; no flags set', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    expect(nodeOf(r)).toBe('shelf')
    r.choose(0)
    walk(r, ['student', 'clerk_student', 'need', 'sign'])
    expect(nodeOf(r)).toBe('basket')
    r.choose(0)
    expect(nodeOf(r)).toBe('ask')
    expect(r.submit('トイレに行きます')).toEqual({ correct: false })
    expect(r.submit('すみません、お手洗いを使わせていただけませんか')).toEqual({ correct: true })
    walk(r, ['clerk_ok'])
    r.choose(1)
    walk(r, ['back', 'scan'])
    r.choose(0)
    walk(r, ['clerk_kind'])
    expect(nodeOf(r)).toBe('warm')
    expect(r.submit('お願いします')).toEqual({ correct: true })
    walk(r, ['warm_yes', 'warm_done', 'outside'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:寄る', 'word:奥', 'word:貼り紙', 'word:商品', 'word:預かる', 'word:温める', 'grammar:g-sasete-kudasai', 'grammar:g-nakucha-nakya']),
    )
  })

  it('every bento choice goes to the student', () => {
    expect(choiceOf('shelf').options.map((o) => o.next)).toEqual(['student', 'student', 'student'])
  })

  it('slip: only taking the basket into the toilet gets a note, then only the two good options', () => {
    const basket = choiceOf('basket')
    const slip = basket.options.findIndex((o) => o.etiquette)
    expect(basket.options[slip]?.text.raw).toContain('かごを持ったままトイレに入ろう')
    expect(basket.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('basket')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('basket_again')
    const again = choiceOf('basket_again')
    expect(again.options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      basket.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'ask', undefined]),
    )
  })

  it('not heating it branches to no_warm, then outside', () => {
    const r = start('warm')
    expect(r.submit('そのままで大丈夫です')).toEqual({ correct: true })
    walk(r, ['no_warm'])
    expect(nodeOf(r)).toBe('outside')
  })

  it('the other choices are all fine', () => {
    for (const id of ['shelf', 'keep', 'chat']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('keep').options.map((o) => o.next)).toEqual(['back', 'back'])
    expect(choiceOf('chat').options.map((o) => o.next)).toEqual(['clerk_kind', 'clerk_kind'])
  })

  it('the grammar lines show 使わせてください and the sign forbids unpaid goods', () => {
    expect(lineText('student')).toContain('使わせてください')
    expect(lineText('back')).toContain('使わせてもらえて')
    expect(lineText('sign')).toContain('お会計前の商品を持って、トイレに入らないでください')
    expect(lineText('outside')).toContain('起きなきゃ')
    expect(choiceOf('keep').options[1]?.text.raw).toContain('置かせてください')
  })

  it.each([
    ['ask', 'clerk_ok'],
    ['warm', 'warm_yes'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
    const n = inputOf(id)
    expect(n.accept.length).toBeGreaterThan(0)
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
  })

  it.each(['はい', 'トイレに行きます', 'トイレを使ってください', 'トイレはどこですか', 'こんばんは'])('ask rejects %s', (answer) => {
    expect(start('ask').submit(answer)).toEqual({ correct: false })
  })

  it.each(['いいえ', '温めます', '熱いです'])('warm rejects %s', (answer) => {
    expect(start('warm').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 50 after day50-crunch, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day50-konbini-late')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day50.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day50-konbini-late')).toBe(ids.indexOf('day50-crunch') + 1)
    expect(ids.indexOf('day50-konbini-late')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day50-konbini-late')).toMatchObject({ location: 'konbini', time: '夜' })
  })
})
