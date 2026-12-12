// Scripted playthrough of the real day10-pair quest (content/quests/day10/pair.yaml) with QuestRunner.
// Carry-over from earlier days: 隣 (day9-kohai-intro) and 手順 (day1-office, day8-release) are taught again here;
// インフルエンザ／はやる come from the day-10 news. New grammar: g-te-ageru, g-te-naide.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day10/pair.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 10,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const optionIndex = (id: string, part: string) => choiceOf(id).options.findIndex((o) => o.text.raw.includes(part))

describe('day10-pair playthrough', () => {
  it('main path: お手伝いしましょうか, 保存しないで閉じた, 鈴木さんに打ってもらう, 手順書を見て, the catch and the report', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('tanaka_flu', () => r.advance())
    step('offer', () => r.choose(optionIndex('offer', 'お手伝い')))
    step('tanaka_decline', () => r.advance())
    step('pair_explain', () => r.advance())
    step('suzuki_task', () => r.advance())
    step('suzuki_confess', () => r.advance())
    step('cause', () => {
      expect(r.submit('なるほど')).toEqual({ correct: false })
      expect(r.submit('保存しないで閉じたんですね')).toEqual({ correct: true })
    })
    step('suzuki_sorry', () => r.advance())
    step('reassure', () => r.choose(0))
    step('roles', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('最初は鈴木さんに打ってもらいます')).toEqual({ correct: true })
    })
    step('manual', () => r.advance())
    step('ask_how', () => {
      expect(r.submit('大丈夫です')).toEqual({ correct: false })
      expect(r.submit('手順書を見てやってください')).toEqual({ correct: true })
    })
    step('suzuki_types', () => r.advance())
    step('stop', () => {
      expect(r.submit('待ってください')).toEqual({ correct: false })
      expect(r.submit('待って、保存してから閉じてください')).toEqual({ correct: true })
    })
    step('suzuki_saved', () => r.advance())
    step('swap', () => r.advance())
    step('suzuki_catch', () => r.advance())
    step('thank', () => {
      expect(r.submit('本当だ')).toEqual({ correct: false })
      expect(r.submit('本当だ、見つけてくれてありがとう')).toEqual({ correct: true })
    })
    step('suzuki_proud', () => r.advance())
    step('tanaka_back', () => r.advance())
    step('report', () => {
      expect(r.submit('無事に終わりました')).toEqual({ correct: false })
      expect(r.submit('無事に終わりました。鈴木さんが間違いを見つけてくれました')).toEqual({ correct: true })
    })
    step('tanaka_praise', () => r.advance())
    step('suzuki_modest', () => r.advance())
    step('tanaka_end', () => r.advance())
    step('throat', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:隣', // carried over from day9-kohai-intro
        'word:手順', // carried over from day1-office / day8-release
        'word:インフルエンザ', // the day-10 news
        'word:保存',
        'word:手順書',
        'word:気づく',
        'grammar:g-te-ageru',
        'grammar:g-te-naide',
      ]),
    )
  })

  it('手伝ってあげましょうか is the etiquette slip; offer_again drops it', () => {
    const r = start('offer')
    const slip = optionIndex('offer', 'あげましょうか')
    expect(slip).toBeGreaterThanOrEqual(0)
    expect(choiceOf('offer').options[slip]?.etiquette).toBeDefined()
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('offer_again')
    expect(choiceOf('offer_again').options.some((o) => o.text.raw.includes('あげ'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('tanaka_decline')
  })

  it('私が打ちます branches to 鈴木さん asking to drive, then the 手順書', () => {
    const r = start('roles')
    expect(r.submit('最初は私が打ちます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('me_first')
    r.advance()
    expect(nodeOf(r)).toBe('me_first_ok')
    r.advance()
    expect(nodeOf(r)).toBe('manual')
    expect(start('roles').submit('私から打ちます')).toEqual({ correct: true })
  })

  it('accepts natural variants of each typed answer (incl. kana and other spellings)', () => {
    const cases: Record<string, string[]> = {
      cause: ['ああ、保存しないで閉じちゃったんですね', '保存せずに閉じたんですね', '保存しなかったんですね', 'ほぞんしないでとじたんですね',
        'それは保存しないで閉じたからですね', '保存しないで閉じちゃいましたね', '保存しないで閉じたんですか'],
      roles: ['鈴木さんにお願いします', 'じゃあ、鈴木さんが打ってください', 'まずは鈴木さんにやってもらいます', '鈴木さんに書いてもらおうかな', '鈴木さんに打ってもらいますね', '鈴木さんから始めてください'],
      ask_how: ['手順書を見ながらやってください', '大丈夫ですよ。手順書を見てやってみてください', '手順書のとおりにやってください', 'てじゅんしょをみてやってください', '一緒に手順書を見ながらやりましょう', '手順書を見ればわかります'],
      stop: ['保存してから閉じてください', 'ちょっと待って、先に保存して', '閉じる前に保存してください', 'あっ、保存しましたか', 'ストップ！保存してから閉じてください', 'まだ閉じないでください。保存してください', '保存してから閉じてくださいね'],
      thank: ['気づいてくれてありがとうございます', 'ありがとう、助かりました', 'あ、本当だ。教えてくれてありがとう', 'ありがとう', 'ありがとうございました',
        '見つけてくれてありがとうございました', 'あ、ほんとだ。ありがとう', '危なかった。ありがとう、鈴木さん'],
      report: ['鈴木さんにミスを見つけてもらいました', '2台とも無事に終わりました。鈴木さんのおかげで助かりました', 'はい、鈴木さんが気づいてくれました',
        '実は、鈴木さんが私の間違いを見つけてくれたんです', '楽しかったです。鈴木さんがミスを見つけてくれたので助かりました',
        '鈴木さんがいてくれて助かりました', '鈴木さんに間違いを見つけてもらって、助かりました'],
    }
    for (const [id, answers] of Object.entries(cases)) for (const a of answers) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: true })
  })

  it('rejects answers that skip what each node drills', () => {
    const cases: Record<string, string[]> = {
      cause: ['そうですか', 'はい', '保存しなくて閉じたんですね'], // Vなくて is not manner (g-te-naide)
      roles: ['そうですね', 'どちらでも'],
      ask_how: ['頑張ってください', 'はい'],
      stop: ['だめです', 'はい', '閉じないでください'],
      thank: ['すみません', 'はい'],
      report: ['終わりました', 'はい', '無事に終わりました'],
    }
    for (const [id, answers] of Object.entries(cases)) for (const a of answers) expect(start(id).submit(a), `${id}: ${a}`).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day10-pair')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day10.yaml plays pair at the office at noon, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day10.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day10-pair', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
