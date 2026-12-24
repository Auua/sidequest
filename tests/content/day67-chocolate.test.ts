// Scripted playthrough of the real day67-chocolate quest (content/quests/day67/chocolate.yaml) with QuestRunner.
// Day 67, 夕方 at 駅前のデパート (story ruling 5): the team's shared box, then 本命／友チョコ → handmade on Saturday;
// どれ, Adjく／Adjに＋V, Nらしい. Reads no flags; sets office_choco = assorted | bar.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day67/chocolate.yaml', 'utf8')
let quest: CompiledQuest
let ff: CompiledQuest
let male: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 67,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-m')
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

describe('day67-chocolate playthrough', () => {
  it('good path: asks which is good, the assorted box, keeps the receipt, ice pack; office_choco = assorted', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'sign'])
    expect(nodeOf(r)).toBe('staff_hi')
    expect(r.submit('これをください')).toEqual({ correct: false })
    expect(r.submit('会社で配るなら、どれがいいですか')).toEqual({ correct: true })
    walk(r, ['staff_show', 'staff_wrapped', 'staff_bar', 'staff_tin'])
    r.choose(0)
    expect(nodeOf(r)).toBe('receipt')
    r.choose(0)
    expect(nodeOf(r)).toBe('cold_q')
    expect(r.submit('大丈夫です')).toEqual({ correct: false })
    expect(r.submit('二十分ぐらいです')).toEqual({ correct: true })
    walk(r, ['wrapped_up', 'corner', 'price', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ office_choco: 'assorted' })
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(
      expect.arrayContaining(['word:本命チョコ', 'word:保冷剤', 'word:手作り', 'grammar:g-dore', 'grammar:g-adj-adverb', 'grammar:g-rashii-tenkei']),
    )
  })

  it('the bar box sets office_choco = bar', () => {
    expect(choiceOf('pick').options.map((o) => [o.next, o.effects?.flags])).toEqual([
      ['receipt', { office_choco: 'assorted' }],
      ['receipt', { office_choco: 'bar' }],
      ['tin_over', undefined],
    ])
    const r = start('pick')
    r.choose(1)
    expect(r.state.flags).toEqual({ office_choco: 'bar' })
  })

  it('the tin is over budget: tin_over, then only the two boxes that fit', () => {
    const r = start('pick')
    r.choose(2)
    walk(r, ['tin_over'])
    expect(nodeOf(r)).toBe('pick_again')
    expect(choiceOf('pick_again').options.map((o) => [o.next, o.effects?.flags])).toEqual([
      ['receipt', { office_choco: 'assorted' }],
      ['receipt', { office_choco: 'bar' }],
    ])
  })

  it('slip: only throwing the receipt away gets a note, then only the two good options', () => {
    const receipt = choiceOf('receipt')
    expect(receipt.options.filter((o) => o.etiquette).length).toBe(1)
    const slip = receipt.options.findIndex((o) => o.etiquette)
    expect(receipt.options[slip]?.text.raw).toContain('捨てて')
    const r = start('receipt')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('receipt_again')
    expect(choiceOf('receipt_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['cold_q', undefined],
      ['cold_q', undefined],
    ])
  })

  it('staff_hi: a plain おすすめはありますか branches to staff_echo (どれがいいか), then staff_show', () => {
    const r = start('staff_hi')
    expect(r.submit('おすすめはありますか')).toEqual({ correct: true })
    walk(r, ['staff_echo'])
    expect(nodeOf(r)).toBe('staff_show')
  })

  it('the grammar lines show どれ, Adjく／Adjに＋V and Nらしい', () => {
    expect(lineText('arrive')).toContain('バレンタインらしい')
    expect(lineText('sign')).toContain('早く売り切れる')
    expect(lineText('staff_wrapped')).toContain('きれいに包んで')
    expect(lineText('staff_bar')).toContain('小さく割って')
    expect(lineText('staff_tin')).toContain('早く売り切れて')
    expect(lineText('staff_echo')).toContain('どれがいいか')
    expect(lineText('staff_show')).toContain('どれも')
    expect(choiceOf('pick').text?.raw).toContain('どれになさいますか')
  })

  it('profiles: f-m looks at 本命 for ハルト; f-f at 友チョコ for the neighbours; male players hear of 逆チョコ', () => {
    expect(lineText('corner')).toContain('本命チョコ')
    expect(lineText('close')).toContain('ハルト')
    expect(lineText('corner', ff)).toContain('友チョコ')
    expect(lineText('corner', ff)).toContain('佐藤さん')
    expect(lineText('close', ff)).not.toContain('ハルト')
    expect(lineText('corner', male)).toContain('逆チョコ')
    expect(lineText('close', male)).toContain('中島さんち')
    for (const q of [quest, ff, male]) expect(lineText('close', q)).toContain('土曜日に作ろう')
  })

  it.each([
    ['staff_hi', 'staff_show'],
    ['cold_q', 'wrapped_up'],
  ])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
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
  })

  it.each([
    ['staff_hi', 'はい'],
    ['staff_hi', 'これをください'],
    ['staff_hi', 'どっちがいいですか'],
    ['cold_q', 'はい'],
    ['cold_q', '大丈夫です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile; the day 67 slot is station → depato, 夕方', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day67-chocolate')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day67.yaml', 'utf8'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day67-chocolate')).toMatchObject({ location: 'station', away: 'depato', time: '夕方' })
  })
})
