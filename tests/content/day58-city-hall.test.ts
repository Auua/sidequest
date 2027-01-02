// Scripted playthrough of the real day58-city-hall quest (content/quests/day58/city-hall.yaml) with QuestRunner.
// Day 58, the 市役所 on her 午後休 (all profiles): the 住民票の写し for the 通勤手当 check; her request at the desk; the
// wait question with か (どのぐらい待ちますか); the number ticket and the form; going to the empty counter early is the
// slip; one copy (二通 → fee_two); the コンビニ tip and 二階へは.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day58/city-hall.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 58,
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

describe('day58-city-hall playthrough', () => {
  it('main path: the request, どのぐらい待ちますか, one copy, the tip, 二階へは', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'soumu_mail', 'arrive', 'floor'])
    expect(nodeOf(r)).toBe('purpose_q')
    expect(r.submit('こんにちは')).toEqual({ correct: false })
    expect(r.submit('住民票の写しがほしいんですが')).toEqual({ correct: true })
    walk(r, ['guide_answer'])
    expect(r.submit('三時までに銀行に行きたいです')).toEqual({ correct: false })
    expect(r.submit('どのぐらい待ちますか')).toEqual({ correct: true })
    walk(r, ['guide_wait', 'ticket', 'form', 'fill'])
    r.choose(0)
    walk(r, ['called', 'clerk_hello'])
    r.choose(0)
    expect(nodeOf(r)).toBe('copies_q')
    expect(r.submit('三通です')).toEqual({ correct: false })
    expect(r.submit('一通です')).toEqual({ correct: true })
    walk(r, ['fee_one'])
    r.choose(1)
    walk(r, ['hand', 'juminhyo', 'tip'])
    r.choose(0)
    walk(r, ['pin', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-joshi-wa', 'grammar:g-ka-question']))
    expect(r.state.flags).toEqual({})
  })

  it('two copies → fee_two (六百円), rejoining at mynum_choice', () => {
    const r = start('copies_q')
    expect(r.submit('念のため二通お願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('fee_two')
    expect(lineText('fee_two')).toContain('六百円')
    walk(r, ['fee_two'])
    expect(nodeOf(r)).toBe('mynum_choice')
    expect(lineText('fee_one')).toContain('三百円')
  })

  it('slip: the empty 四番窓口 gets a note, then only waiting your turn', () => {
    const r = start('counter_choice')
    expect(choiceOf('counter_choice').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('counter_again')
    const again = choiceOf('counter_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('四番'))).toBe(false)
    r.choose(1)
    walk(r, ['called', 'clerk_hello'])
  })

  it('the documents and staff carry the canon and the news', () => {
    expect(lineText('soumu_mail')).toContain('一月二十九日（金）')
    expect(lineText('soumu_mail')).toContain('マイナンバーの記載がないもの')
    expect(lineText('arrive')).toContain('去年の秋に引っ越してきた')
    expect(lineText('guide_wait')).toContain('十分ぐらい')
    expect(lineText('guide_wait')).toContain('一時間以上')
    expect(lineText('juminhyo')).toContain('グリーンハイツ三〇五号')
    expect(lineText('tip')).toContain('コンビニでは')
    expect(lineText('pin')).toContain('二階へは')
    expect(lineText('guide_answer')).toContain('三番窓口では')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [['purpose_q', 'guide_answer'], ['wait_q', 'guide_wait'], ['copies_q', 'fee_one']] as const) {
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
    ['purpose_q', '住民票を取りたいんですが', 'guide_answer'],
    ['wait_q', '何分ぐらいかかりますか', 'guide_wait'],
    ['wait_q', '今日は混んでいますか', 'guide_wait'],
    ['copies_q', '一通でお願いします', 'fee_one'],
    ['copies_q', '二通です', 'fee_two'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['purpose_q', 'マイナンバーカードを作りたいんですが'],
    ['wait_q', 'どのぐらい待ちます'],
    ['wait_q', '急いでいます'],
    ['copies_q', '一個です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, station → city-hall 昼 slot first', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day58-city-hall')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day58.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day58-city-hall', location: 'station', away: 'city-hall', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  }, 120000)
})
