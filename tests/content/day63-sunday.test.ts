// Scripted playthrough of the real day63-sunday quest (content/quests/day63/sunday.yaml) with QuestRunner.
// Day 63, 夜 at home (Sun 31 Jan, all profiles): the week ahead in her 手帳; ruling 7 carries のようだ／のような and
// と聞いた for every profile (合格したと聞きました typed in reply_q); a sticker-only reply to 田中先輩 is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day63/sunday.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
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
  alone = await compileFixture(SRC, 'm-f')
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

describe('day63-sunday playthrough', () => {
  for (const [name, get] of [
    ['f-m', () => quest],
    ['alone (m-f)', () => alone],
  ] as const) {
    it(`main path ${name}: the 手帳, 合格したと聞きました, a reply in words`, () => {
      const r = new QuestRunner(get(), fresh())
      walk(r, ['home', 'photos', 'photo2', 'techo', 'calendar', 'mama', 'setsubun', 'tanaka'])
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、鈴木さんから、合格したと聞きました')).toEqual({ correct: true })
      walk(r, ['tanaka_yes'])
      r.choose(0)
      walk(r, ['weather', 'heard', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
      expect(words.length).toBeGreaterThanOrEqual(18)
      expect(words.length).toBeLessThanOrEqual(26)
      // Ruling 7: both day63-parents-hint targets reach every profile here.
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-no-you-da', 'grammar:g-to-kiita']))
    })
  }

  it('ruling 7: のよう and と聞いた lines in every profile', () => {
    for (const q of [quest, alone]) {
      expect(lineOf(q, 'photos').text.raw).toContain('雪のようだった')
      expect(lineOf(q, 'photo2').text.raw).toMatch(/のよう/)
      expect(lineOf(q, 'weather').text.raw).toContain('と聞いた')
      expect(lineOf(q, 'heard').text.raw).toMatch(/と(、[^。]*から)?聞いた/)
    }
    expect(lineOf(alone, 'photo2').text.raw).toContain('姉妹のような親子')
    expect(lineOf(alone, 'heard').text.raw).toContain('佐藤さんから聞いた')
  })

  it('f-m: ハルト and his parents in her thoughts; alone: no ハルト', () => {
    expect(lineOf(quest, 'home').text.raw).toContain('ハルト')
    expect(lineOf(quest, 'heard').text.raw).toContain('ご両親')
    expect(lineOf(quest, 'heard').teachIds).toContain('grammar:g-koto-ni-natte-iru')
    for (const id of Object.keys(alone.nodes)) {
      const n = alone.nodes[id]
      if (n && 'text' in n && n.text && typeof n.text === 'object') expect(n.text.raw, id).not.toContain('ハルト')
    }
  })

  it('the calendar: development, 母の誕生日 on Tuesday, 節分, 立春, the 納品 on 26 Feb', () => {
    const t = lineOf(quest, 'calendar').text.raw
    for (const s of ['二月一日　月曜日　開発スタート', '二月二日　火曜日　母の誕生日', '二月三日　水曜日　節分', '二月四日　木曜日　立春', '二月二十六日　金曜日　納品']) expect(t).toContain(s)
  })

  it('a plain はい、聞きました → tanaka_plain, where 先輩 says it with と聞いて', () => {
    const r = start('reply_q')
    expect(r.submit('はい、聞きました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('tanaka_plain')
    expect(lineOf(quest, 'tanaka_plain').text.raw).toContain('合格したと聞いて')
    r.advance()
    expect(nodeOf(r)).toBe('send')
  })

  it('slip: a sticker only gets a note, then only the two worded replies', () => {
    expect(choiceOf('send').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('send')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('send_again')
    const again = choiceOf('send_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('だけ'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('weather')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const a of inputOf('reply_q').accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('reply_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('tanaka_yes')
      }
    }
  })

  it.each([
    ['合格したって聞きました', 'tanaka_yes'],
    ['本人から合格したと聞きました', 'tanaka_yes'],
    ['合格したと聞きましたよ', 'tanaka_yes'],
    ['鈴木さんから聞きました', 'tanaka_plain'],
    ['はい、知っています', 'tanaka_plain'],
  ])('reply_q accepts %s', (answer, next) => {
    const r = start('reply_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['いいえ'], ['合格しました'], ['ありがとうございます']])('reply_q rejects %s', (answer) => {
    expect(start('reply_q').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day63-sunday')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day63.yaml: plum walk, parents hint, the quiet evening, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day63.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day63-ume', 'day63-parents-hint', 'day63-sunday', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day63-sunday', location: 'home', time: '夜' })
  })
})
