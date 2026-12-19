// Scripted playthrough of the real day16-speech-ask quest (content/quests/day16/speech-ask.yaml) with QuestRunner.
// Day 16 noon: 部長 asks her to give the toast at Friday's 忘年会 (〜んですが openers); she asks how long to speak and asks
// 田中先輩 for advice; habits with 〜ようにしています; the order of the toast and the party details.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day16/speech-ask.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 16,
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
const lineText = (id: string): string => {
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

describe('day16-speech-ask playthrough', () => {
  it('good path: the request, a polite yes, two んですが openers, a habit, the memo and the party details', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'buchou_ask', 'buchou_why', 'think'])
    expect(nodeOf(r)).toBe('reply')
    r.choose(0)
    expect(r.state.relationships.buchou).toBe(1)
    walk(r, ['buchou_thanks'])
    expect(nodeOf(r)).toBe('ask_length')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('乾杯の挨拶は初めてなんですが、どのくらい話せばいいですか')).toEqual({ correct: true })
    walk(r, ['buchou_short', 'buchou_go'])
    expect(nodeOf(r)).toBe('ask_tanaka')
    expect(r.submit('そうなんです。ちょっと相談があるんですが')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_habit')
    expect(r.submit('ゆっくり話すようにしています')).toEqual({ correct: true })
    walk(r, ['tanaka_tips', 'memo'])
    expect(nodeOf(r)).toBe('topic')
    r.choose(1)
    expect(r.state.flags.toast_topic).toBe('suzuki')
    walk(r, ['topic_suzuki', 'details', 'tanaka_bye', 'wrap'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(22)
    expect(taught).toEqual(
      expect.arrayContaining(['word:乾杯', 'word:挨拶', 'word:人前', 'word:早口', 'word:順番', 'grammar:g-ndesuga', 'grammar:g-you-ni-shite-iru']),
    )
  })

  it('the party facts follow canon: Friday, まるや, 19時, 4,000円 on the day, 田中先輩 the 幹事', () => {
    const details = lineText('details')
    for (const s of ['まるや', '金曜日', '19時', '4,000円', '当日']) expect(details).toContain(s)
    expect(lineText('buchou_go')).toContain('幹事の田中さん')
    expect(lineText('buchou_ask')).toContain('お願いがあるんですが')
    const memo = quest.nodes.memo
    if (memo?.type !== 'line') throw new Error('memo is not a line')
    expect(memo.style).toBe('document')
    expect(lineText('topic_release')).not.toContain('無事')
    expect(lineText('buchou_short')).toContain('短くしてもらうようにしている')
    for (const s of ['僭越ながら、乾杯の音頭を取らせていただきます', 'お疲れ様でした', '今年のことを一言', '来年もよろしくお願いします', '乾杯！']) expect(memo.text.raw).toContain(s)
  })

  it('slip: only いいですよ gets a note, then only the two good replies', () => {
    const r = start('reply')
    const reply = choiceOf('reply')
    const slip = reply.options.findIndex((o) => o.etiquette)
    expect(reply.options[slip]?.text.raw).toContain('いいですよ')
    expect(reply.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    expect(r.state.relationships.buchou).toBeUndefined()
    const again = choiceOf('reply_again')
    expect(again.options.length).toBe(2)
    for (const o of again.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('buchou_thanks')
      expect(o.text.raw).not.toContain('いいですよ')
    }
  })

  it.each([
    [0, 'release', 'topic_release'],
    [1, 'suzuki', 'topic_suzuki'],
    [2, 'incident', 'topic_incident'],
  ])('topic option %i sets toast_topic=%s and goes through %s to the details', (i, flag, node) => {
    const r = start('topic')
    r.choose(i)
    expect(r.state.flags.toast_topic).toBe(flag)
    expect(nodeOf(r)).toBe(node)
    r.advance()
    expect(nodeOf(r)).toBe('details')
  })

  it.each([
    ['ask_length', '初めてなんですが、何を話せばいいですか', 'buchou_what', 'buchou_short'],
    ['ask_length', '初めてなんですけど、どんなことを言ったらいいですか', 'buchou_what', 'buchou_short'],
    ['ask_tanaka', 'そうなんです。部長に頼まれました', 'tanaka_sou', 'ask_habit'],
    ['ask_tanaka', 'はい、緊張しています', 'tanaka_sou', 'ask_habit'],
    ['ask_habit', '特にないです', 'habit_none', 'memo'],
    ['ask_habit', '特にありません', 'habit_none', 'memo'],
  ])('%s: %s branches to %s, then rejoins at %s', (id, answer, branch, rejoin) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(branch)
    r.advance()
    expect(nodeOf(r)).toBe(rejoin)
  })

  it.each(['どのくらい話せばいいですか', '何分話せばいいですか', '何を言えばいいですか'])(
    'ask_length: the bare question %s goes to length_plain (models the opener), then buchou_what and buchou_short',
    (answer) => {
      const r = start('ask_length')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['length_plain', 'buchou_what'])
      expect(nodeOf(r)).toBe('buchou_short')
      expect(lineText('length_plain')).toContain('初めてなんですが')
    },
  )

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_length', 'buchou_short'],
      ['ask_tanaka', 'ask_habit'],
      ['ask_habit', 'tanaka_tips'],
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
    ['ask_length', '初めてなんですが'],
    ['ask_length', '乾杯の挨拶をするのは初めてなんですけど'],
    ['ask_length', '部長、初めてなんですが、どれぐらい話せばいいですか'],
    ['ask_tanaka', '相談したいことがあるんですけど'],
    ['ask_tanaka', 'そうなんです。初めてなんですが'],
    ['ask_habit', '落ち着いて話すようにしています'],
    ['ask_habit', 'はい、あります。ゆっくり話すようにしています'],
    ['ask_length', '初めてなんですけど、何分くらい話せばいいですか'],
    ['ask_tanaka', 'ちょっと相談があるんですが'],
    ['ask_tanaka', '実は、聞きたいことがあるんですが'],
    ['ask_tanaka', 'そうなんです。相談してもいいですか'],
    ['ask_habit', '早口にならないようにしています'],
    ['ask_habit', 'はい、いつもゆっくり話すようにしてます'],
    ['ask_habit', 'ゆっくり話します'],
  ])('%s accepts %s', (id, answer) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(inputOf(id).next)
  })

  it.each([
    ['ask_length', 'はい'],
    ['ask_length', '何時からですか'],
    ['ask_tanaka', 'いいえ'],
    ['ask_tanaka', 'はい'],
    ['ask_tanaka', 'そうなんです'],
    ['ask_tanaka', 'はい、そうです'],
    ['ask_habit', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day16-speech-ask')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day16.yaml has the quest at the office at 昼, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day16.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day16-speech-ask')
    expect(day.slots[i]).toEqual({ quest: 'day16-speech-ask', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
