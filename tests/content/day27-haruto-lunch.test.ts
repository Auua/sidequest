// Scripted playthrough of the real day27-haruto-lunch quest (content/quests/day27/haruto-lunch.yaml) with QuestRunner.
// Day 27, 昼 at the ファミレス (Sat 26 Dec): lunch with ハルト as a cleaning break (f-m only). 何でもいい (etiquette),
// the typed Nにする answers (lunch, dessert) with their branches, ordering from the 店員, and the bill.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day27/haruto-lunch.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 27,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day27-haruto-lunch playthrough', () => {
  it('main path: a hint, ハンバーグランチにする, the order, アイスにする, he treats', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    r.choose(0)
    walk(r, ['hi_reply'])
    r.choose(0)
    expect(r.state.relationships.partner).toBe(1)
    walk(r, ['want_reply', 'menu'])
    expect(r.submit('ハンバーグランチにする')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('order_q')
    expect(r.submit('ハンバーグランチにします')).toEqual({ correct: true })
    walk(r, ['staff_ok'])
    r.choose(0)
    walk(r, ['haruto_buy'])
    r.choose(0)
    walk(r, ['new_year_reply'])
    expect(r.submit('アイスにする')).toEqual({ correct: true })
    walk(r, ['dessert_ok'])
    r.choose(0)
    walk(r, ['bye'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['家族連れ', '入口', '進む', '週末', '日替わり', '和風', '注文', '重曹', '寄る', '実家', 'デザート', 'プリン', 'ご褒美', '伝票', '残り', '無理']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-ni-suru', 'g-te-ita']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: 何でもいい, a plain dish, no dessert, 割り勘', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive'])
    r.choose(1)
    walk(r, ['hi_reply'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('want_again')
    r.choose(1)
    expect(r.state.relationships.partner ?? 0).toBe(0)
    walk(r, ['want_reply', 'menu'])
    expect(r.submit('カレーがいい')).toEqual({ correct: true })
    walk(r, ['what_plain'])
    expect(r.submit('カレーライスをお願いします')).toEqual({ correct: true })
    walk(r, ['staff_ok'])
    r.choose(1)
    walk(r, ['haruto_buy'])
    r.choose(1)
    walk(r, ['new_year_reply'])
    expect(r.submit('私はいい')).toEqual({ correct: true })
    walk(r, ['dessert_no'])
    r.choose(1)
    walk(r, ['bye'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('一口'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two hints', () => {
    const want = quest.nodes.want
    if (want?.type !== 'choice') throw new Error('want')
    expect(want.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(want.options[2]?.text.raw).toContain('何でもいい')
    const again = quest.nodes.want_again
    if (again?.type !== 'choice') throw new Error('want_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(want.options.slice(0, 2).map((o) => o.text.raw))
  })

  it('keeps canon: 十二時, the ファミレス, the menu the answers need', () => {
    expect(textOf('arrive')).toContain('十二時')
    expect(textOf('arrive')).toContain('駅前のファミレス')
    for (const dish of ['日替わりランチ', 'ハンバーグランチ', 'カレーライス', 'きのこの和風パスタ', 'プリン', 'バニラアイス']) expect(textOf('menu')).toContain(dish)
    expect(textOf('talk')).toContain('重曹')
  })

  it.each([
    ['what_q', 'パスタにしようかな', 'order_q'],
    ['what_q', '私も同じのにする', 'order_q'],
    ['what_q', 'はんばーぐらんちにする', 'order_q'],
    ['what_q', 'ハンバーグ', 'what_plain'],
    ['order_q', 'きのこの和風パスタでお願いします', 'staff_ok'],
    ['order_q', '私も同じものをお願いします', 'staff_ok'],
    ['dessert_q', '私もプリンにしよう', 'dessert_ok'],
    ['dessert_q', 'プリン', 'dessert_plain'],
    ['dessert_q', 'お腹いっぱい', 'dessert_no'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const id of ['what_q', 'order_q', 'dessert_q']) {
      const n = quest.nodes[id]
      if (n?.type !== 'input') throw new Error(id)
      const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
      for (const [answers, next] of groups) {
        for (const a of answers) {
          for (const typed of [a.raw, a.readingNorm]) {
            const r = start(id)
            expect(r.submit(typed), typed).toEqual({ correct: true })
            expect(nodeOf(r), typed).toBe(next)
          }
        }
      }
    }
  })

  it.each([
    ['what_q', 'うん'],
    ['what_q', 'ラーメンにする'],
    ['order_q', 'はい'],
    ['order_q', 'ラーメンをお願いします'],
    ['dessert_q', '大丈夫'],
    ['dessert_q', 'ケーキにする'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, meets the minimums and has its famires 昼 slot after the cleaning, before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day27-haruto-lunch')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day27.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day27-haruto-lunch')).toBeGreaterThan(ids.indexOf('day27-osoji'))
    expect(ids.indexOf('day27-haruto-lunch')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day27-haruto-lunch')).toMatchObject({ location: 'famires', time: '昼' })
  }, 120000)
})
