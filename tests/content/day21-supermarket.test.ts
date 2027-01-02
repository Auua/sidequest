// Scripted playthrough of the real day21-supermarket quest (content/quests/day21/supermarket.yaml) with QuestRunner.
// Day 21, 夕方 at the supermarket: food for the week (鍋), the cleaning things from day21-osoji-plan's list, the typed
// 重曹はどこですか (target), the clerk's "cleaning or cooking kind?" (difference branch and rejoin), the typed
// ゴミ袋はどちらですか, and the frozen 餃子 left on another shelf (the slip).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day21/supermarket.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 21,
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

describe('day21-supermarket playthrough', () => {
  it('main path: half a 白菜, the refill, 重曹はどこですか, cleaning kind, ゴミ袋はどちらですか, 餃子 back on its shelf', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'food'])
    expect(nodeOf(r)).toBe('veg')
    r.choose(0)
    walk(r, ['frozen', 'cleaning'])
    r.choose(0)
    walk(r, ['no_soda'])
    expect(nodeOf(r)).toBe('ask_soda')
    expect(r.submit('すみません、重曹はどこですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('kind')
    expect(r.submit('掃除用です')).toEqual({ correct: true })
    walk(r, ['where', 'corner'])
    expect(r.submit('ゴミ袋はどちらですか')).toEqual({ correct: true })
    walk(r, ['bags_where'])
    r.choose(1)
    expect(nodeOf(r)).toBe('gyoza')
    r.choose(0)
    walk(r, ['gyoza_ok', 'checkout', 'outside'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['混む', '食料品', '鍋', '白菜', '丸ごと', '冷凍食品', '餃子', '日用品', '見つかる', '詰め替え', '段', '並べる', '探す', '時期', '入口', 'コーナー', 'ゴミ袋', '片付ける', '隣', '冷凍庫', '列']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-doko-desuka', 'g-counters', 'g-nakute-mo-ii']) {
      expect(taught.some((t) => t.includes(g)), g).toBe(true)
    }
  })

  it('side paths: the difference branch, the slip, and the cashier', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['arrive', 'food'])
    r.choose(1)
    walk(r, ['frozen', 'cleaning'])
    r.choose(1)
    walk(r, ['no_soda'])
    expect(r.submit('じゅうそうはどちらですか')).toEqual({ correct: true })
    expect(r.submit('違いは何ですか')).toEqual({ correct: true })
    walk(r, ['kind_diff', 'kind_pick', 'where', 'corner'])
    expect(r.submit('45リットルのゴミ袋はどこにありますか')).toEqual({ correct: true })
    walk(r, ['bags_where'])
    r.choose(0)
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('gyoza_again')
    r.choose(1)
    walk(r, ['gyoza_ok', 'checkout', 'outside'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['お得', '溶ける']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
  })

  it('curt questions: she notices, asks again politely and rejoins', () => {
    const r = start('ask_soda')
    expect(r.submit('重曹はどこ')).toEqual({ correct: true })
    walk(r, ['soda_curt'])
    expect(nodeOf(r)).toBe('kind')
    const b = start('ask_bags')
    expect(b.submit('ゴミ袋はどこにある')).toEqual({ correct: true })
    walk(b, ['bags_curt'])
    expect(nodeOf(b)).toBe('bags_where')
    expect(inputOf(quest, 'ask_bags').accept[0]?.raw).toBe('ゴミ袋はどちらですか')
  })

  it('the slip: leaving the 餃子 on the tissue shelf gets a note, then only the two remaining ways', () => {
    const gyoza = quest.nodes.gyoza
    if (gyoza?.type !== 'choice') throw new Error('gyoza')
    expect(gyoza.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(gyoza.options[1]?.etiquette).toBeTruthy()
    const again = quest.nodes.gyoza_again
    if (again?.type !== 'choice') throw new Error('gyoza_again')
    expect(again.options.map((o) => o.text.raw)).toEqual([gyoza.options[0]?.text.raw, gyoza.options[2]?.text.raw])
    expect(again.options.every((o) => !o.etiquette && o.next === 'gyoza_ok')).toBe(true)
  })

  it('keeps the shopping list and the store consistent', () => {
    expect(textOf(quest, 'arrive')).toContain('駅前のスーパー')
    expect(textOf(quest, 'cleaning')).toContain('ゴム手袋とお風呂用の洗剤')
    expect(textOf(quest, 'no_soda')).toContain('重曹とゴミ袋')
    expect(textOf(quest, 'kind')).toContain('どちらをお探しですか')
    expect(textOf(quest, 'where')).toContain('大掃除コーナー')
    expect(textOf(quest, 'bags_pick')).toContain('四十五リットル')
    for (const [id, n] of Object.entries(quest.nodes)) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(textOf(quest, id)).not.toMatch(/ハルト|電話/)
  })

  it.each([
    ['ask_soda', '重曹ってどこにありますか', 'kind'],
    ['ask_soda', '重曹はどこにありますでしょうか', 'kind'],
    ['ask_soda', '重曹を探してるんですが', 'kind'],
    ['ask_soda', '重曹はどの辺ですか', 'kind'],
    ['ask_soda', '重曹はどこにございますか', 'kind'],
    ['ask_soda', '重曹どこ', 'soda_curt'],
    ['ask_soda', '重曹はどこにあるの', 'soda_curt'],
    ['kind', 'お掃除に使います', 'where'],
    ['kind', '掃除用にします', 'where'],
    ['kind', 'どっちでもいいです', 'kind_diff'],
    ['kind', '掃除用のほうです', 'where'],
    ['kind', '掃除用でいいです', 'where'],
    ['kind', '何が違うんでしょうか', 'kind_diff'],
    ['kind', '料理用でも掃除に使えますか', 'kind_diff'],
    ['ask_bags', 'ごみ袋はどちらにありますか', 'bags_where'],
    ['ask_bags', '四十五リットルのゴミ袋はどちらですか', 'bags_where'],
    ['ask_bags', 'ゴミ袋ってありますか', 'bags_where'],
    ['ask_bags', 'ゴミ袋は売っていますか', 'bags_where'],
    ['ask_bags', '45Lのゴミ袋はどちらですか', 'bags_where'],
    ['ask_bags', 'ゴミ袋はどこ', 'bags_curt'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['ask_soda', 'kind', 'ask_bags']) {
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
    ['ask_soda', 'はい'],
    ['ask_soda', 'どこですか'],
    ['ask_soda', 'ゴミ袋はどこですか'],
    ['ask_soda', '重曹とゴミ袋はどこですか'],
    ['kind', 'はい'],
    ['kind', '料理用です'],
    ['ask_bags', 'はい'],
    ['ask_bags', '重曹はどこですか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its super 夕方 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day21-supermarket')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day21.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day21-supermarket')).toBeGreaterThan(ids.indexOf('day21-osoji-plan'))
    expect(ids.indexOf('day21-supermarket')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day21-supermarket')).toMatchObject({ location: 'super', time: '夕方' })
  }, 120000)
})

