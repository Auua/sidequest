// Scripted playthrough of the real day14-water-heater quest (content/quests/day14/water-heater.yaml) with QuestRunner.
// Carry-over from earlier days: 都合 (day2-date-plan), 貼る (day1-super), 受付 (day11-clinic), 助かる (day3-noise),
// 駅伝 and 凍る (day13-recovered) are taught again here; the grammar g-te-oku is carried from earlier quests.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day14/water-heater.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 14,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

/** Plays one full run; `aq` sets day14_aquarium (day13-recovered). Returns the runner at the end. */
const playthrough = (aq: boolean) => {
  const r = new QuestRunner(quest, fresh(aq ? { day14_aquarium: true } : {}))
  const step = (expected: string, act: () => void) => {
    expect(nodeOf(r)).toBe(expected)
    act()
  }
  step('wake', () => r.advance())
  step('remote', () => r.advance())
  step('think', () => r.advance())
  step(aq ? 'aq_worry' : 'plain_go', () => r.advance())
  step('ring', () => r.advance())
  step('intro', () => r.choose(0))
  step('ask_problem', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('お湯が出ないんです')).toEqual({ correct: true })
  })
  step('display', () => expect(r.submit('１１１と出ています')).toEqual({ correct: true }))
  step('op_111', () => r.advance())
  step('retry', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('やってみましたが、まだ１１１が出ています')).toEqual({ correct: true })
  })
  step('op_visit', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('１０時で大丈夫です')).toEqual({ correct: true })
  })
  step('op_road', () => r.advance())
  if (aq) {
    step('aq_tell', () => r.choose(0))
    step('aq_ok', () => r.advance())
  }
  step('closing', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('わかりました。片付けておきます')).toEqual({ correct: true })
  })
  step('prep', () => r.advance())
  step('door', () => r.advance())
  step('tidy', () => {
    expect(r.submit('はい')).toEqual({ correct: false }) // skips the drilled 片付けてあります
    expect(r.submit('はい、もう片付けてあります')).toEqual({ correct: true })
  })
  step('work', () => r.advance())
  step('fix', () => r.advance())
  step('thank', () => {
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('気をつけます')).toEqual({ correct: false }) // no thanks
    expect(r.submit('お疲れ様でした')).toEqual({ correct: false }) // not thanks
    expect(r.submit('日曜日なのに、ありがとうございました')).toEqual({ correct: true })
  })
  step('end_line', () => r.advance())
  expect(r.view().kind).toBe('end')
  return r
}

describe('day14-water-heater playthrough', () => {
  it('without the aquarium: explains the fault (自動詞＋ている), books 10時, 片付けてあります, thanks', () => {
    const r = playthrough(false)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBe(20)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:都合', // carried over from day2-date-plan
        'word:受付', // carried over from day11-clinic
        'word:助かる', // carried over from day3-noise
        'word:駅伝', // carried over from day13-recovered (and the day-14 news)
        'word:凍る', // carried over from day13-recovered
        'grammar:g-te-oku', // carried over from earlier quests
        'grammar:g-jidoushi-te-iru',
        'grammar:g-te-aru',
      ]),
    )
    expect(taught).toEqual(expect.arrayContaining(['word:給湯器', 'word:管理会社', 'word:修理', 'word:業者', 'word:部品']))
  })

  it('with day14_aquarium (f-m): the 12時 meeting is mentioned and she checks the visit ends before 11時半', () => {
    playthrough(true)
  })

  it('launching into the problem first is the etiquette slip, shown once', () => {
    const r = start('intro')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('intro_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('ask_problem')
  })

  it('asking for the afternoon branches to op_pm, then 10時; with day14_aquarium the timing check still follows', () => {
    let r = start('op_visit', { day14_aquarium: true })
    expect(r.submit('午後の方がいいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('op_pm')
    r.choose(0)
    expect(nodeOf(r)).toBe('op_road')
    r.advance()
    expect(nodeOf(r)).toBe('aq_tell')
    r = start('op_visit')
    expect(r.submit('午後でもいいですか')).toEqual({ correct: true })
    r.choose(1)
    expect(nodeOf(r)).toBe('op_road')
    r.advance()
    expect(nodeOf(r)).toBe('closing')
  })

  it('typed variants: natural forms of each answer are accepted', () => {
    const cases: Record<string, string[]> = {
      ask_problem: ['給湯器が壊れているみたいなんです', '給湯器が壊れてるみたいです', 'お湯が出なくて、給湯器が壊れているみたいです', '朝からお湯が出ません'],
      display: ['１１１です', '111って出てます', '赤いランプがついていて、１１１と出ています'],
      retry: ['まだランプがついています', 'だめでした', 'まだ消えません'],
      op_visit: ['はい、お願いします', '１０時でお願いします', 'ありがとうございます。１０時でお願いします'],
      closing: ['承知しました。よろしくお願いします', '片付けておきます', 'わかりました。片付けておきますね'],
      tidy: ['片付けてありますよ', 'はい、ベランダは片付けてあります', 'もう片付けてありますので、どうぞこちらへ', '片付けてあります', 'はい、片付けてありますので、どうぞ', '何も置いてありません', 'はい、片付けておきました'],
      thank: ['ありがとうございました。助かりました', 'はい、気をつけます。ありがとうございました', 'ありがとうございました。お疲れ様でした'],
    }
    for (const [id, answers] of Object.entries(cases)) {
      for (const a of answers) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: true })
    }
  })

  it('is the first slot of day 14, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day14.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day14-water-heater', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
