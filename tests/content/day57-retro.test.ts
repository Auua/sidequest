// Scripted playthrough of the real day57-retro quest (content/quests/day57/retro.yaml) with QuestRunner.
// Day 57 after lunch at the office (all profiles): the January retrospective. 間に合ったのは、早く相談したからです
// (a reason without から → why_plain); 鈴木さん per kohai_home (stayed | sent／unset); the board note 残業ばかりしていた
// (a plain note → write_plain); blaming 森課長 is the slip; the whiteboard document.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day57/retro.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 57,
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

describe('day57-retro playthrough', () => {
  it('main path (kohai_home unset → suzuki_sent): のは〜から, ばかり on the board, the whiteboard', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'bucho_rules', 'tanaka_good'])
    expect(nodeOf(r)).toBe('why_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('間に合ったのは、早く相談したからです')).toEqual({ correct: true })
    walk(r, ['bucho_why', 'holiday'])
    r.choose(0)
    walk(r, ['bucho_bad', 'suzuki_sent', 'bucho_kohai'])
    expect(nodeOf(r)).toBe('write_q')
    expect(r.submit('遊んでばかりいた')).toEqual({ correct: false })
    expect(r.submit('残業ばかりしていた')).toEqual({ correct: true })
    walk(r, ['write_ok', 'tanaka_test'])
    r.choose(1)
    walk(r, ['bucho_point', 'board', 'bucho_close', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-te-bakari-iru', 'grammar:g-no-wa-kara-da']))
    expect(r.state.flags).toEqual({})
  })

  it('kohai_home: stayed → suzuki_stayed; sent and other values → suzuki_sent; both rejoin at bucho_kohai', () => {
    const stayed = start('bucho_bad', { kohai_home: 'stayed' })
    walk(stayed, ['bucho_bad', 'suzuki_stayed'])
    expect(nodeOf(stayed)).toBe('bucho_kohai')
    expect(lineText('suzuki_stayed')).toContain('残ってもらって')
    for (const v of ['sent', 'something']) {
      const r = start('bucho_bad', { kohai_home: v })
      walk(r, ['bucho_bad', 'suzuki_sent'])
      expect(nodeOf(r)).toBe('bucho_kohai')
    }
    expect(lineText('suzuki_sent')).toContain('リストを送ったら')
    for (const id of ['suzuki_sent', 'suzuki_stayed']) expect(lineText(id)).toContain('残業ばかりしていました')
  })

  it('a reason without から → why_plain (のは〜からだ); a plain board note → write_plain (ばかり)', () => {
    const a = start('why_q')
    expect(a.submit('チームワークです')).toEqual({ correct: true })
    expect(nodeOf(a)).toBe('why_plain')
    expect(lineText('why_plain')).toContain('間に合ったのは')
    walk(a, ['why_plain', 'holiday'])
    const b = start('write_q')
    expect(b.submit('残業が多かった')).toEqual({ correct: true })
    expect(nodeOf(b)).toBe('write_plain')
    expect(lineText('write_plain')).toContain('残業ばかりしていた')
    walk(b, ['write_plain', 'tanaka_test'])
  })

  it('slip: blaming 森課長 gets a note, then only the two team points', () => {
    const r = start('her_point')
    expect(choiceOf('her_point').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('her_again')
    const again = choiceOf('her_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('森課長'))).toBe(false)
    r.choose(0)
    walk(r, ['bucho_point', 'board'])
  })

  it('the board and 部長 carry the canon', () => {
    const board = lineText('board')
    expect(board).toContain('デモに間に合った')
    expect(board).toContain('残業ばかりしていた')
    expect(board).toContain('一人で悩んでばかりいた')
    expect(lineText('holiday')).toContain('済んだのは')
    expect(lineText('bucho_close')).toContain('二月二十六日の納品')
    expect(lineText('tanaka_test')).toContain('森課長も来る')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [['why_q', 'bucho_why'], ['write_q', 'write_ok']] as const) {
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
    ['why_q', 'みんなで協力したからだと思います', 'bucho_why'],
    ['why_q', '鈴木さんのテストがあったからです', 'bucho_why'],
    ['why_q', '皆さんのおかげです', 'why_plain'],
    ['write_q', '一人で悩んでばかりいた', 'write_ok'],
    ['write_q', '謝ってばかりいました', 'write_ok'],
    ['write_q', '一人で悩んでいた', 'write_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['why_q', '運がよかったからです'],
    ['why_q', '相談しなかったからです'],
    ['write_q', '早く帰った'],
    ['write_q', 'テストばかりしていた'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, office 昼 slot second', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day57-retro')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day57.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day57-retro', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  }, 120000)
})
