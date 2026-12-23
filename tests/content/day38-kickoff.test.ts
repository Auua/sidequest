// Scripted playthrough of the real day38-kickoff quest (content/quests/day38/kickoff.yaml) with QuestRunner.
// Day 38, the 大川商事 kickoff: 名刺交換, the tea (召し上がる), the schedule (ご覧ください), お～になる, 受身形 as 尊敬語.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day38/kickoff.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 38,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const lineText = (id: string) => {
  const n = quest.nodes[id]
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

describe('day38-kickoff playthrough', () => {
  it('good path: the lobby, the cards, the tea, the schedule, the questions, the goodbye', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'buchou_prep', 'lobby'])
    expect(nodeOf(r)).toBe('greet')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('お待ちしておりました')).toEqual({ correct: true })
    walk(r, ['kobayashi_hello', 'mori_hello', 'to_room'])
    expect(nodeOf(r)).toBe('meishi')
    r.choose(0)
    walk(r, ['card', 'my_card', 'buchou_welcome'])
    expect(nodeOf(r)).toBe('serve')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('どうぞ召し上がってください')).toEqual({ correct: true })
    walk(r, ['tea_line', 'mori_project'])
    expect(nodeOf(r)).toBe('show_doc')
    r.choose(0)
    walk(r, ['schedule', 'kobayashi_q'])
    r.choose(0)
    walk(r, ['buchou_said', 'kobayashi_mail', 'mori_call'])
    r.choose(0)
    walk(r, ['see_off'])
    expect(nodeOf(r)).toBe('bye')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('本日はありがとうございました')).toEqual({ correct: true })
    walk(r, ['buchou_after', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:名刺', 'word:交換', 'word:召し上がる', 'word:ご覧', 'word:予約', 'word:担当',
        'grammar:g-o-ni-naru', 'grammar:g-ukemi-sonkei', 'grammar:g-tokubetsu-sonkeigo', 'grammar:g-gozaimasu']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('the grammar lines show お～になる, 受身形 as 尊敬語 and the special 尊敬語 verbs', () => {
    expect(lineText('buchou_welcome')).toContain('おかけになって')
    expect(lineText('buchou_welcome')).toContain('なさいますか')
    expect(lineText('buchou_said')).toContain('言われたように')
    expect(lineText('buchou_said')).toContain('お聞きになりたい')
    expect(lineText('to_room')).toContain('出された')
    expect(lineText('kobayashi_q')).toContain('ご覧になれますか')
    expect(lineText('kobayashi_q')).toContain('予約される')
    expect(lineText('buchou_prep')).toContain('いらっしゃる')
    expect(lineText('tea_line')).toContain('召し上がって')
    expect(lineText('tea_plain')).toContain('召し上がって')
    expect(lineText('mori_call')).toContain('受けてくださった')
    // uchi/soto: 小林さん names his own boss without a title
    expect(lineText('kobayashi_hello')).toContain('上司の森です')
  })

  it('the card and the schedule are documents (kickoff facts: 森 誠, 納品 二月二十六日)', () => {
    for (const id of ['card', 'schedule']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(id)
      expect(n.style).toBe('document')
    }
    expect(lineText('card')).toContain('課長')
    expect(lineText('card')).toContain('森　誠')
    expect(lineText('schedule')).toContain('二月二十六日（金）')
    expect(lineText('open')).toContain('十時')
    expect(lineText('see_off')).toContain('十一時')
  })

  it.each([
    ['meishi', 'ポケット', 'meishi_again', 'card'],
    ['show_doc', '拝見して', 'show_again', 'schedule'],
  ])('slip at %s: only the option with %s gets a note, then only the two good options', (id, slipText, again, next) => {
    const c = choiceOf(id)
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options[slip]?.text.raw).toContain(slipText)
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of c.options) if (!o.etiquette) expect(o.next).toBe(next)
    const r = start(id)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe(again)
    const a = choiceOf(again)
    expect(a.options.length).toBe(2)
    for (const o of a.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe(next)
      expect(o.text.raw).not.toContain(slipText)
    }
  })

  it('both answers to 小林さん and both replies to 森課長 go on', () => {
    for (const o of choiceOf('answer').options) expect(o.next).toBe('buchou_said')
    for (const o of choiceOf('reply').options) expect(o.next).toBe('see_off')
  })

  it.each(['お茶をどうぞ', 'どうぞ', '飲んでください'])('serve: %s branches to tea_plain, then rejoins at mori_project', (answer) => {
    const r = start('serve')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('tea_plain')
    r.advance()
    expect(nodeOf(r)).toBe('mori_project')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:召し上がる', 'grammar:g-tokubetsu-sonkeigo']))
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet', 'kobayashi_hello'],
      ['serve', 'tea_line'],
      ['bye', 'buchou_after'],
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
    ['greet', 'いつもお世話になっております'],
    ['greet', '大川商事の小林様でいらっしゃいますか'],
    ['greet', 'はじめまして'],
    ['serve', 'お召し上がりください'],
    ['serve', 'どうぞお飲みください'],
    ['bye', 'お気をつけてお帰りください'],
    ['bye', '本日はありがとうございました。今後ともよろしくお願いいたします'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', 'はい'],
    ['greet', 'いらっしゃいませ'],
    ['greet', 'こんにちは'],
    ['serve', 'はい'],
    ['serve', '拝見してください'],
    ['serve', '食べてください'],
    ['bye', 'はい'],
    ['bye', 'さようなら'],
    ['bye', 'じゃあね'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot before the review on day 38', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day38-kickoff')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day38.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day38-kickoff')).toBe(0)
    expect(ids.indexOf('day38-kickoff')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day38-kickoff')).toMatchObject({ location: 'office', time: '昼' })
  })
})
