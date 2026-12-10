// Scripted playthrough of the real day11-call-in-sick quest (content/quests/day11/call-in-sick.yaml) with QuestRunner.
// Carry-over from earlier days: 熱, 測る, 上がる, 無理, お大事に (day10-sore-throat), 確認 (day1-office), ログ and the
// backup job (day10-pair) are taught again here; the target grammar g-nakereba-naranai is new.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day11/call-in-sick.yaml', 'utf8')
let quest: CompiledQuest
let questMF: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 11,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  questMF = await compileFixture(SRC, 'm-f')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day11-call-in-sick playthrough', () => {
  it('main path: fever, calls 部長 before work, 休ませていただけますか, the urgent task, hand-over to 鈴木さん', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('wake', () => r.advance())
    step('think', () => r.advance()) // no haruto_dropoff: the drop-off line is skipped
    step('when', () => r.choose(0))
    step('ring', () => r.advance())
    step('greet', () => {
      expect(r.submit('おはようございます')).toEqual({ correct: false }) // ring asks for the apology first
      expect(r.submit('おはようございます。朝早くに申し訳ありません')).toEqual({ correct: true })
    })
    step('reason', () => {
      expect(r.submit('大丈夫です')).toEqual({ correct: false })
      expect(r.submit('実は、熱があって')).toEqual({ correct: true })
    })
    step('ask_off', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('申し訳ありませんが、今日は休ませていただけますか')).toEqual({ correct: true })
    })
    step('buchou_ok', () => r.advance())
    step('clinic', () => r.choose(0))
    step('buchou_tasks', () => {
      expect(r.submit('いいえ')).toEqual({ correct: false }) // think shows the urgent task
      expect(r.submit('はい、バックアップのログを確認しなければなりません')).toEqual({ correct: true })
    })
    step('who', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('鈴木さんにお願いしようと思います')).toEqual({ correct: true })
    })
    step('buchou_handover', () => r.advance())
    step('bye', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ありがとうございます。ご迷惑をおかけしてすみません')).toEqual({ correct: true })
    })
    step('hangup', () => r.advance())
    step('chat_draft', () => r.advance())
    step('handover', () => {
      expect(r.submit('お願いします')).toEqual({ correct: false })
      expect(r.submit('今朝のバックアップのログを確認してください')).toEqual({ correct: true })
    })
    step('suzuki_reply', () => r.advance())
    step('thanks', () => {
      expect(r.submit('了解')).toEqual({ correct: false })
      expect(r.submit('ありがとうございます。よろしくお願いします')).toEqual({ correct: true })
    })
    step('end_line', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:熱', // carried over from day10-sore-throat
        'word:上がる', // carried over from day10-sore-throat (f-m wording of wake)
        'word:お大事に', // carried over from day10-sore-throat
        'word:確認', // carried over from day1-office
        'word:引き継ぎ',
        'grammar:g-nakereba-naranai',
      ]),
    )
  })

  it('with haruto_dropoff (f-m), she drinks what ハルト left before thinking about work', () => {
    const r = new QuestRunner(quest, fresh({ haruto_dropoff: true }))
    r.advance()
    expect(nodeOf(r)).toBe('dropoff')
    r.advance()
    expect(nodeOf(r)).toBe('think')
  })

  it('on m-f there is no ハルト: wake, think and end_line use the base wording', () => {
    const wake = questMF.nodes.wake
    const think = questMF.nodes.think
    const end = questMF.nodes.end_line
    if (wake?.type !== 'line' || think?.type !== 'line' || end?.type !== 'line') throw new Error('expected lines')
    for (const n of [wake, think, end]) expect(n.text.raw).not.toContain('ハルト')
    expect(wake.text.raw).not.toContain('３７．２度')
    const r = new QuestRunner(questMF, fresh())
    r.advance()
    expect(nodeOf(r)).toBe('think')
  })

  it('calling after the 朝会 is the etiquette slip, shown once; when_again offers only the two good options', () => {
    const r = start('when')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('when_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('ring')
    const w = quest.nodes.when
    if (w?.type !== 'choice') throw new Error('when is not a choice')
    expect(w.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
  })

  it('"I caught a cold" goes to 部長 asking about the fever, then rejoins', () => {
    const r = start('reason')
    expect(r.submit('実は、風邪をひいてしまって')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('fever_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('はい、38.4度あります')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_off')
  })

  it('announcing 休みます branches to a short, hedged thought and rejoins buchou_ok', () => {
    const r = start('ask_off')
    expect(r.submit('今日は休みます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('declare_note')
    r.advance()
    expect(nodeOf(r)).toBe('buchou_ok')
  })

  it('reason and request in one answer go straight to buchou_ok; with a plain wish, to declare_note', () => {
    let r = start('reason')
    expect(r.submit('実は、熱があるので、今日は休ませていただけますか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('buchou_ok')
    r = start('reason')
    expect(r.submit('熱があって休みたいんですが')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('declare_note')
    r = start('reason')
    expect(r.submit('風邪をひいてしまって、熱があります')).toEqual({ correct: true }) // says 熱: no need to ask
    expect(nodeOf(r)).toBe('ask_off')
  })

  it('お休みしたいです is a plain wish like 休みます: declare_note', () => {
    const r = start('ask_off')
    expect(r.submit('今日はお休みしたいです')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('declare_note')
  })

  it('田中さん or doing it herself goes to 部長 suggesting 鈴木さん', () => {
    for (const a of ['田中さんにお願いします', '私が家から確認します']) {
      const r = start('who')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('buchou_suggest')
      r.choose(1)
      expect(nodeOf(r), a).toBe('buchou_handover')
    }
  })

  for (const id of ['greet', 'reason', 'fever_q', 'ask_off', 'buchou_tasks', 'who', 'bye', 'handover', 'thanks']) {
    it(`${id}: every answer (a spread sample for the big grids), in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      const stride = Math.ceil(n.accept.length / 500)
      for (const a of n.accept.filter((_, i) => i % stride === 0)) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    }, 60000)
  }

  it.each([
    ['greet', '朝早くにすみません'],
    ['greet', '部長、おはようございます。朝早くにすみません'],
    ['greet', '朝早く申し訳ありません'],
    ['reason', '熱があります'],
    ['reason', '38.4度の熱があります'],
    ['reason', '実は熱がありまして'],
    ['ask_off', '休ませていただけますか'],
    ['ask_off', '今日はお休みをいただけますか'],
    ['ask_off', '今日は休ませていただきたいのですが'],
    ['ask_off', '今日休ませていただけますか'],
    ['buchou_tasks', 'ログを確認しないといけません'],
    ['buchou_tasks', 'バックアップのログを確認しなきゃいけません'],
    ['buchou_tasks', 'はい。ログの確認があります'],
    ['who', 'すずきさんにおねがいします'],
    ['who', '鈴木さんに引き継ぎます'],
    ['who', 'じゃあ、鈴木さんにお願いします'],
    ['who', 'はい、鈴木さんにお願いできそうです'],
    ['bye', 'では、失礼します'],
    ['bye', 'ありがとうございます。結果がわかったら、ご連絡します'],
    ['greet', '朝早くからお電話してすみません'],
    ['reason', '今朝熱を測ったら３８．４度ありました'],
    ['fever_q', 'はい、熱もあります'],
    ['ask_off', '今日は休ませていただきたいです'],
    ['buchou_tasks', 'バックアップのログの確認が必要です'],
    ['handover', 'バックアップが２台ともちゃんと動いたか、ログを確認してもらえますか'],
    ['thanks', 'ありがとう、助かる'],
    ['bye', 'はい、ありがとうございます。失礼いたします'],
    ['handover', 'バックアップのログの確認をお願いします'],
    ['handover', 'ログ、確認お願いします'],
    ['thanks', 'ありがとう、よろしくね'],
    ['thanks', '助かります'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['greet', 'はい'],
    ['reason', 'はい'],
    ['fever_q', 'いいえ'],
    ['ask_off', 'すみません'],
    ['buchou_tasks', 'ありません'],
    ['who', '大丈夫です'],
    ['handover', 'はい'],
    ['thanks', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day11-call-in-sick')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day11.yaml starts with the call at home in the morning, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day11.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day11-call-in-sick', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
