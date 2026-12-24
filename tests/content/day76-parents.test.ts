// Scripted playthrough of the real day76-parents quest (content/quests/day76/parents.yaml) with QuestRunner.
// Day 76, 昼 at ハルトの実家 (Sat 13 Feb, f-m only): greetings, お邪魔します (typed), 正座 (stretching the legs out is
// the slip), the gift per temiyage (てくださいます), lunch, いくら〜ても, 伺っています (typed).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day76/parents.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 76,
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
const day = () => parseDayYaml(readFileSync('content/days/day76.yaml', 'utf8'))
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const allAccepts = (id: string, want: string, branch?: number) => {
  const n = inputOf(id)
  const list = branch === undefined ? n.accept : n.branches![branch]!.accept
  for (const a of list) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(want)
    }
  }
}

describe('day76-parents playthrough', () => {
  for (const [flag, node] of [
    ['wagashi', 'r_wagashi'],
    ['fruit', 'r_fruit'],
    ['local', 'r_local'],
    [undefined, 'r_none'],
  ] as const) {
    it(`main path, temiyage ${flag ?? 'unset'} → ${node}; partner +1, no flags set`, () => {
      const flags: Record<string, string> = flag ? { temiyage: flag } : {}
      const r = new QuestRunner(quest, fresh(flags))
      walk(r, ['arrive', 'mom_door'])
      r.choose(0)
      walk(r, ['mom_greet'])
      expect(r.submit('ただいま')).toEqual({ correct: false })
      expect(r.submit('お邪魔します')).toEqual({ correct: true })
      walk(r, ['room', 'dad_hi', 'mom_kuzushi'])
      r.choose(0)
      walk(r, ['kizukai'])
      r.choose(0)
      walk(r, [node, 'dad_nod', 'lunch', 'karaage', 'mom_ikura'])
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、いろいろ伺っています')).toEqual({ correct: true })
      walk(r, ['mom_phone', 'mom_iuk', 'mom_photo'])
      r.choose(1)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ikura-temo', 'grammar:g-te-kudasaimasu', 'grammar:g-go-itadaku']))
      expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
    })
  }

  it('the gift reactions: どら焼き／ゼリー／パン屋, unset names none; all use 選んでくださって', () => {
    expect(lineOf('r_wagashi').text.raw).toContain('どら焼き')
    expect(lineOf('r_fruit').text.raw).toContain('ゼリー')
    expect(lineOf('r_local').text.raw).toContain('パン屋')
    for (const w of ['どら焼き', 'ゼリー', 'パン屋']) expect(lineOf('r_none').text.raw).not.toContain(w)
    for (const id of ['r_wagashi', 'r_fruit', 'r_local', 'r_none']) expect(lineOf(id).text.raw).toContain('選んでくださって')
  })

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['greet', 1, 'mom_greet'],
      ['legs', 1, 'kizukai'],
      ['legs_again', 0, 'kizukai'],
      ['legs_again', 1, 'kizukai'],
      ['give', 1, 'br_wagashi'],
      ['ski', 0, 'close'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r) === next || (next === 'br_wagashi' && nodeOf(r) === 'r_none')).toBe(true)
    }
  })

  it('slip: stretching the legs out gets a note, then only the two polite options', () => {
    expect(choiceOf('legs').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('legs')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('legs_again')
    const again = choiceOf('legs_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('のばす'))).toBe(false)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    allAccepts('ojama', 'room')
    allAccepts('mom_q', 'mom_phone')
  })

  it.each(['お邪魔します', 'おじゃまします', 'お邪魔いたします', '失礼します', 'はい、お邪魔します', 'ありがとうございます。お邪魔します'])('ojama accepts %s', (a) => {
    const r = start('ojama')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('room')
  })

  it.each(['ただいま', 'いただきます', 'こんにちは', 'ありがとうございます', 'お邪魔しました', 'はい'])('ojama rejects %s', (a) => {
    expect(start('ojama').submit(a)).toEqual({ correct: false })
  })

  it.each(['伺っています', 'お話は伺っています', 'ハルトさんから伺っています', '少しだけ伺っています', 'いろいろ聞いています', '伺ってます'])('mom_q accepts %s', (a) => {
    const r = start('mom_q')
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('mom_phone')
  })

  it.each(['はい', 'いいえ', '伺います', '知りません'])('mom_q rejects %s', (a) => {
    expect(start('mom_q').submit(a)).toEqual({ correct: false })
  })

  it('the grammar lines: いくら食べても, いくら言っても (tatoeba), 作ってくださって, お気遣いいただいて, と申します', () => {
    expect(lineOf('mom_ikura').text.raw).toBe('この子、いくら食べても、太らないのよ。')
    expect(lineOf('mom_ikura').source).toBe('tatoeba:10100878')
    expect(lineOf('mom_iuk').text.raw).toBe('「たまには電話して」って、私がいくら言っても、聞こうとしないのよ。')
    expect(lineOf('lunch').text.raw).toContain('作ってくださって')
    expect(lineOf('kizukai').text.raw).toContain('お気遣いいただいて')
    expect(choiceOf('greet').options.every((o) => o.text.raw.includes('と申します'))).toBe(true)
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    minimums()
  })

  it('day76.yaml: the parents slot is second, away haruto-home 昼', () => {
    expect(day().slots[1]).toEqual({ quest: 'day76-parents', location: 'station', away: 'haruto-home', time: '昼' })
  })
})
