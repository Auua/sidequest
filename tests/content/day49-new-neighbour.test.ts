// Scripted playthrough of the real day49-new-neighbour quest (content/quests/day49/new-neighbour.yaml) with QuestRunner.
// Day 49, 昼 at home (Sun 17 Jan): 中島さん and 蓮くん (5) move into ３０４ next door. The noise apology (agreeing it
// was noisy is the slip), the towel (つまらないものですが; typed thanks, a polite refusal → gift_insist), 蓮くん saw the
// drill's fire engine, the rubbish rules (typed: 火曜日と金曜日です; one day → rubbish_one), ように (佐藤さんが言っていた
// ように, 説明したように, カレンダーにあるように, いつものように), 佐藤さん comes out. nakajima +1, nakajima_met.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day49/new-neighbour.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 49,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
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

describe('day49-new-neighbour playthrough', () => {
  it('main path: plays the noise down, thanks, both days; nakajima +1, nakajima_met', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['back', 'bell', 'nakajima_hi'])
    r.choose(0)
    walk(r, ['gift'])
    expect(r.submit('ご丁寧にありがとうございます')).toEqual({ correct: true })
    walk(r, ['ren_hi'])
    r.choose(0)
    walk(r, ['rubbish_ask', 'thought', 'calendar'])
    expect(r.submit('火曜日と金曜日です')).toEqual({ correct: true })
    walk(r, ['rubbish_ok'])
    r.choose(0)
    walk(r, ['sato', 'bye'])
    r.choose(0)
    walk(r, ['after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.nakajima).toBe(1)
    expect(r.state.flags.nakajima_met).toBe(true)
    const taught = r.state.taughtToday
    for (const w of ['引っ越し', '段ボール', '運ぶ', '息子', '挨拶', 'しるし', '消防車', '喜ぶ', '地域', '燃える', '収集', '管理会社', 'にぎやか', 'お隣さん', 'お互い様', '助かる', 'ふわふわ', '干す']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-you-ni-kuyou', 'g-made-ni', 'g-te-kuru-iku', 'g-kata']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side path: the slip, a polite refusal, one day only (other profile); no nakajima point', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['back', 'bell', 'nakajima_hi'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('noise_again')
    r.choose(1)
    walk(r, ['gift'])
    expect(r.submit('いえ、そんな、いいですよ')).toEqual({ correct: true })
    walk(r, ['gift_insist', 'ren_hi'])
    r.choose(1)
    walk(r, ['rubbish_ask', 'thought', 'calendar'])
    expect(r.submit('次は明後日の火曜日です')).toEqual({ correct: true })
    walk(r, ['rubbish_one', 'rubbish_ok'])
    r.choose(1)
    walk(r, ['sato', 'bye'])
    r.choose(1)
    walk(r, ['after'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships.nakajima ?? 0).toBe(0)
    expect(r.state.flags.nakajima_met).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const c = quest.nodes.noise_reply
    if (c?.type !== 'choice') throw new Error('noise_reply')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    const again = quest.nodes.noise_again
    if (again?.type !== 'choice') throw new Error('noise_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'gift')).toBe(true)
  })

  it('teaches ように in its own text, and keeps canon (ruling 5, the day-1 rules, ３０４)', () => {
    expect(textOf('thought')).toContain('佐藤さんが言っていたように')
    expect(textOf('rubbish_ok')).toContain('説明したように')
    expect(textOf('rubbish_ok')).toContain('八時までに')
    expect(textOf('after')).toContain('いつものように')
    const c = quest.nodes.confirm
    if (c?.type !== 'choice') throw new Error('confirm')
    expect(c.options[0]?.text.raw).toContain('カレンダーにあるように')
    expect(textOf('gift')).toContain('つまらないものですが')
    expect(textOf('gift')).toContain('タオル')
    expect(textOf('nakajima_hi')).toContain('３０４号室')
    expect(textOf('ren_hi')).toContain('五歳')
    for (const s of ['燃えるゴミ：火曜日・金曜日', '燃えないゴミ：第２・第４水曜日', '資源ゴミ（缶・びん・ペットボトル）：第１・第３水曜日', '朝８時までに']) expect(textOf('calendar')).toContain(s)
    expect(quest.nodes.nakajima_hi?.type === 'line' && quest.nodes.nakajima_hi.speaker).toBe('nakajima')
    expect(quest.nodes.ren_hi?.type === 'line' && quest.nodes.ren_hi.speaker).toBe('ren')
  })

  it.each([
    ['gift_thanks', 'わざわざすみません', 'ren_hi'],
    ['gift_thanks', 'ごていねいにありがとうございます', 'ren_hi'],
    ['gift_thanks', 'お気遣いなく', 'gift_insist'],
    ['rubbish_q', '火曜と金曜です', 'rubbish_ok'],
    ['rubbish_q', 'かようびときんようびです', 'rubbish_ok'],
    ['rubbish_q', '火曜日です', 'rubbish_one'],
  ])('%s: %s goes to %s', (node, answer, next) => {
    const r = start(node)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['gift_thanks', 'はい'],
    ['gift_thanks', 'どういたしまして'],
    ['rubbish_q', '水曜日です'],
    ['rubbish_q', '月曜日と木曜日です'],
  ])('%s rejects %s', (node, answer) => {
    expect(start(node).submit(answer)).toEqual({ correct: false })
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['gift_thanks', 'rubbish_q']) {
        const n = q.nodes[id]
        if (n?.type !== 'input') throw new Error(id)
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

  it('is for every profile, meets the minimums, and its home 昼 slot follows the drill', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day49-new-neighbour')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day49.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day49-new-neighbour')).toBeGreaterThan(ids.indexOf('day49-drill'))
    expect(ids.indexOf('day49-new-neighbour')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day49-new-neighbour')).toMatchObject({ location: 'home', time: '昼' })
  }, 120000)
})
