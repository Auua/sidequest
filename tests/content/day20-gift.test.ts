// Scripted playthrough of the real day20-gift quest (content/quests/day20/gift.yaml) with QuestRunner.
// Day 20 at noon on 駅前の商店街: choosing a Christmas present (gloves), for ハルト on f-m and for 母 on other profiles.
// 考えれば考えるほど (Vば〜ほど), the casual-to-the-clerk slip, 暖かければ暖かいほどいいです (typed target), the 「スマホ対応」
// tag (〜と書いてあります review), the pick (gift_item), wrapping (gift_wrapped), payment.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day20/gift.yaml', 'utf8')
let quest: CompiledQuest
let mother: CompiledQuest
const fresh = (): StoryState => ({
  day: 20,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  mother = await compileFixture(SRC, 'm-f')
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

describe('day20-gift playthrough', () => {
  it('f-m: gloves for ハルト — the target, the tag question, leather, wrapped, card, the secret', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['arrive', 'wander', 'think', 'window'])
    expect(nodeOf(r)).toBe('greet')
    r.choose(0)
    expect(nodeOf(r)).toBe('ask_kind')
    expect(r.submit('黒いのがいいです')).toEqual({ correct: false })
    expect(r.submit('暖かければ暖かいほどいいです')).toEqual({ correct: true })
    walk(r, ['show_two', 'tag'])
    expect(nodeOf(r)).toBe('ask_tag')
    expect(r.submit('スマホ対応と書いてありますが、どういう意味ですか')).toEqual({ correct: true })
    walk(r, ['tag_answer'])
    expect(nodeOf(r)).toBe('pick')
    r.choose(0)
    expect(r.state.flags.gift_item).toBe('leather')
    walk(r, ['leather_note'])
    expect(nodeOf(r)).toBe('wrap')
    expect(r.submit('はい、お願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ribbon')
    r.choose(1)
    expect(r.state.flags.gift_wrapped).toBe(true)
    expect(nodeOf(r)).toBe('pay_how')
    expect(r.submit('カードでお願いします')).toEqual({ correct: true })
    walk(r, ['thanks', 'outside'])
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['商店街', '探す', '秘密', '手袋', '革', '毛糸', '対応', '指先', 'なじむ', 'リボン', '会計', '当日', '近づく', '渡す']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    expect(taught.some((t) => t.includes('g-ba-hodo'))).toBe(true)
    expect(taught.some((t) => t.includes('g-to-kaite-aru'))).toBe(true)
  })

  it('f-m keeps ハルト and the day-19 secret; other profiles buy for 母, with no partner', () => {
    expect(textOf(quest, 'arrive')).toContain('ハルトへのクリスマスプレゼント')
    expect(textOf(quest, 'arrive')).toContain('秘密')
    expect(textOf(quest, 'outside')).toContain('俺へのクリスマスプレゼントだろ？')
    for (const id of ['arrive', 'window', 'outside']) {
      expect(textOf(mother, id)).toContain('母')
      expect(textOf(mother, id)).not.toContain('ハルト')
    }
    for (const n of Object.values(mother.nodes)) {
      if (n.type === 'choice') for (const o of n.options) expect(o.text.raw).not.toMatch(/ハルト|彼へ/)
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw + n.hints.en).not.toMatch(/ハルト|Haruto|boyfriend/)
    }
  })

  it('other profiles: 母 path — plain wish branch, wool, no wrapping, cash; Vば〜ほど still taught', () => {
    const r = new QuestRunner(mother, fresh())
    walk(r, ['arrive', 'wander', 'think', 'window'])
    r.choose(1)
    expect(r.submit('暖かいのがいいです')).toEqual({ correct: true })
    walk(r, ['clerk_plain', 'show_two', 'tag'])
    expect(r.submit('スマホ対応って何ですか')).toEqual({ correct: true })
    walk(r, ['tag_answer'])
    r.choose(1)
    expect(r.state.flags.gift_item).toBe('wool')
    walk(r, ['wool_note'])
    expect(r.submit('袋だけで大丈夫です')).toEqual({ correct: true })
    walk(r, ['no_wrap'])
    expect(r.state.flags.gift_wrapped).toBe(false)
    expect(r.submit('現金で')).toEqual({ correct: true })
    walk(r, ['thanks', 'outside'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['年末', '喜ぶ', '渡す']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
    expect(taught.some((t) => t.includes('g-ba-hodo'))).toBe(true)
  })

  it('slip: a casual reply to the clerk gets a note, then only the two polite replies', () => {
    for (const q of [quest, mother]) {
      for (const id of ['greet', 'greet_again']) {
        const n = q.nodes[id]
        if (n?.type !== 'choice') throw new Error(id)
        expect(n.options.slice(0, 2).every((o) => o.text.raw.includes('手袋')), id).toBe(true)
      }
      const r = start('greet', q)
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('greet_again')
      const again = q.nodes.greet_again
      if (again?.type !== 'choice') throw new Error('greet_again')
      expect(again.options).toHaveLength(2)
      expect(again.options.every((o) => !o.etiquette && o.text.raw.includes('んですが'))).toBe(true)
      r.choose(0)
      expect(nodeOf(r)).toBe('ask_kind')
    }
  })

  it.each(['暖かいのがいいです', '暖かいのにします', '暖かいほどいいです', '手が冷たいので、暖かいのがいいです'])(
    'a plain wish (%s) branches to clerk_plain, which models 暖かければ暖かいほど, then rejoins',
    (answer) => {
      const r = start('ask_kind')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['clerk_plain'])
      expect(nodeOf(r)).toBe('show_two')
    },
  )

  it.each(['暖かい手袋はありますか', '暖かいのありますか', '暖かいのがあれば'])(
    'a question (%s) branches to clerk_have, which answers it and models 暖かければ暖かいほど, then rejoins',
    (answer) => {
      const r = start('ask_kind')
      expect(r.submit(answer)).toEqual({ correct: true })
      walk(r, ['clerk_have'])
      expect(nodeOf(r)).toBe('show_two')
    },
  )

  it('recipient openers follow the profile (彼は on f-m, 母は elsewhere)', () => {
    expect(start('ask_kind').submit('彼は手が冷たいので、暖かければ暖かいほどいいです')).toEqual({ correct: true })
    expect(start('ask_kind').submit('母は手が冷たいので、暖かければ暖かいほどいいです')).toEqual({ correct: false })
    expect(start('ask_kind', mother).submit('母は手が冷たいので、暖かければ暖かいほどいいです')).toEqual({ correct: true })
    expect(start('ask_kind', mother).submit('彼は手が冷たいので、暖かければ暖かいほどいいです')).toEqual({ correct: false })
  })

  it('wrap drills no target: bare はい／ええ go on; いいえ、大丈夫です declines; bare 大丈夫です is in neither list', () => {
    for (const yes of ['はい', 'ええ', 'はい、ぜひ', 'ラッピングお願いします']) {
      const r = start('wrap')
      expect(r.submit(yes), yes).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('ribbon')
    }
    for (const no of ['いいえ、大丈夫です', 'ラッピングは大丈夫です', '袋だけで']) {
      const r = start('wrap')
      expect(r.submit(no), no).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('no_wrap')
    }
  })

  it('Vば〜ほど is modelled on every path, and the target is in the hints', () => {
    expect(textOf(quest, 'think')).toBe('考えれば考えるほどわからなくなる。')
    expect(textOf(quest, 'clerk_plain')).toContain('暖かければ暖かいほど')
    expect(textOf(quest, 'clerk_have')).toContain('暖かければ暖かいほど')
    expect(textOf(quest, 'leather_note')).toContain('使えば使うほど')
    expect(textOf(quest, 'outside')).toContain('近づけば近づくほど')
    expect(textOf(mother, 'outside')).toContain('近づけば近づくほど')
    expect(inputOf(quest, 'ask_kind').hints.ja.raw).toContain('〜ければ〜いほど')
    expect(textOf(quest, 'tag')).toContain('と書いてある')
  })

  it('every accepted answer, in kanji and in kana, goes on (both recipients)', () => {
    for (const q of [quest, mother]) {
      for (const id of ['ask_kind', 'ask_tag', 'wrap', 'pay_how']) {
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
    ['ask_kind', 'はい'],
    ['ask_kind', '黒いのがいいです'],
    ['ask_tag', 'スマホ'],
    ['ask_tag', 'スマホ対応って何'],
    ['wrap', '大丈夫です'],
    ['pay_how', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its station-shops slot before the review on day 20', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day20-gift')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    const day = parseDayYaml(readFileSync('content/days/day20.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day20-gift')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day20-gift')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day20-gift')).toMatchObject({ location: 'station', time: '昼', away: 'station-shops' })
  }, 120000)
})
