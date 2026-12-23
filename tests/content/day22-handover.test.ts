// Scripted playthrough of the real day22-handover quest (content/quests/day22/handover.yaml) with QuestRunner.
// Day 22, 昼 at the office: the year-end handover memo with 田中先輩 and 鈴木さん. Typed まだ残っています (the old batch),
// まだ少し遅いです (the search screen), 二十八日までに更新しなくてはいけません (the certificate), their branches, and the
// slip (まだ無理 to 鈴木さん in front of 田中先輩).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day22/handover.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 22,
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

describe('day22-handover playthrough', () => {
  it('main path: まだ残っています, まだ少し遅いです, 更新しなくてはいけません, doing it together', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['lunch_end', 'tanaka_memo', 'done_items', 'suzuki_tests', 'server'])
    expect(r.submit('いいえ、まだ残っています')).toEqual({ correct: true })
    walk(r, ['batch_must', 'search'])
    expect(r.submit('まだ少し遅いです')).toEqual({ correct: true })
    walk(r, ['search_reply', 'cert'])
    expect(r.submit('二十八日までに更新しなくてはいけませんね')).toEqual({ correct: true })
    walk(r, ['cert_yes', 'suzuki_offer'])
    expect(nodeOf(r)).toBe('offer')
    r.choose(0)
    walk(r, ['suzuki_thanks', 'tanaka_close', 'memo_final', 'address', 'suzuki_addr'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})

    const taught = r.state.taughtToday
    for (const w of ['仕事納め', '年末年始', '残る', '報告書', '手順書', '今日中', 'バッチ処理', '止める', '年内', '検索', '測る', '目標', '急ぐ', '休み明け', '証明書', '期限', '切れる', '必ず', 'お客様', '一年目', 'やる気', '削除', '引き継ぎ', '住所']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-mada-koutei', 'g-nakute-wa-naranai', 'g-mou-mada', 'g-nakute-mo-ii', 'g-mada-te-inai']) {
      expect(taught.some((t) => t.includes(g)), g).toBe(true)
    }
  })

  it('side paths: the negative まだ消していません, the bare fact, the plain 更新します, and the slip', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['lunch_end', 'tanaka_memo', 'done_items', 'suzuki_tests', 'server'])
    expect(r.submit('まだ消していません')).toEqual({ correct: true })
    walk(r, ['batch_neg', 'batch_must', 'search'])
    expect(r.submit('三秒です')).toEqual({ correct: true })
    walk(r, ['search_plain', 'search_reply', 'cert'])
    expect(r.submit('更新しておきます')).toEqual({ correct: true })
    walk(r, ['cert_plain', 'suzuki_offer'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('offer_again')
    r.choose(1)
    walk(r, ['suzuki_thanks', 'tanaka_close', 'memo_final', 'address', 'suzuki_addr'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    for (const w of ['更新', '言い直す']) expect(taught.some((t) => t.includes(w)), w).toBe(true)
  })

  it('the slip: one etiquette option, then only the two others', () => {
    const offer = quest.nodes.offer
    if (offer?.type !== 'choice') throw new Error('offer')
    expect(offer.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(offer.options[2]?.etiquette).toBeTruthy()
    const again = quest.nodes.offer_again
    if (again?.type !== 'choice') throw new Error('offer_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.every((o) => !o.etiquette && o.next === 'suzuki_thanks')).toBe(true)
  })

  it('keeps the dates and the memo consistent with canon', () => {
    expect(textOf(quest, 'lunch_end')).toContain('二十八日は仕事納め')
    expect(textOf(quest, 'cert')).toContain('一月二日')
    expect(textOf(quest, 'ask_cert')).toContain('二十九日から一月三日まで')
    const memo = textOf(quest, 'memo_final')
    for (const s of ['証明書の更新', '古いバッチ処理の削除', '鈴木さんのテスト', '検索の画面', '報告書']) expect(memo).toContain(s)
  })

  it.each([
    ['ask_batch', '止めてありますが、まだ残ってます', 'batch_must'],
    ['ask_batch', 'まだサーバーにあります', 'batch_must'],
    ['ask_batch', 'いいえ、まだです', 'batch_neg'],
    ['ask_batch', 'まだ削除していません', 'batch_neg'],
    ['ask_search', '前より速くなりましたが、まだ遅いです', 'search_reply'],
    ['ask_search', 'まだ三秒かかっています', 'search_reply'],
    ['ask_search', '前は五秒で、今は三秒です', 'search_plain'],
    ['ask_cert', '28日までに更新しなければなりません', 'cert_yes'],
    ['ask_cert', '休みの前に更新しないといけませんね', 'cert_yes'],
    ['ask_cert', '更新しなきゃいけませんね', 'cert_yes'],
    ['ask_cert', '私が更新します', 'cert_plain'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['ask_batch', 'ask_search', 'ask_cert']) {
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
    ['ask_batch', 'はい'],
    ['ask_batch', 'もう消しました'],
    ['ask_batch', '止めました'],
    ['ask_search', 'はい'],
    ['ask_search', '遅いです'],
    ['ask_cert', 'はい'],
    ['ask_cert', 'そうですね'],
    ['ask_cert', '更新しなくてもいいです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its office 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day22-handover')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day22.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day22-handover')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day22-handover')).toMatchObject({ location: 'office', time: '昼' })
  }, 120000)
})
