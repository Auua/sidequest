// Scripted playthrough of the real day64-new-project quest (content/quests/day64/new-project.yaml) with QuestRunner.
// Day 64, office 昼 (Mon 1 Feb, all profiles): development starts; she leads 鈴木さん on the 予約一覧 screen;
// Nを＋自動詞の使役形 (typed in bucho_q), 連用形名詞, ないといけない, Nに他動詞の使役 review; the slip is raking up
// his January late nights in front of 部長.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day64/new-project.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 64,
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const everyAccept = (pairs: [string, string][]) => {
  for (const [id, next] of pairs) {
    for (const a of inputOf(id).accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
  }
}

describe('day64-new-project playthrough', () => {
  it('main path: 鈴木さんを一人で作業させてみます → shieki_ok, every target taught', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'bucho_part', 'bucho_why', 'bucho_lead'])
    r.choose(0)
    walk(r, ['suzuki_worry'])
    r.choose(0)
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('鈴木さんを一人で作業させてみます')).toEqual({ correct: true })
    walk(r, ['shieki_ok', 'bucho_test', 'suzuki_yes', 'bucho_date', 'desk', 'suzuki_kangae'])
    r.choose(1)
    walk(r, ['suzuki_idea', 'tanaka_help', 'split', 'evening', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-jidoushi-shieki', 'grammar:g-renyoukei-meishi', 'grammar:g-nai-to-ikenai', 'grammar:g-shieki-ni-wo', 'grammar:g-te-ageru']),
    )
  })

  it('てもらう／任せる → morau_ok, 一緒にやります → together_ok, each said with 一人で作業させる', () => {
    for (const [answer, next] of [
      ['鈴木さんに一人でやってもらいます', 'morau_ok'],
      ['鈴木さんに任せます', 'morau_ok'],
      ['最初は一緒にやります', 'together_ok'],
    ] as const) {
      const r = start('bucho_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe(next)
      expect(lineOf(next).text.raw).toContain('一人で作業させ')
      r.advance()
      expect(nodeOf(r)).toBe('bucho_test')
    }
  })

  it('slip: bringing up his late nights gets a note, then only the two good options', () => {
    expect(choiceOf('encourage').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('encourage')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('encourage_again')
    const again = choiceOf('encourage_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('毎晩'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('bucho_q')
  })

  it('the grammar lines', () => {
    expect(lineOf('bucho_why').text.raw).toContain('お客様を待たせる')
    expect(lineOf('suzuki_worry').text.raw).toContain('部長を心配させて')
    expect(lineOf('split').text.raw).toContain('鈴木さんを一人で作業させて')
    expect(lineOf('bucho_test').text.raw).toContain('鈴木さんに書かせて')
    expect(lineOf('bucho_date').text.raw).toContain('終わらせないといけない')
    expect(lineOf('bucho_date').text.raw).toContain('二月二十四日')
    for (const [id, w] of [['open', '始まり'], ['suzuki_kangae', '考え'], ['suzuki_idea', '休み'], ['tanaka_help', '手伝い'], ['evening', '帰り']] as const)
      expect(lineOf(id).text.raw).toContain(w)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept([['bucho_q', 'shieki_ok']])
  })

  it.each([
    ['一人でやらせてみようと思います', 'shieki_ok'],
    ['まず鈴木さんに一人で作業させてみます', 'shieki_ok'],
    ['任せてみます', 'morau_ok'],
    ['二人でやります', 'together_ok'],
  ])('bucho_q accepts %s', (answer, next) => {
    const r = start('bucho_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['はい'], ['私がやります'], ['鈴木さんが一人で作業します']])('bucho_q rejects %s', (answer) => {
    expect(start('bucho_q').submit(answer)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums()
  })

  it('day64.yaml: the office quest comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day64.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day64-new-project', location: 'office', time: '昼' })
  })
})
