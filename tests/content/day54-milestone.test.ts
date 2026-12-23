// Scripted playthrough of the real day54-milestone quest (content/quests/day54/milestone.yaml) with QuestRunner.
// Day 54 lunchtime at the office (all profiles): 小林さん's mail approves the booking screen (問題は何もありません
// でした); 部長 is pleased (森課長が喜ばれていた, 来られる); she credits the team (皆さんのおかげです; おかげさまで →
// okagesama, a plain thanks → thanks); 鈴木さん per kohai_home (sent | stayed | unset); the reply to 小林さん (了解です！
// is the slip); she leaves at 定時.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day54/milestone.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 54,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day54-milestone playthrough', () => {
  it('main path (kohai_home unset): 皆さんのおかげです, kohai_plain, the polite reply, 定時', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mail_in', 'kobayashi_mail', 'ok_line', 'tanaka_ask'])
    r.choose(0)
    walk(r, ['tanaka_glad', 'bucho', 'praise'])
    expect(nodeOf(r)).toBe('okage_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('皆さんのおかげです')).toEqual({ correct: true })
    walk(r, ['bucho_team', 'kohai_plain', 'bucho_suzuki'])
    expect(nodeOf(r)).toBe('reply_choice')
    r.choose(0)
    walk(r, ['reply_sent', 'teiji'])
    r.choose(1)
    walk(r, ['leave'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-okage-de', 'grammar:g-ukemi-sonkei', 'grammar:g-gimonshi-mo-nai']))
    expect(r.state.flags).toEqual({})
  })

  it('kohai_home sent → kohai_sent; stayed → kohai_stayed; both reach bucho_suzuki', () => {
    const sent = start('bucho_team', { kohai_home: 'sent' })
    walk(sent, ['bucho_team', 'kohai_sent'])
    expect(nodeOf(sent)).toBe('bucho_suzuki')
    expect(lineText('kohai_sent')).toContain('田中さんに見ていただいたおかげで')
    const stayed = start('bucho_team', { kohai_home: 'stayed' })
    walk(stayed, ['bucho_team', 'kohai_stayed'])
    expect(nodeOf(stayed)).toBe('bucho_suzuki')
    expect(lineText('kohai_stayed')).toContain('毎晩遅くまで')
    const other = start('bucho_team', { kohai_home: 'something' })
    walk(other, ['bucho_team', 'kohai_plain'])
  })

  it('おかげさまで → okagesama, a plain thanks → thanks; both model おかげ and skip bucho_team', () => {
    const a = start('okage_q')
    expect(a.submit('おかげさまで')).toEqual({ correct: true })
    expect(nodeOf(a)).toBe('okagesama')
    expect(lineText('okagesama')).toContain('何もしていない')
    expect(lineText('okagesama')).toContain('おかげだ')
    walk(a, ['okagesama', 'kohai_plain'])
    const b = start('okage_q', { kohai_home: 'sent' })
    expect(b.submit('ありがとうございます')).toEqual({ correct: true })
    expect(nodeOf(b)).toBe('thanks')
    expect(lineText('thanks')).toContain('チームのおかげ')
    walk(b, ['thanks', 'kohai_sent'])
  })

  it('slip: 了解です！ gets a note, then only the two polite replies', () => {
    const r = start('reply_choice')
    expect(choiceOf('reply_choice').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = choiceOf('reply_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('了解'))).toBe(false)
    r.choose(1)
    walk(r, ['reply_sent', 'teiji'])
  })

  it('the mail and 部長 carry the canon', () => {
    const mail = lineText('kobayashi_mail')
    expect(mail).toContain('問題は何もありませんでした')
    expect(mail).toContain('開発を進めていただけますでしょうか')
    expect(lineText('bucho')).toContain('喜ばれていた')
    expect(lineText('bucho')).toContain('来られる')
    expect(lineText('teiji')).toContain('定時')
    expect(lineText('reply_sent')).toContain('六時')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = inputOf('okage_q')
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('okage_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('bucho_team')
      }
    }
  })

  it.each([
    ['いえ、みんなのおかげです', 'bucho_team'],
    ['とんでもないです。田中さんと鈴木さんのおかげです', 'bucho_team'],
    ['皆さんが手伝ってくれたおかげです', 'bucho_team'],
    ['部長のおかげです', 'okagesama'],
    ['恐れ入ります', 'thanks'],
  ])('okage_q accepts %s', (answer, next) => {
    const r = start('okage_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['はい'], ['皆さんのせいです'], ['私のおかげです'], ['自分でもよくできたと思います']])('okage_q rejects %s', (answer) => {
    expect(start('okage_q').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, office 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day54-milestone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day54.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day54-milestone', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  }, 120000)
})
