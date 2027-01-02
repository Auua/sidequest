// Scripted playthrough of the real day12-slack quest (content/quests/day12/slack.yaml) with QuestRunner.
// Carry-over from earlier days: 測る (day10-sore-throat, day11), 咳 (day11-clinic), 了解 (day2) and 連絡 are taught again,
// and g-ta-hou-ga-ii (day10-sore-throat) is carried over next to the new g-go-itadaku.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day12/slack.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 12,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string, state = fresh()) => new QuestRunner({ ...quest, start: id }, state)

describe('day12-slack playthrough', () => {
  it('main path: apology, Monday, ご配慮いただき, 部長 replies, 鈴木さん told to rest', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('evening', () => r.advance())
    step('think', () => r.advance()) // no sato_shopping → no doorknob
    step('open_slack', () => r.advance())
    step('channel', () => r.advance())
    step('dm_buchou', () => r.advance())
    step('apology', () => r.choose(0))
    step('monday', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('熱も下がりましたので、月曜日から出社いたします')).toEqual({ correct: true })
    })
    step('thanks', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('鈴木さんのことも、ご配慮いただき、ありがとうございました')).toEqual({ correct: true })
    })
    step('final_a', () => r.advance())
    step('sent', () => r.advance())
    step('buchou_reply', () => r.advance())
    step('suzuki_dm', () => r.advance())
    step('suzuki_answer', () => {
      expect(r.submit('ありがとう')).toEqual({ correct: false }) // doesn't answer his question
      expect(r.submit('週末はゆっくり休んだほうがいいですよ')).toEqual({ correct: true })
    })
    step('suzuki_ok', () => r.advance())
    step('end_line', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-go-itadaku', 'grammar:g-ta-hou-ga-ii']))
    expect(r.state.flags.slack_apology_worry).toBeUndefined()
  })

  it('sato_shopping shows the bag on the doorknob', () => {
    const r = new QuestRunner(quest, fresh({ sato_shopping: true }))
    r.advance()
    expect(nodeOf(r)).toBe('doorknob')
    r.advance()
    expect(nodeOf(r)).toBe('think')
  })

  it('the casual apology is the etiquette slip; apology_again offers only the two polite lines', () => {
    const r = start('apology')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('apology_again')
    const v = r.view()
    expect('options' in v ? v.options.length : 0).toBe(2)
    r.choose(1)
    expect(r.state.flags.slack_apology_worry).toBe(true)
    expect(nodeOf(r)).toBe('monday')
  })

  it('the 心配 apology shows its own line in the reread', () => {
    const r = start('final_gate', fresh({ slack_apology_worry: true }))
    expect(nodeOf(r)).toBe('final_c')
  })

  it('monday: natural variants are accepted; "I will tell you on Sunday" branches to unsure', () => {
    for (const a of ['月曜日に出社します', '月曜日から出社予定です', '月曜日から出社できそうです', 'おかげさまで、来週の月曜日から出社します', '体調も良くなりましたので、月曜から出勤いたします', '月曜日から出社できると思います']) {
      expect(start('monday').submit(a), a).toEqual({ correct: true })
    }
    const r = start('monday')
    expect(r.submit('月曜日に出社できるかどうか、日曜日にご連絡します')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('unsure')
    expect(start('monday').submit('わかりました')).toEqual({ correct: false })
  })

  it('thanks: ご／お〜いただき variants pass; plain thanks branch to thanks_plain', () => {
    for (const a of ['ご配慮いただきありがとうございます', 'お気遣いいただいて、ありがとうございました', '田中さんにお願いしてくださって、ありがとうございました', 'ご配慮頂き、ありがとうございました', 'ご配慮いただきまして、ありがとうございました']) {
      const r = start('thanks')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('final_a')
    }
    const r = start('thanks')
    expect(r.submit('ありがとうございました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('thanks_plain')
    expect(start('thanks').submit('了解です')).toEqual({ correct: false })
  })

  it('suzuki_answer: ほうがいい／ないほうがいい／てください pass; "nothing" branches to suzuki_none', () => {
    for (const a of ['週末はちゃんと休んだほうがいいよ', '鈴木さんもゆっくり休んでね', '週末は無理しないほうがいいよ', '週末は休んだ方がいいと思います', '特にないです。週末はゆっくり休んでください']) {
      const r = start('suzuki_answer')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('suzuki_ok')
    }
    const r = start('suzuki_answer')
    expect(r.submit('特にないよ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('suzuki_none')
    expect(start('suzuki_answer').submit('はい')).toEqual({ correct: false })
  })

  it('sits in day 12 between sato-soup and the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day12.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day12-sato-soup', 'day12-slack', 'review'])
  })
})
