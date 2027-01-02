// Scripted playthrough of the real day24-standup quest (content/quests/day24/standup.yaml) with QuestRunner.
// Day 24, 朝会 the day before イブ: 小林さん's words reported with 「…」と言いました／普通形と言いました, 鈴木さん's late train
// (etiquette: no guessing), 部長's 定時で帰りましょう passed on to 鈴木さん.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day24/standup.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 24,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day24-standup playthrough', () => {
  it('main path: memo, chat, the quote to 部長, URL, 鈴木さん reported, 定時 passed on', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'memo', 'chat'])
    expect(nodeOf(r)).toBe('chat_reply')
    r.choose(1)
    walk(r, ['chokai'])
    expect(nodeOf(r)).toBe('client_ask')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('小林さんは「年明けに確認します」と言いました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('buchou_client')
    r.choose(0)
    walk(r, ['url_reply'])
    expect(nodeOf(r)).toBe('suzuki_ask')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_close', 'suzuki_comes'])
    expect(nodeOf(r)).toBe('suzuki_report')
    expect(r.submit('明日は定時で帰りましょうと言っていました')).toEqual({ correct: true })
    walk(r, ['suzuki_glad', 'url_send'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['朝会', '取引先', '年明け', '確認', '環境', '遅れる', '着く', '連絡', '送る', '年内', '安心', '残業', '定時', 'イブ', '絶対']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-to-iimasu'))).toBe(true)
  })

  it.each(['年明けに確認するそうです', '年明けに確認するとのことです', '新しい画面は年明けに確認します', '年明けです'])(
    'a report without と言う (%s) branches to client_plain, which models the quote, then rejoins',
    (answer) => {
      const r = start('client_ask')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['client_plain'])
      expect(nodeOf(r)).toBe('buchou_client')
    },
  )

  it.each(['明日は定時で帰るそうです', '明日は残業なしだそうです', '明日は定時で帰りましょう'])(
    'a report to 鈴木さん without と言う (%s) branches to suzuki_plain, then rejoins',
    (answer) => {
      const r = start('suzuki_report')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['suzuki_plain'])
      expect(nodeOf(r)).toBe('suzuki_glad')
    },
  )

  it('plain-form quotes are the target too', () => {
    expect(start('client_ask').submit('小林さんは、年明けに確認すると言っていました')).toEqual({ correct: true })
    expect(start('suzuki_report').submit('明日はみんな定時で帰ろうと言っていました')).toEqual({ correct: true })
  })

  it('slip: guessing 鈴木さん overslept gets a note, then only the two good reports, no 部長 point', () => {
    const r = start('suzuki_ask')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('suzuki_again')
    const again = quest.nodes.suzuki_again
    if (again?.type !== 'choice') throw new Error('suzuki_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('buchou_close')
    expect(r.state.relationships.buchou).toBeUndefined()
  })

  it('the scene shows what the answers need, and the quote models are in the text', () => {
    expect(textOf('memo')).toContain('年明けに確認します')
    expect(textOf('chat')).toContain('十時半ごろ着きます')
    expect(textOf('buchou_close')).toContain('定時で帰りましょう')
    expect(textOf('client_plain')).toContain('と言ったんですね')
    expect(inputOf('client_ask').hints.ja.raw).toContain('と言いました')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['client_ask', 'suzuki_report']) {
      const n = inputOf(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(n.next)
        }
      }
    }
  })

  it.each([
    ['client_ask', 'ありません'],
    ['client_ask', 'はい'],
    ['client_ask', '来週確認すると言っていました'],
    ['client_ask', 'テスト環境のURLを送ってくださいと言っていました'],
    ['suzuki_report', 'はい'],
    ['suzuki_report', '何も言っていませんでした'],
    ['suzuki_report', '今日は定時で帰りましょうと言っていました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its office slot before the review on day 24', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day24-standup')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day24.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day24-standup')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day24-standup')).toMatchObject({ location: 'office', time: '朝' })
  }, 120000)
})
