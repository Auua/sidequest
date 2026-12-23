// Scripted playthrough of the real day56-ski quest (content/quests/day56/ski.yaml) with QuestRunner.
// Day 56, 昼 at 雪野スキー場 (Sun 24 Jan, no-walk, all profiles): renting skis, the beginners' lesson; compound verbs
// (滑り出す typed in fall_q; 言い忘れる, 滑り始める, 滑り終わる, 滑り続ける, 乗り換える in lines); sitting in the middle of
// the slope is the slip; f-m: ハルト is there (rental, before the lesson, after it).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day56/ski.yaml', 'utf8')
let quest: CompiledQuest
let alone: CompiledQuest
let male: CompiledQuest
const fresh = (): StoryState => ({
  day: 56,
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
  male = await compileFixture(SRC, 'm-f')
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

describe('day56-ski playthrough', () => {
  it('main path: boots 24, just right, 滑り出しました, the edge, ハの字を大きくします', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'rental_hi', 'form'])
    expect(nodeOf(r)).toBe('boots_q')
    expect(r.submit('25センチです')).toEqual({ correct: false })
    expect(r.submit('24センチでお願いします')).toEqual({ correct: true })
    walk(r, ['boots_try'])
    r.choose(0)
    walk(r, ['wear', 'to_lesson', 'teacher_hi', 'hanoji', 'slide_out'])
    expect(r.submit('大丈夫です')).toEqual({ correct: false })
    expect(r.submit('板が急に滑り出しました')).toEqual({ correct: true })
    walk(r, ['wasure'])
    r.choose(0)
    expect(nodeOf(r)).toBe('stop_q')
    expect(r.submit('ハの字を大きくします')).toEqual({ correct: true })
    walk(r, ['lift', 'run', 'finish'])
    r.choose(0)
    walk(r, ['lesson_end', 'meet', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    for (const w of ['滑り出す', '言い忘れる', '乗り換える', '似合う', 'リフト']) expect(words.some((t) => t.includes(w)), w).toBe(true)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-fukugou-doushi', 'grammar:g-yasui-nikui', 'grammar:g-te-miru']))
  })

  it('tight boots → boots_bigger; a plain 止まれませんでした → fall_plain; ハの字にします → stop_half; 転びます → stop_fall', () => {
    const r = start('boots_fit')
    r.choose(1)
    walk(r, ['boots_bigger', 'wear'])
    const f = start('fall_q')
    expect(f.submit('止まれませんでした')).toEqual({ correct: true })
    expect(nodeOf(f)).toBe('fall_plain')
    expect(lineOf(quest, 'fall_plain').text.raw).toContain('滑り出した')
    f.advance()
    expect(nodeOf(f)).toBe('wasure')
    for (const [answer, next] of [
      ['ハの字にします', 'stop_half'],
      ['転びます', 'stop_fall'],
    ] as const) {
      const s = start('stop_q')
      expect(s.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(s)).toBe(next)
      s.advance()
      expect(nodeOf(s)).toBe('lift')
    }
  })

  it('slip: sitting where she fell gets a note, then only the two good options', () => {
    const r = start('rest')
    expect(choiceOf('rest').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('rest_again')
    const again = choiceOf('rest_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('そのまま'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('stop_q')
  })

  it('f-m: ハルト speaks at the rental, before the lesson and after it; alone the staff, narration and the teacher', () => {
    for (const id of ['wear', 'to_lesson', 'meet']) {
      expect(lineOf(quest, id).speaker, id).toBe('partner')
      expect(lineOf(alone, id).speaker, id).not.toBe('partner')
    }
    expect(lineOf(quest, 'arrive').text.raw).toContain('ハルト')
    for (const id of Object.keys(alone.nodes)) {
      const n = alone.nodes[id]
      if (n && 'text' in n && n.text && typeof n.text === 'object') expect(n.text.raw, id).not.toContain('ハルト')
    }
  })

  it('the form and the accepted boot size follow the player: 二十四センチ, or 二十七センチ for a male player', () => {
    expect(lineOf(quest, 'form').text.raw).toContain('二十四センチ')
    expect(lineOf(male, 'form').text.raw).toContain('二十七センチ')
    expect(start('boots_q', male).submit('27センチです')).toEqual({ correct: true })
    expect(start('boots_q', male).submit('24センチです')).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['boots_q', 'boots_try'],
      ['fall_q', 'wasure'],
      ['stop_q', 'lift'],
    ] as const) {
      for (const a of inputOf(quest, id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['boots_q', '24です', 'boots_try'],
    ['boots_q', '靴は二十四センチです', 'boots_try'],
    ['fall_q', '急に滑り出して止まれませんでした', 'wasure'],
    ['fall_q', '急に滑り出しちゃいました', 'wasure'],
    ['fall_q', '転んじゃいました', 'fall_plain'],
    ['stop_q', 'はのじをおおきくします', 'lift'],
    ['stop_q', '板の後ろを広げます', 'lift'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['boots_q', 'はい'],
    ['boots_q', '24.5センチです'],
    ['fall_q', 'ありがとうございます'],
    ['fall_q', '滑り始めました'],
    ['stop_q', 'ハの字を小さくします'],
    ['stop_q', '止まります'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day56-ski')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day56.yaml: ski is the first slot, a no-walk slot at the ski slope', () => {
    const day = parseDayYaml(readFileSync('content/days/day56.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day56-ski', location: 'away', away: 'ski-slope', time: '昼' })
  })
})
