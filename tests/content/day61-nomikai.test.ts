// Scripted playthrough of the real day61-nomikai quest (content/quests/day61/nomikai.yaml) with QuestRunner.
// Day 61, 夜: a small drinks with 田中先輩 and 鈴木さん at まるや; ご注文は？, ようです review.
// Sets nomikai_drink (soft | alcohol). Reads none.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day61/nomikai.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 61,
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
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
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

describe('day61-nomikai playthrough', () => {
  it('good path: a soft drink, waiting for the 乾杯, the talk, paying 2,500円; flag set', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'seat', 'menu', 'staff_ask', 'tanaka_order'])
    expect(nodeOf(r)).toBe('drink')
    expect(r.submit('なんでもいいです')).toEqual({ correct: false })
    expect(r.submit('ウーロン茶をお願いします')).toEqual({ correct: true })
    walk(r, ['drink_soft'])
    expect(nodeOf(r)).toBe('drinks_come')
    r.choose(0)
    walk(r, ['kanpai', 'food'])
    expect(nodeOf(r)).toBe('food_pick')
    r.choose(0)
    walk(r, ['staff_confirm', 'suzuki_yukino', 'tanaka_tease'])
    expect(nodeOf(r)).toBe('deflect')
    r.choose(1)
    walk(r, ['tanaka_laugh', 'suzuki_review', 'suzuki_thanks'])
    expect(nodeOf(r)).toBe('praise')
    r.choose(0)
    walk(r, ['tanaka_memory', 'suzuki_blush', 'time_up', 'pay'])
    expect(nodeOf(r)).toBe('pay_choice')
    r.choose(0)
    walk(r, ['outside'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ nomikai_drink: 'soft' })

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    expect(taught).toEqual(
      expect.arrayContaining(['word:お通し', 'word:盛り合わせ', 'word:以上', 'word:ずつ', 'word:多め', 'grammar:g-gochuumon-wa', 'grammar:g-you-desu']),
    )
  })

  it.each(['生でお願いします', 'ハイボール', 'レモンサワーにします', '私も同じもので'])('an alcoholic drink (%s) branches to drink_alcohol and sets nomikai_drink = alcohol', (answer) => {
    const r = start('drink')
    expect(r.submit(answer)).toEqual({ correct: true })
    walk(r, ['drink_alcohol'])
    expect(nodeOf(r)).toBe('drinks_come')
    expect(r.state.flags).toEqual({ nomikai_drink: 'alcohol' })
  })

  it('every drink on the menu is orderable', () => {
    for (const d of ['生ビール', 'ハイボール', 'レモンサワー', 'ウーロン茶', 'オレンジジュース']) {
      expect(lineText('menu')).toContain(d)
      expect(start('drink').submit(`${d}をお願いします`), d).toEqual({ correct: true })
    }
  })

  it('slip: only drinking before the 乾杯 gets a note, then only the two good options', () => {
    const c = choiceOf('drinks_come')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options[slip]?.text.raw).toContain('先に一口だけ飲んじゃおう')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('drinks_come')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('drinks_again')
    expect(choiceOf('drinks_again').options.map((o) => [o.text.raw, o.next, o.etiquette])).toEqual(
      c.options.filter((o) => !o.etiquette).map((o) => [o.text.raw, 'kanpai', undefined]),
    )
  })

  it('offering an even split goes through tanaka_insist, then outside', () => {
    const r = start('pay_choice')
    r.choose(1)
    walk(r, ['tanaka_insist'])
    expect(nodeOf(r)).toBe('outside')
  })

  it('the other choices are all fine', () => {
    for (const id of ['food_pick', 'deflect', 'praise', 'pay_choice']) for (const o of choiceOf(id).options) expect(o.etiquette, id).toBeUndefined()
    expect(choiceOf('food_pick').options.map((o) => o.next)).toEqual(['staff_confirm', 'staff_confirm', 'staff_confirm'])
    expect(choiceOf('deflect').options.map((o) => o.next)).toEqual(['tanaka_laugh', 'tanaka_laugh'])
  })

  it('ruling 1: f-m hints at a companion (she dodges); other profiles went alone', () => {
    expect(lineText('tanaka_tease')).toContain('誰と行ったのか')
    expect(lineText('tanaka_laugh')).toContain('ごまかした')
    expect(lineText('tanaka_tease', alone)).toContain('一人で温泉')
    expect(lineText('tanaka_laugh', alone)).not.toContain('ごまかした')
    for (const q of [quest, alone]) for (const id of ['tanaka_tease', 'tanaka_laugh']) expect(lineText(id, q)).not.toContain('ハルト')
  })

  it('the grammar lines show ご注文は and ようです; the bill adds up', () => {
    expect(lineText('staff_ask')).toContain('ご注文は')
    expect(lineText('food')).toContain('ご注文は')
    expect(lineText('staff_confirm')).toContain('ご注文は、以上で')
    expect(lineText('suzuki_yukino')).toContain('楽しかったようですね')
    expect(lineText('time_up')).toContain('九千円')
    expect(lineText('pay')).toContain('私が四千円、二人は二千五百円ずつ')
  })

  it.each([['drink', 'drink_soft']])('every accepted answer of %s, in kanji and in kana, goes on', (id, next) => {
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

  it.each(['はい', 'なんでもいいです', 'おまかせします', 'お水', 'いいえ'])('drink rejects %s', (answer) => {
    expect(start('drink').submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot on day 61 at まるや 夜, after day61-ehomaki, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day61-nomikai')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day61.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day61-nomikai')).toBe(ids.indexOf('day61-ehomaki') + 1)
    expect(ids.indexOf('day61-nomikai')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day61-nomikai')).toMatchObject({ location: 'station', away: 'izakaya', time: '夜' })
  })
})
