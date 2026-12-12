// Scripted playthrough of the real day9-kohai-intro quest (content/quests/day9/kohai-intro.yaml) with QuestRunner.
// Carry-over from earlier days: 席／朝会／了解／承知 (day1-office) are taught again here; 部長's opening reads the
// `buchou` relationship (days 1–8) and 田中先輩's line the `tanaka` relationship (day3-ramen's ≥4 threshold).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day9/kohai-intro.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (relationships: Record<string, number> = {}): StoryState => ({
  day: 9,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const optionIndex = (id: string, part: string) => choiceOf(id).options.findIndex((o) => o.text.raw.includes(part))

describe('day9-kohai-intro playthrough', () => {
  it('warm path (buchou 3, tanaka 4): 承知しました, 得意です, ramen yes, cooking, questions and the 朝会', () => {
    const r = new QuestRunner(quest, fresh({ buchou: 3, tanaka: 4 }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    for (const id of ['arrive', 'buchou_announce', 'buchou_ask_intro', 'suzuki_intro1', 'suzuki_intro2', 'suzuki_intro3']) step(id, () => r.advance())
    step('buchou_warm', () => r.advance())
    step('ask_trainer', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、承知しました')).toEqual({ correct: true })
    })
    step('buchou_seat', () => r.advance())
    step('intro_choice', () => r.choose(optionIndex('intro_choice', '得意')))
    step('suzuki_react', () => r.advance())
    step('ask_ramen', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、好きです')).toEqual({ correct: true })
    })
    step('ramen_yes', () => r.advance())
    step('hobby', () => r.choose(0))
    step('hobby_cook', () => r.advance())
    step('tanaka_warm', () => r.advance())
    step('ask_question', () => expect(r.submit('何か質問はありますか')).toEqual({ correct: true }))
    step('suzuki_question', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、毎日あります')).toEqual({ correct: true })
    })
    step('closing', () => r.advance())
    step('memo', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:席', // carried over from day1-office / day2-leaving
        'word:朝会', // carried over from day1-office
        'word:得意',
        'word:上手',
        'word:質問',
        'word:説明',
        'grammar:g-ga-suki',
      ]),
    )
  })

  it('slip path (no relationships): 了解しました, then とても上手です is the etiquette slip; intro_again drops it', () => {
    const r = new QuestRunner(quest, fresh())
    for (let i = 0; i < 6; i++) r.advance()
    expect(nodeOf(r)).toBe('buchou_plain')
    r.advance()
    expect(r.submit('了解しました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ryoukai_fix')
    r.advance()
    expect(nodeOf(r)).toBe('buchou_seat')
    r.advance()
    const slip = optionIndex('intro_choice', '上手')
    expect(slip).toBeGreaterThanOrEqual(0)
    expect(choiceOf('intro_choice').options[slip]?.etiquette).toBeDefined()
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('intro_again')
    expect(choiceOf('intro_again').options.some((o) => o.text.raw.includes('上手'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('suzuki_react')
    r.advance()
    expect(r.submit('あまり好きじゃないです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ramen_not')
    r.advance()
    r.choose(2)
    expect(nodeOf(r)).toBe('hobby_other')
    r.advance()
    expect(nodeOf(r)).toBe('tanaka_plain')
  })

  it('私でいいんですか branches to 部長 reassuring her, then the seat line', () => {
    const r = start('ask_trainer')
    expect(r.submit('え、私でいいんですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('buchou_reassure')
    r.advance()
    expect(nodeOf(r)).toBe('buchou_seat')
    // buchou_seat opens with よろしくね, which follows both an acceptance and the reassurance (no ありがとう for an unspoken yes)
    expect(quest.nodes.buchou_reassure?.type === 'line' && quest.nodes.buchou_reassure.text.raw).not.toContain('よろしく')
    expect(quest.nodes.buchou_seat?.type === 'line' && quest.nodes.buchou_seat.text.raw).toMatch(/^よろしくね/)
  })

  it.each(['承知いたしました', 'かしこまりました', 'はい、わかりました。がんばります', 'はい、喜んで', 'はい、私でよければ', 'しょうちしました', 'わかりました。よろしくお願いいたします', 'かしこまりました。がんばります', 'はい、もちろんです'])('ask_trainer accepts %s', (a) => {
    const r = start('ask_trainer')
    expect(r.submit(a), a).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('buchou_seat')
  })

  it.each(['うん、大好き', '私もラーメンが好きです', 'ええ、好きですよ', 'すごく好きです', 'もちろん好きです', '好きです。よく食べます'])('ask_ramen accepts %s', (a) => {
    expect(start('ask_ramen').submit(a)).toEqual({ correct: true })
  })

  it.each(['鈴木さん、何か質問ある？', 'わからないことはありますか', '何か聞きたいことはありますか', 'なにかしつもんはありますか', 'ここまでで何か質問はありますか', '何か気になることはありますか'])('ask_question accepts %s', (a) => {
    expect(start('ask_question').submit(a)).toEqual({ correct: true })
  })

  it.each(['毎朝10時からあります', 'うん、毎日あるよ', '平日は毎日あります', 'はい、毎日10時からです', 'そうです、毎日あります', 'はい、そうです。毎日あります', '毎朝10時からだよ'])('suzuki_question accepts %s', (a) => {
    expect(start('suzuki_question').submit(a)).toEqual({ correct: true })
  })

  it.each([
    ['ask_trainer', 'はい'],
    ['ask_trainer', 'ぜひお願いします'],
    ['ask_ramen', 'うん'],
    ['ask_question', '何でも聞いてください'],
    ['suzuki_question', 'はい、そうです'],
  ])('%s rejects %s', (id, a) => {
    expect(start(id).submit(a)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day9-kohai-intro')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day9.yaml plays kohai-intro at the office in the morning, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day9.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day9-kohai-intro', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
