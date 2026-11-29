// Scripted playthrough of the real day1-line quest (content/quests/day1/line.yaml) with QuestRunner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest, RichText } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const yaml = readFileSync('content/quests/day1/line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({ day: 1, completedToday: [], taughtToday: [], flags, relationships: {}, dayLog: [], dayStart: { flags: {}, relationships: {} } })

beforeAll(async () => {
  quest = await compileFixture(yaml, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}

describe('day1-line playthrough', () => {
  it('is an f-m phone quest with ハルト as the speaker', () => {
    const src = parseQuestYaml(yaml)
    expect(src.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('phone')
    for (const n of Object.values(quest.nodes)) if ((n.type === 'line' || n.type === 'input') && 'speaker' in n) expect(n.speaker).toBe('partner')
  })

  it('pudding + salty path: 既読スルー and keigo mistakes, tells him about the bug, promises to cook, free this weekend, accepts the date', () => {
    const r = new QuestRunner(quest, fresh({ bought_pudding: true, nikujaga_salty: true }))
    const seen: string[] = []
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      seen.push(expected)
      act()
    }
    step('stamp_in', () => r.advance())
    step('kidoku', () => r.advance())
    step('ask_home', () => {
      r.choose(2) // 既読スルー → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('ask_home', () => r.choose(0))
    step('day_q', () => {
      r.choose(2) // office keigo → etiquette, back to the choice
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('day_q', () => r.choose(0))
    step('bug_comfort', () => r.advance())
    step('bug_fixed', () => {
      expect(r.submit('まだ')).toEqual({ correct: false })
      expect(r.submit('うん、直ったよ')).toEqual({ correct: true })
    })
    step('fixed_reply', () => r.advance())
    step('dinner_q', () => {
      expect(r.submit('カレー')).toEqual({ correct: false }) // she made nikujaga
      expect(r.submit('肉じゃが作ったよ')).toEqual({ correct: true })
    })
    step('taste_salty', () => r.choose(0))
    step('salty_tease', () => r.advance())
    step('jealous', () => r.choose(0))
    step('jealous_yes', () => r.advance())
    step('pudding_photo', () => r.choose(0))
    step('pudding_react', () => r.advance())
    step('weekend', () => expect(r.submit('空いてるよ')).toEqual({ correct: true }))
    step('plan', () => expect(r.submit('行きたい！')).toEqual({ correct: true }))
    step('date_set', () => r.advance())
    step('sleepy', () => expect(r.submit('おやすみ、また明日ね')).toEqual({ correct: true }))
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ aquarium_date: true, promised_to_cook: true })
    expect(r.state.flags.weekend_busy).toBeUndefined()
    expect(r.state.relationships.partner).toBe(3)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['word:既読', 'word:スタンプ', 'word:水族館', 'word:今週末', 'word:おやすみ']))
    expect(seen.length).toBeGreaterThanOrEqual(20)
  })

  it('no pudding, not salty: so-so day, teasing, busy this weekend → next weekend, declines → another time', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // stamp_in
    r.advance() // kidoku
    r.choose(1) // sticker back
    expect(nodeOf(r)).toBe('day_q')
    r.choose(1) // まあまあかな
    expect(nodeOf(r)).toBe('so_so')
    r.advance()
    expect(r.submit('にくじゃが')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('taste_ok')
    r.choose(1)
    expect(nodeOf(r)).toBe('jealous')
    r.choose(1) // どうしよっかな
    expect(nodeOf(r)).toBe('jealous_tease')
    r.advance()
    expect(nodeOf(r)).toBe('weekend') // no pudding photo without the pudding
    expect(r.submit('ごめん、予定ある')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('busy')
    r.advance()
    expect(r.state.flags.weekend_busy).toBe(true)
    expect(nodeOf(r)).toBe('plan_next')
    expect(r.submit('また今度ね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('date_later')
    r.advance()
    expect(r.submit('おやすみなさい')).toEqual({ correct: true })
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.aquarium_date).toBeUndefined()
    expect(r.state.flags.promised_to_cook).toBeUndefined()
    expect(r.state.relationships.partner ?? 0).toBe(0)
  })

  it('a polite answer to 空いてる？ is accepted and ハルト teases her for the keigo', () => {
    const r = new QuestRunner({ ...quest, start: 'weekend' }, fresh())
    expect(r.submit('はい、空いてます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('keigo_tease')
    r.advance()
    expect(nodeOf(r)).toBe('plan')
  })

  const inputOf = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'input') throw new Error(`${id} is not an input`)
    return n
  }
  const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
  const resolve = (id: string) => (quest.nodes[id]?.type === 'branch' ? nodeOf(start(id)) : id)

  for (const id of ['bug_fixed', 'dinner_q', 'weekend', 'plan', 'plan_next', 'sleepy']) {
    it(`${id}: every answer, in kanji and in kana, goes where its list says`, () => {
      const n = inputOf(id)
      const lists = [{ accept: n.accept, next: n.next }, ...(n.branches ?? [])]
      for (const l of lists) {
        for (const a of l.accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
            expect(nodeOf(r), `${id}: ${typed}`).toBe(resolve(l.next))
          }
        }
      }
    })
  }

  it('no answer is in two lists of the same input', () => {
    for (const n of Object.values(quest.nodes)) {
      if (n.type !== 'input') continue
      const all = [n.accept, ...(n.branches ?? []).map((b) => b.accept)].flat().map((a) => a.readingNorm)
      expect(new Set(all).size, n.text.raw).toBe(all.length)
    }
  })

  it.each([
    ['weekend', 'いいね！'],
    ['weekend', '空いてるけど、どうしたの？'],
    ['weekend', '土曜なら空いてるよ'],
    ['weekend', 'ごめん、今週末はちょっと…'],
    ['plan', '行きたい！'],
    ['plan', 'いいね、行こう！'],
    ['plan', 'うん、いいよ'],
    ['plan', '行く行く！'],
    ['plan', '誘ってくれてありがとう！'],
    ['plan', 'ごめん、また今度'],
    ['sleepy', 'おやすみー'],
    ['sleepy', 'おやすみ、また明日'],
    ['bug_fixed', '直ったよ！'],
    ['dinner_q', '肉じゃがだよ'],
    ['dinner_q', '肉じゃが作ってみたよ'],
    ['bug_fixed', '修正したよ'],
    ['sleepy', 'おやすみ、いい夢見てね'],
    ['sleepy', '私もそろそろ寝る、おやすみ'],
    ['weekend', '土日空いてるよ'],
    ['weekend', '今のところ空いてる'],
    ['plan', 'いいの？行きたい！'],
    ['plan', 'いつ行く？'],
  ])('%s handles %s', (id, answer) => {
    const r = start(id)
    const res = r.submit(answer)
    // いいね on its own after 空いてる？ is not an answer to the question.
    if (answer === 'いいね！') expect(res).toEqual({ correct: false })
    else expect(res).toEqual({ correct: true })
  })

  it.each([
    '忙しい', 'ちょっと忙しい', 'ごめん、忙しい', 'ごめん、忙しいんだ', '無理', 'ごめん、無理', 'ごめん、無理かも', 'ごめん、仕事がある',
    'ごめん、予定あるの', 'ごめん、用事あるんだ', 'ごめんなさい、予定がある', 'ごめんね、予定あるんだ',
    '予定があります', 'すみません、予定があります', 'すみません、今週末はちょっと',
  ])('weekend: "%s" is busy and moves the date to next weekend', (answer) => {
    const r = start('weekend')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('busy')
  })

  it.each(['ごめん、無理', 'ごめん、行けないや', 'ごめん、その日はちょっと', '来週末も予定ある', 'ごめん、来週末も無理'])('plan_next: "%s" declines', (answer) => {
    const r = start('plan_next')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('date_later')
  })

  it('a bare はい to 空いてる？ is an ordinary yes, not a keigo tease', () => {
    const r = start('weekend')
    expect(r.submit('はい')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('plan')
  })

  it('大丈夫 after the invitation is ambiguous and goes in neither list', () => {
    expect(start('plan').submit('大丈夫')).toEqual({ correct: false })
    expect(start('plan_next').submit('大丈夫')).toEqual({ correct: false })
  })

  it('every speaking node has the full hint ladder and the quest meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    expect(nodes.some((n) => n.type === 'branch' && 'flag' in n.if && n.if.flag === 'bought_pudding')).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  })

  const reading = (rt: RichText | undefined, surface: string) => rt?.tokens.find((k) => k.surface === surface)?.reading
  const node = (id: string) => {
    const n = quest.nodes[id]
    if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
    return n
  }

  it('既読 is taught on a ハルト line that contains it (the review card needs it in the text)', () => {
    const k = node('kidoku')
    expect(k.text?.raw).toContain('既読')
    expect(k.teachIds).toContain('word:既読')
    expect(reading(k.text, '既読')).toBe('きどく')
  })

  it('kuromoji misreadings are fixed', () => {
    const ask = node('ask_home')
    if (ask.type !== 'choice') throw new Error('ask_home is not a choice')
    expect(reading(ask.text, '家')).toBe('うち')
    expect(reading(ask.options[2]?.text, '既読')).toBe('きどく')
    expect(reading(ask.options[2]?.etiquette?.ja, 'LINE')).toBe('らいん')
    expect(reading(ask.options[2]?.etiquette?.ja, '既読スルー')).toBe('きどくするー')
    expect(reading(node('dinner_q').text, '晩ご飯')).toBe('ばんごはん')
    expect(reading(node('weekend').text, '今週末')).toBe('こんしゅうまつ')
    expect(reading(node('plan_next').text, '来週末')).toBe('らいしゅうまつ')
    expect(reading(node('keigo_tease').text, '急に')).toBe('きゅうに')
    expect(reading(node('stamp_out').hints.note, '日本')).toBe('にほん')
    expect(inputOf('plan').accept.find((a) => a.raw === '行く行く')?.readingNorm).toBe('いくいく')
  })
})
