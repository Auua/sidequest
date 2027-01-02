// Scripted playthrough of the real day53-sato-slip quest (content/quests/day53/sato-slip.yaml) with QuestRunner.
// Day 53 朝 at home (all profiles): 佐藤さん slips on the frozen path and hurts her right wrist. 119 review (110番 →
// wrong_110), 腫れないうちに冷やしたほうがいいです (without ないうちに → cool_plain), 金魚にえさをやればいいんですね (あげる →
// yaru_ageru), 遅刻しそうですけど is the slip; sets sato_helped.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day53/sato-slip.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 53,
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

describe('day53-sato-slip playthrough', () => {
  it('main path: 119, 腫れないうちに, 金魚にえさをやる, a kind reply; sato_helped', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'fall'])
    r.choose(0)
    walk(r, ['sato_pain'])
    expect(r.submit('大丈夫ですか')).toEqual({ correct: false })
    expect(r.submit('救急車を呼びましょうか')).toEqual({ correct: true })
    walk(r, ['sato_no', 'wrist', 'home'])
    expect(r.submit('冷やして')).toEqual({ correct: false })
    expect(r.submit('腫れないうちに冷やしたほうがいいです')).toEqual({ correct: true })
    walk(r, ['sato_ice', 'sato_clinic', 'request'])
    expect(r.submit('わかりました')).toEqual({ correct: false })
    expect(r.submit('金魚にえさをやればいいんですね')).toEqual({ correct: true })
    walk(r, ['sato_amount', 'sato_late', 'sato_sorry'])
    r.choose(0)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(expect.arrayContaining(['grammar:g-nai-uchi-ni', 'grammar:g-ni-wo-yaru', 'grammar:g-dake-da']))
    expect(r.state.flags).toEqual({ sato_helped: true })
    expect(r.state.relationships.sato).toBe(1)
  })

  it('110番 branches to her own correction, then rejoins', () => {
    const r = start('q119')
    expect(r.submit('110番に電話しましょうか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('wrong_110')
    expect(lineText('wrong_110')).toContain('救急車は119番')
    walk(r, ['wrong_110'])
    expect(nodeOf(r)).toBe('sato_no')
  })

  it('without ないうちに → cool_plain; あげる → yaru_ageru; both model the target and rejoin', () => {
    let r = start('cool_q')
    expect(r.submit('早く冷やしましょう')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cool_plain')
    expect(lineText('cool_plain')).toContain('腫れないうちに')
    walk(r, ['cool_plain'])
    expect(nodeOf(r)).toBe('sato_ice')
    r = start('yaru_q')
    expect(r.submit('金魚にえさをあげればいいんですね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('yaru_ageru')
    expect(lineText('yaru_ageru')).toContain('金魚にえさをやる')
    walk(r, ['yaru_ageru'])
    expect(nodeOf(r)).toBe('sato_amount')
  })

  it('slip: 遅刻しそうですけど gets a note, then only the two kind replies (no sato bonus); sato_helped still set', () => {
    const r = start('reply')
    expect(choiceOf('reply').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    const again = choiceOf('reply_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('遅刻'))).toBe(false)
    r.choose(1)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ sato_helped: true })
    expect(r.state.relationships.sato ?? 0).toBe(0)
  })

  it('carries the canon: right wrist, Thu and Fri mornings, her daughter on Saturday', () => {
    expect(lineText('sato_pain')).toContain('右の手首')
    expect(lineText('request')).toContain('今朝と明日の朝')
    expect(lineText('request')).toContain('土曜日には娘が来てくれる')
    expect(lineText('sato_clinic')).toContain('駅前のクリニック')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['q119', 'sato_no'],
      ['cool_q', 'sato_ice'],
      ['yaru_q', 'sato_amount'],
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
    ['q119', '119番に電話しましょうか', 'sato_no'],
    ['q119', '病院に行きましょうか', 'sato_no'],
    ['cool_q', '手首が腫れないうちに冷やしたほうがいいです', 'sato_ice'],
    ['yaru_q', '金魚にえさをやって、花に水をやります', 'sato_amount'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['q119', 'タクシーを呼びましょうか'],
    ['cool_q', '腫れないうちに温めましょう'],
    ['yaru_q', '金魚に水をやります'],
    ['yaru_q', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, home 朝 slot first', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day53-sato-slip')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day53.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day53-sato-slip', location: 'home', time: '朝' })
  }, 120000)
})
