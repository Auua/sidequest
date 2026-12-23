// Scripted playthrough of the real day29-shigoto-osame quest (content/quests/day29/shigoto-osame.yaml) with QuestRunner.
// Day 29, 仕事納め: the client's year-end call (お～ください, ご＋漢語, ございます／よろしいでしょうか), thanks for the year
// to the team, 部長's closing words, 良いお年を.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day29/shigoto-osame.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 29,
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
const lineText = (id: string) => {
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

describe('day29-shigoto-osame playthrough', () => {
  it('good path: the phone, the message, the memo, thanks to the team, 部長, the close', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open'])
    expect(nodeOf(r)).toBe('pickup')
    r.choose(0)
    walk(r, ['client_hello'])
    expect(nodeOf(r)).toBe('greet_back')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('いつもお世話になっております')).toEqual({ correct: true })
    walk(r, ['hold'])
    expect(nodeOf(r)).toBe('tell_out')
    r.choose(0)
    walk(r, ['client_msg', 'client_more'])
    expect(nodeOf(r)).toBe('confirm_name')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('大川商事の小林様でよろしいでしょうか')).toEqual({ correct: true })
    walk(r, ['client_bye'])
    expect(nodeOf(r)).toBe('say_bye')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('良いお年をお迎えください')).toEqual({ correct: true })
    walk(r, ['memo'])
    expect(nodeOf(r)).toBe('buchou_back')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('小林さんが、来年もよろしくお願いしますとおっしゃっていました')).toEqual({ correct: true })
    walk(r, ['buchou_reply'])
    expect(nodeOf(r)).toBe('to_tanaka')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('一年間お世話になりました')).toEqual({ correct: true })
    walk(r, ['tanaka_thanks', 'tanaka_reply', 'suzuki'])
    expect(nodeOf(r)).toBe('suzuki_reply')
    r.choose(0)
    walk(r, ['nakamura', 'buchou_speech'])
    expect(nodeOf(r)).toBe('to_buchou')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('一年間大変お世話になりました')).toEqual({ correct: true })
    walk(r, ['buchou_last', 'close'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:仕事納め', 'word:少々', 'word:保留', 'word:取引先', 'word:良いお年を', 'word:伝言', 'word:年末年始', 'word:過ごす',
        'grammar:g-o-kudasai', 'grammar:g-go-kango', 'grammar:g-gozaimasu', 'grammar:g-go-itadaku', 'grammar:g-to-itte-imashita']),
    )
    expect(taught).not.toContain('word:念のため')   // confirm_side only
    expect(taught).not.toContain('word:一年間')     // tanaka_otsukare only
  })

  it('the grammar lines show お～ください, ご＋漢語 and ございます／よろしいでしょうか', () => {
    expect(lineText('hold')).toContain('少々お待ちください')
    expect(lineText('client_msg')).toContain('お伝えください')
    expect(lineText('client_msg')).toContain('さようでございますか')
    expect(lineText('client_hello')).toContain('ご挨拶')
    expect(lineText('client_hello')).toContain('小林でございます')
    expect(lineText('client_more')).toContain('ご連絡いたします')
    expect(lineText('confirm_side')).toContain('よろしいでしょうか')
    expect(lineText('client_bye')).toContain('良いお年をお迎えください')
    expect(lineText('buchou_speech')).toContain('ご家族')
    expect(lineText('buchou_speech')).toContain('お過ごしください')
    expect(lineText('buchou_speech')).toContain('ご協力いただいて')
  })

  it('the memo is a document with the caller, the message and the next step', () => {
    const memo = quest.nodes.memo
    if (memo?.type !== 'line') throw new Error('memo is not a line')
    expect(memo.style).toBe('document')
    for (const s of ['伝言メモ', '大川商事の小林様', '年明け', '日程']) expect(memo.text.raw).toContain(s)
  })

  it('slip on the phone: only もしもし gets a note, then only the two company greetings', () => {
    const r = start('pickup')
    const pickup = choiceOf('pickup')
    const slip = pickup.options.findIndex((o) => o.etiquette)
    expect(pickup.options[slip]?.text.raw).toContain('もしもし')
    expect(pickup.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('pickup_again')
    const again = choiceOf('pickup_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('client_hello')
      expect(o.text.raw).toContain('青葉システムでございます')
    }
  })

  it('slip on uchi/soto: only 山本部長…いらっしゃいます gets a note, then only the two surname-only replies', () => {
    const r = start('tell_out')
    const tell = choiceOf('tell_out')
    const slip = tell.options.findIndex((o) => o.etiquette)
    expect(tell.options[slip]?.text.raw).toContain('山本部長は')
    expect(tell.options[slip]?.text.raw).toContain('いらっしゃいます')
    expect(tell.options.filter((o) => o.etiquette).length).toBe(1)
    for (const o of tell.options) if (!o.etiquette) expect(o.next).toBe('client_msg')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('tell_again')
    const again = choiceOf('tell_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('client_msg')
      expect(o.text.raw).not.toContain('山本部長')
      expect(o.text.raw).not.toContain('いらっしゃ')
    }
  })

  it('both replies to 鈴木さん go on to 中村さん', () => {
    for (const o of choiceOf('suzuki_reply').options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('nakamura')
    }
  })

  it.each([
    ['confirm_name', 'かしこまりました', 'confirm_side', 'client_bye'],
    ['confirm_name', '山本に申し伝えます', 'confirm_side', 'client_bye'],
    ['confirm_name', '承知いたしました', 'confirm_side', 'client_bye'],
    ['to_tanaka', 'お疲れ様でした', 'tanaka_otsukare', 'tanaka_reply'],
    ['to_tanaka', '良いお年を', 'tanaka_otsukare', 'tanaka_reply'],
    ['to_tanaka', '来年もよろしくお願いします', 'tanaka_otsukare', 'tanaka_reply'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it('the branch lines teach 念のため and 一年間', () => {
    const r = start('confirm_side')
    r.advance()
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:念のため', 'grammar:g-gozaimasu']))
    const t = start('tanaka_otsukare')
    t.advance()
    expect(t.state.taughtToday).toContain('word:一年間')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['greet_back', 'hold'],
      ['confirm_name', 'client_bye'],
      ['say_bye', 'memo'],
      ['buchou_back', 'buchou_reply'],
      ['to_tanaka', 'tanaka_thanks'],
      ['to_buchou', 'buchou_last'],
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
    ['greet_back', 'こちらこそ、いつもお世話になっております'],
    ['greet_back', '少々お待ちください'],
    ['confirm_name', '念のため、小林様でよろしいでしょうか'],
    ['confirm_name', '恐れ入りますが、もう一度お名前をお願いできますか'],
    ['say_bye', 'ありがとうございます。小林様も良いお年をお迎えください'],
    ['say_bye', '失礼いたします'],
    ['buchou_back', '大川商事の小林さんからです'],
    ['buchou_back', '小林さんが、よろしくと言っていました'],
    ['to_tanaka', '田中さん、今年もお世話になりました'],
    ['to_buchou', '一年間お世話になりました。来年もよろしくお願いいたします'],
    ['to_buchou', 'お先に失礼します'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet_back', 'はい'],
    ['greet_back', 'もしもし'],
    ['confirm_name', 'はい'],
    ['say_bye', 'はい'],
    ['say_bye', 'さようなら'],
    ['buchou_back', 'はい'],
    ['buchou_back', '小林さんでした'],
    ['to_tanaka', 'はい'],
    ['to_buchou', 'はい'],
    ['to_buchou', 'お世話になったね'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot before the review on day 29', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day29-shigoto-osame')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day29.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day29-shigoto-osame')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day29-shigoto-osame')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day29-shigoto-osame')).toMatchObject({ location: 'office', time: '昼' })
  })
})
