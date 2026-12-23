// Scripted playthrough of the real day63-ume quest (content/quests/day63/ume.yaml) with QuestRunner.
// Day 63, 昼 at 中央公園 (Sun 31 Jan, away from the station, all profiles): the 梅まつり; Adj＋がり (寒がり typed in
// samui_q; 暑がり, 怖がり in lines); pulling a plum branch is the slip; alone 佐藤さん and her daughter, f-m ハルト.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day63/ume.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 63,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
  male = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day63-ume playthrough', () => {
  for (const [name, get, count] of [
    ['alone (f-f)', () => alone, '三つください'],
    ['f-m', () => quest, '二つください'],
  ] as const) {
    it(`main path ${name}: 私も寒がりです, outside the rope, the 甘酒`, () => {
      const q = get()
      const r = new QuestRunner(q, fresh())
      walk(r, ['arrive', 'meet', 'intro'])
      r.choose(0)
      walk(r, ['samugari'])
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('私も寒がりです')).toEqual({ correct: true })
      walk(r, ['same_cold', 'sign', 'sign_talk', 'smell'])
      r.choose(0)
      walk(r, ['kowagari', 'kowagari2', 'stall', 'order_think'])
      expect(r.submit('一つください')).toEqual({ correct: false })
      expect(r.submit(count)).toEqual({ correct: true })
      walk(r, ['paid', 'warm', 'part', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
      expect(words.length).toBeGreaterThanOrEqual(18)
      expect(words.length).toBeLessThanOrEqual(26)
      for (const w of ['寒がり', '怖がり', '梅', '甘酒']) expect(words.some((t) => t.includes(w)), w).toBe(true)
      expect(r.state.taughtToday).toContain('grammar:g-gari')
    })
  }

  it('alone: 佐藤さん, her daughter (と聞きました) and the three 甘酒; no ハルト anywhere', () => {
    expect(lineOf(alone, 'meet').speaker).toBe('sato')
    expect(lineOf(alone, 'intro').speaker).toBe('sato-musume')
    expect(lineOf(alone, 'intro').text.raw).toContain('と聞きました')
    expect(lineOf(alone, 'intro').teachIds).toContain('grammar:g-to-kiita')
    expect(lineOf(male, 'intro').speaker).toBe('sato-musume')
    expect(lineOf(alone, 'paid').text.raw).toContain('三つ')
    for (const q of [alone, male]) {
      for (const id of Object.keys(q.nodes)) {
        const n = q.nodes[id]
        if (n && 'text' in n && n.text && typeof n.text === 'object') expect(n.text.raw, id).not.toContain('ハルト')
        if (n && 'speaker' in n) expect(n.speaker, id).not.toBe('partner')
      }
    }
  })

  it('f-m: ハルト is 寒がり and 怖がり, and 佐藤さん does not appear', () => {
    for (const id of ['meet', 'samugari', 'same_cold', 'kowagari2', 'warm', 'part']) expect(lineOf(quest, id).speaker, id).toBe('partner')
    expect(lineOf(quest, 'intro').speaker).toBeUndefined()
    expect(lineOf(quest, 'samugari').text.raw).toContain('寒がり')
    expect(lineOf(quest, 'kowagari2').text.raw).toContain('怖がり')
    expect(lineOf(quest, 'paid').text.raw).toContain('二つ')
    for (const id of Object.keys(quest.nodes)) {
      const n = quest.nodes[id]
      if (n && 'speaker' in n) expect(n.speaker, id).not.toMatch(/^sato/)
    }
  })

  it('a plain 寒いのは苦手です → cold_plain, 平気です／暑がりです → not_cold, each with がり, rejoining at the sign', () => {
    for (const [answer, next] of [
      ['寒いのは苦手です', 'cold_plain'],
      ['平気です', 'not_cold'],
      ['私は暑がりです', 'not_cold'],
    ] as const) {
      for (const q of [quest, alone]) {
        const r = start('samui_q', q)
        expect(r.submit(answer)).toEqual({ correct: true })
        expect(nodeOf(r)).toBe(next)
        expect(lineOf(q, next).text.raw).toMatch(/がり/)
        r.advance()
        expect(nodeOf(r)).toBe('sign')
      }
    }
  })

  it('slip: pulling a branch gets a note, then only the two good options', () => {
    for (const q of [quest, alone]) {
      expect(choiceOf(q, 'photo').options.filter((o) => o.etiquette).length).toBe(1)
      const r = start('photo', q)
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('photo_again')
      const again = choiceOf(q, 'photo_again').options.map((o) => o.text.raw)
      expect(again).toHaveLength(2)
      expect(again.some((t) => t.includes('引き寄せ'))).toBe(false)
      r.choose(1)
      expect(nodeOf(r)).toBe('kowagari')
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const q of [quest, alone]) {
      for (const [id, next] of [
        ['samui_q', 'same_cold'],
        ['order_q', 'paid'],
      ] as const) {
        for (const a of inputOf(q, id).accept) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id, q)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  })

  it.each([
    ['samui_q', 'わたしもさむがりです', 'same_cold'],
    ['samui_q', '実は私も寒がりなんです', 'same_cold'],
    ['samui_q', '私も寒がりだよ', 'same_cold'],
    ['samui_q', '全然平気じゃないです', 'cold_plain'],
    ['samui_q', 'うん、平気', 'not_cold'],
    ['samui_q', '寒がりじゃないです', 'not_cold'],
    ['order_q', 'みっつください', 'paid'],
    ['order_q', '甘酒を三杯お願いします', 'paid'],
  ])('alone %s accepts %s', (id, answer, next) => {
    const r = start(id, alone)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['samui_q', 'うん'],
    ['samui_q', '寒がっています'],
    ['samui_q', 'ありがとう'],
    ['order_q', '二つください'],
    ['order_q', '甘酒ください'],
  ])('alone %s rejects %s', (id, answer) => {
    expect(start(id, alone).submit(answer)).toEqual({ correct: false })
  })

  it('f-m order_q wants two, not three', () => {
    expect(start('order_q').submit('甘酒を二つください')).toEqual({ correct: true })
    expect(start('order_q').submit('三つください')).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day63-ume')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day63.yaml: the plum walk is the first slot, away at the park from the station', () => {
    const day = parseDayYaml(readFileSync('content/days/day63.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day63-ume', location: 'station', away: 'park', time: '昼' })
  })
})
