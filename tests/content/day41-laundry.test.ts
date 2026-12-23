// Scripted playthrough of the real day41-laundry quest (content/quests/day41/laundry.yaml) with QuestRunner.
// Day 41, 昼 at the コインランドリー: the washer-dryer instructions (押すだけで), someone's washing left in the big machine
// (typed 誰かの洗濯物が残っているようです／みたいです; a plain statement → staff_plain), reading the time aloud (七十分;
// 一時間くらい → time_rough), the slip (shopping till evening), and the flags laundry_wait and laundry_done.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day41/laundry.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 41,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day41-laundry playthrough', () => {
  it('main path (f-m): ようです, 七十分, the café', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'inside', 'sign', 'easy', 'coins', 'open', 'notice', 'staff_in'])
    expect(r.submit('すみません、この洗濯機に、誰かの洗濯物が残っているようです')).toEqual({ correct: true })
    walk(r, ['staff_yes', 'staff_keep'])
    expect(r.submit('約七十分ですね')).toEqual({ correct: true })
    walk(r, ['start'])
    expect(nodeOf(r)).toBe('wait')
    r.choose(0)
    walk(r, ['back', 'owner'])
    r.choose(0)
    walk(r, ['fluffy', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ laundry_wait: 'cafe', laundry_done: true })
    const taught = r.state.taughtToday
    for (const w of ['毛布', '洗濯機', 'コインランドリー', '乾燥機', '並ぶ', '回る', '乾燥', '洗剤', '自動', '取り出す', '干す', '乾く', '両替機', '替える', '百円玉', '一台', '触る', 'たつ', '年配', 'だいぶ', '預かる', '台', '持ち主', '謝る', 'ふかふか', '匂い', 'お日様', 'たたむ']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-dake-de', 'g-you-desu', 'g-mitai', 'g-te-aru', 'g-te-oku']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path (m-m): plain statement, 一時間くらい, the slip, the supermarket', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['arrive', 'inside', 'sign', 'easy', 'coins', 'open', 'notice', 'staff_in'])
    expect(r.submit('洗濯物が残っているんですが')).toEqual({ correct: true })
    walk(r, ['staff_plain', 'staff_keep'])
    expect(r.submit('一時間くらいですね')).toEqual({ correct: true })
    walk(r, ['time_rough', 'start'])
    r.choose(3)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('wait_again')
    r.choose(1)
    walk(r, ['back', 'owner'])
    r.choose(1)
    walk(r, ['fluffy', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ laundry_wait: 'super', laundry_done: true })
    expect(r.state.taughtToday.some((t) => t.includes('g-you-desu'))).toBe(true)
    expect(r.state.taughtToday.some((t) => t.includes('g-mitai'))).toBe(true)
  })

  it('the bench sets laundry_wait = bench', () => {
    const r = start('wait')
    r.choose(2)
    expect(r.state.flags.laundry_wait).toBe('bench')
  })

  it('the slip: one etiquette option, then only the three others', () => {
    const wait = quest.nodes.wait
    if (wait?.type !== 'choice') throw new Error('wait')
    expect(wait.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(wait.options[3]?.etiquette).toBeTruthy()
    const again = quest.nodes.wait_again
    if (again?.type !== 'choice') throw new Error('wait_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(wait.options.slice(0, 3).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'back')).toBe(true)
  })

  it('keeps the prices and times consistent', () => {
    expect(textOf(quest, 'sign')).toContain('毛布コース　千円（約七十分）')
    expect(textOf(quest, 'sign')).toContain('押すだけで、乾燥まで全部終わります')
    expect(textOf(quest, 'coins')).toContain('百円玉十枚')
    expect(textOf(quest, 'start')).toContain('百円玉を十枚')
    expect(textOf(quest, 'time_rough')).toContain('七十分')
    expect(textOf(quest, 'back')).toContain('七十分後')
  })

  it.each([
    ['ask_staff', '誰かの洗濯物が入ってるみたいです', 'staff_yes'],
    ['ask_staff', '忘れ物があるみたいです', 'staff_yes'],
    ['ask_staff', '誰かが洗濯物を忘れたようです', 'staff_yes'],
    ['ask_staff', '洗濯物が残っているようですけど', 'staff_yes'],
    ['ask_staff', '中に洗濯物があります', 'staff_plain'],
    ['how_long', '70分です', 'start'],
    ['how_long', '七十分って書いてあります', 'start'],
    ['how_long', '一時間十分くらいです', 'start'],
    ['how_long', '一時間ちょっとですか', 'time_rough'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['ask_staff', 'how_long']) {
        const n = inputOf(q, id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['ask_staff', 'はい'],
    ['ask_staff', '洗濯物'],
    ['ask_staff', '洗濯機が壊れているようです'],
    ['ask_staff', '洗濯物が残っているそうです'],
    ['how_long', 'はい'],
    ['how_long', '六十分です'],
    ['how_long', '千円です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its coin-laundry 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day41-laundry')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day41.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day41-laundry')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day41-laundry')).toMatchObject({ location: 'station', away: 'coin-laundry', time: '昼' })
  }, 120000)
})
