// Scripted playthrough of the real day23-sento quest (content/quests/day23/sento.yaml) with QuestRunner.
// Day 23, 夜 at the 銭湯: paying at the 番台, typed タオルを一枚ください (no count → towel_count), the rules (〜なら, 〜たら),
// typed 使ったら、どこに返せばいいですか (no たら → return_plain), the slip (straight into the bath), the regular (variants
// by player gender), typed コーヒー牛乳を一本ください / フルーツ牛乳, and the flags sento_milk and sento_visited.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day23/sento.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 23,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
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

describe('day23-sento playthrough', () => {
  it('main path (f-m): 女湯, タオルを一枚ください, 使ったら…, かけ湯 first, コーヒー牛乳', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'noren', 'bandai_hi', 'price'])
    expect(r.submit('すみません、タオルを一枚ください')).toEqual({ correct: true })
    walk(r, ['pay', 'change'])
    expect(nodeOf(r)).toBe('first_time')
    r.choose(0)
    walk(r, ['rules_wash', 'rules_towel', 'rules_dry'])
    expect(r.submit('使ったら、どこに返せばいいですか')).toEqual({ correct: true })
    walk(r, ['return_ans', 'undress'])
    r.choose(0)
    walk(r, ['wash', 'soak', 'regular', 'regular_yuzu', 'dry_off', 'milk_fridge'])
    expect(r.submit('コーヒー牛乳を一本ください')).toEqual({ correct: true })
    walk(r, ['milk_coffee', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ sento_milk: 'coffee', sento_visited: true })

    const taught = r.state.taughtToday
    for (const w of ['本日', '貼る', 'ゆず湯', '靴箱', 'のれん', '女湯', '貸しタオル', 'おつり', '先に', 'かけ湯', '湯船', '髪', 'まとめる', '上がる', '脱衣所', '拭く', '横', '番台', '脱ぐ', '湯気', '洗い場', '桶', '香り', 'ぬるい', 'コーヒー牛乳', 'フルーツ牛乳', '一気に', 'ぽかぽか']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-wo-kudasai', 'g-tara', 'g-nara', 'g-naide-kudasai', 'g-to-shizen', 'g-counters', 'g-te-aru', 'g-toori-ni', 'g-mada-koutei']) {
      expect(taught.some((t) => t.includes(g)), g).toBe(true)
    }
  })

  it('side path (m-f): 男湯, no count, no たら, the slip, フルーツ牛乳', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['arrive'])
    expect(textOf(other, 'noren')).toContain('僕は、青いほう')
    expect(r.state.taughtToday.length).toBeGreaterThan(0)
    walk(r, ['noren', 'bandai_hi', 'price'])
    expect(r.submit('タオルを貸してください')).toEqual({ correct: true })
    walk(r, ['towel_count', 'towel_ok', 'pay', 'change'])
    r.choose(1)
    walk(r, ['rules_wash', 'rules_towel', 'rules_dry'])
    expect(r.submit('タオルはどこに返せばいいですか')).toEqual({ correct: true })
    walk(r, ['return_plain', 'undress'])
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('enter_again')
    r.choose(1)
    walk(r, ['wash', 'soak'])
    expect(nodeOf(r)).toBe('regular')
    const reg = r.view()
    expect('speaker' in reg ? reg.speaker : '').toContain('おじいさん')
    walk(r, ['regular', 'regular_yuzu', 'dry_off', 'milk_fridge'])
    expect(r.submit('フルーツ牛乳にします')).toEqual({ correct: true })
    walk(r, ['milk_fruit', 'home'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ sento_milk: 'fruit', sento_visited: true })
    const taught = r.state.taughtToday
    for (const w of ['男湯', '十分', 'やり直す']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
    expect(taught.some((t) => t.includes('女湯'))).toBe(false)
  })

  it('variants: 女湯 and long hair for female players, 男湯 and short hair for male players', async () => {
    expect(textOf(quest, 'noren')).toContain('私は、赤いほう')
    expect(textOf(quest, 'undress')).toContain('髪をゴムでまとめる')
    expect(textOf(other, 'undress')).toContain('髪は短い')
    const ff = await compileFixture(SRC, 'f-f')
    const mm = await compileFixture(SRC, 'm-m')
    expect(textOf(ff, 'noren')).toContain('赤いほう')
    expect(textOf(mm, 'noren')).toContain('青いほう')
    const reg = quest.nodes.regular
    if (reg?.type !== 'line') throw new Error('regular')
    expect(reg.speaker).toContain('おばあさん')
  }, 120000)

  it('the slip: one etiquette option, then only the two others', () => {
    const enter = quest.nodes.enter
    if (enter?.type !== 'choice') throw new Error('enter')
    expect(enter.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(enter.options[1]?.etiquette).toBeTruthy()
    const again = quest.nodes.enter_again
    if (again?.type !== 'choice') throw new Error('enter_again')
    expect(again.options.map((o) => o.text.raw)).toEqual([enter.options[0]?.text.raw, enter.options[2]?.text.raw])
    expect(again.options.every((o) => !o.etiquette && o.next === 'wash')).toBe(true)
  })

  it('keeps the prices and the rules consistent', () => {
    expect(textOf(quest, 'price')).toContain('大人　五百五十円')
    expect(textOf(quest, 'price')).toContain('貸しタオル　一枚　二百円')
    expect(textOf(quest, 'pay')).toContain('七百五十円')
    expect(textOf(quest, 'change')).toContain('二百五十円のおつり')
    expect(textOf(quest, 'rules_wash')).toContain('お湯に入るなら、先に体を洗ってください')
    expect(textOf(quest, 'milk_fridge')).toContain('一本百六十円')
  })

  it.each([
    ['ask_towel', '大人一人と、タオルを一枚ください', 'pay'],
    ['ask_towel', 'タオル一枚お願いします', 'pay'],
    ['ask_towel', 'タオルを一枚借りたいんですが', 'pay'],
    ['ask_towel', 'タオルを二枚ください', 'towel_count'],
    ['ask_towel', 'タオルを忘れたので、貸してもらえますか', 'towel_count'],
    ['ask_return', '使い終わったら、どうすればいいですか', 'return_ans'],
    ['ask_return', '上がったら、どこに返せばいいですか', 'return_ans'],
    ['ask_return', '帰る時はどうすればいいですか', 'return_plain'],
    ['ask_milk', 'コーヒー牛乳をお願いします', 'milk_coffee'],
    ['ask_milk', 'フルーツ牛乳を一本お願いします', 'milk_fruit'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['ask_towel', 'ask_return', 'ask_milk']) {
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
    ['ask_towel', 'はい'],
    ['ask_towel', 'タオル'],
    ['ask_towel', '石けんをください'],
    ['ask_return', 'はい'],
    ['ask_return', 'タオルを返します'],
    ['ask_milk', 'はい'],
    ['ask_milk', '牛乳をください'],
    ['ask_milk', 'ビールを一本ください'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its sento 夜 slot after the yuzu quest, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day23-sento')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day23.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day23-sento')).toBeGreaterThan(ids.indexOf('day23-yuzu'))
    expect(ids.indexOf('day23-sento')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day23-sento')).toMatchObject({ location: 'sento', time: '夜' })
  }, 120000)
})
