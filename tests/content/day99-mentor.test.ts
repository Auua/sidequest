// Scripted playthrough of the real day99-mentor quest (content/quests/day99/mentor.yaml) with QuestRunner.
// Day 99, 昼 at the office (Mon 8 Mar; all profiles): the new role (田中さんに代わって), the 担当者変更 mail (私に代わり),
// 田中先輩's advice (一人で抱え込むべきではない; typed: 相談するべきです, 報告 and 田中さんに… branch) and 部長's
// 報告は早くするべきだ; answering a congratulation boastfully is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day99/mentor.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 99,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

function play(q: CompiledQuest, praise: number, answer: string, after: string, reply: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'announce', 'applause', 'nakamura_congrats'])
  expect(nodeOf(r)).toBe('praise')
  r.choose(praise)
  if (praise === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('praise_again')
    r.choose(0)
  }
  walk(r, ['tanaka_hears', 'mail_intro', 'mail', 'tanaka_mail', 'tanaka_advice', 'tanaka_story'])
  expect(r.submit('がんばります')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [after, 'buchou_comes', 'buchou_pass'])
  r.choose(reply)
  walk(r, ['buchou_ok', 'suzuki', 'tanaka_suzuki', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day99-mentor playthrough', () => {
  it('every path reaches the end and teaches に代わって and べきだ', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, 0, 'すぐ相談するべきです', 'tanaka_yes', 0),
        play(q, 1, '部長に報告します', 'tanaka_houkoku', 1),
        play(q, 2, '田中さんに相談します', 'tanaka_me', 0),
        play(q, 0, '一人で抱え込まないで、誰かに相談します', 'tanaka_yes', 1),
      ]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ni-kawatte', 'grammar:g-beki']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: a boastful answer gets a note, then only the two modest options', () => {
    const praise = node(fm, 'praise')
    if (praise.type !== 'choice') throw new Error('praise')
    expect(praise.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'praise_again')
    if (again.type !== 'choice') throw new Error('praise_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
  })

  it('the target grammar is in the text', () => {
    expect(text(fm, 'announce')).toContain('田中さんに代わって')
    expect(text(fm, 'tanaka_hears')).toContain('私に代わって')
    expect(text(fm, 'mail')).toContain('私に代わり、弊社の{player}が御社を担当いたします')
    expect(text(fm, 'tanaka_advice')).toContain('抱え込むべきではない')
    expect(text(fm, 'buchou_pass')).toContain('報告は早くするべきだ')
  })

  it('every accepted answer goes to its node', () => {
    const n = node(fm, 'beki_q')
    if (n.type !== 'input') throw new Error('beki_q')
    const lists: [string, { raw: string }[]][] = [['tanaka_yes', n.accept]]
    for (const b of n.branches ?? []) lists.push([b.next, b.accept])
    expect(lists.map(([next]) => next)).toEqual(['tanaka_yes', 'tanaka_houkoku', 'tanaka_me'])
    for (const [next, list] of lists) {
      for (const a of list) {
        const r = start(fm, 'beki_q')
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['がんばります', '大丈夫です', 'はい', '一人で抱え込むべきです', '一人で直します'])('beki_q rejects %s', (a) => {
    expect(start(fm, 'beki_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day99.yaml: the new role at 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day99.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day99-mentor', location: 'office', time: '昼' })
  })
})
